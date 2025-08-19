import { supabase } from '@/lib/supabase'
import { ProcessedImage } from '@/hooks/useImageUpload'
import { ProjectAsset, ProjectAssetInsert } from '@/types/database'
import { optimizeFile, generateThumbnail } from '@/lib/fileOptimization'

export interface ImageStorageOptions {
  projectId?: string
  generateThumbnails?: boolean
  optimizeImages?: boolean
  thumbnailSizes?: { width: number; height: number }[]
  compressionQuality?: number
}

export interface StoredImageResult {
  asset: ProjectAsset
  urls: {
    original: string
    optimized?: string
    thumbnail?: string
    thumbnails?: { [key: string]: string }
  }
  metadata: {
    originalSize: number
    optimizedSize?: number
    compressionRatio?: number
    thumbnailsGenerated: number
  }
}

export interface ImageUploadProgress {
  stage: 'uploading' | 'optimizing' | 'generating-thumbnails' | 'storing-metadata' | 'completed' | 'error'
  progress: number
  message?: string
  error?: string
}

export class ImageStorageService {
  private readonly STORAGE_BUCKET = 'project-assets'
  private readonly THUMBNAILS_BUCKET = 'thumbnails'

  /**
   * Store a processed image with all its variants
   */
  async storeImage(
    image: ProcessedImage,
    options: ImageStorageOptions = {},
    onProgress?: (progress: ImageUploadProgress) => void
  ): Promise<StoredImageResult> {
    const {
      projectId,
      generateThumbnails = true,
      optimizeImages = true,
      thumbnailSizes = [
        { width: 150, height: 150 },
        { width: 300, height: 300 },
        { width: 600, height: 600 }
      ],
      compressionQuality = 0.85
    } = options

    try {
      onProgress?.({
        stage: 'uploading',
        progress: 10,
        message: 'Iniciando upload da imagem...'
      })

      // Generate unique file paths
      const timestamp = Date.now()
      const fileExtension = image.name.split('.').pop()
      const baseName = image.name.replace(/\.[^/.]+$/, '')
      const sanitizedName = this.sanitizeFileName(baseName)
      
      const originalPath = `images/${timestamp}-${sanitizedName}.${fileExtension}`
      const optimizedPath = `images/optimized/${timestamp}-${sanitizedName}.${fileExtension}`

      // Upload original image
      const originalUpload = await this.uploadFile(image, originalPath)
      if (!originalUpload.success) {
        throw new Error(`Failed to upload original image: ${originalUpload.error}`)
      }

      onProgress?.({
        stage: 'optimizing',
        progress: 30,
        message: 'Otimizando imagem...'
      })

      let optimizedFile: File | undefined
      let optimizedUpload: { success: boolean; path?: string; error?: string } | undefined

      // Optimize image if requested
      if (optimizeImages) {
        if (image.optimized) {
          optimizedFile = image.optimized
        } else {
          const optimizationResult = await optimizeFile(image, {
            quality: compressionQuality,
            maxWidth: 1920,
            maxHeight: 1080,
            maintainAspectRatio: true
          })

          if (optimizationResult.optimizedFile && !optimizationResult.error) {
            optimizedFile = optimizationResult.optimizedFile
          }
        }

        if (optimizedFile) {
          optimizedUpload = await this.uploadFile(optimizedFile, optimizedPath)
          if (!optimizedUpload.success) {
            console.warn('Failed to upload optimized image:', optimizedUpload.error)
          }
        }
      }

      onProgress?.({
        stage: 'generating-thumbnails',
        progress: 50,
        message: 'Gerando thumbnails...'
      })

      // Generate and upload thumbnails
      const thumbnailUploads: { [key: string]: string } = {}
      let thumbnailsGenerated = 0

      if (generateThumbnails) {
        for (const size of thumbnailSizes) {
          try {
            const thumbnailFile = await generateThumbnail(image, {
              width: size.width,
              height: size.height,
              quality: 0.8,
              crop: true,
              maintainAspectRatio: true
            })

            if (thumbnailFile) {
              const thumbnailPath = `thumbnails/${timestamp}-${sanitizedName}-${size.width}x${size.height}.jpg`
              const thumbnailUpload = await this.uploadFile(thumbnailFile, thumbnailPath, this.THUMBNAILS_BUCKET)
              
              if (thumbnailUpload.success && thumbnailUpload.path) {
                thumbnailUploads[`${size.width}x${size.height}`] = thumbnailUpload.path
                thumbnailsGenerated++
              }
            }
          } catch (error) {
            console.warn(`Failed to generate ${size.width}x${size.height} thumbnail:`, error)
          }
        }
      }

      onProgress?.({
        stage: 'storing-metadata',
        progress: 80,
        message: 'Salvando metadados...'
      })

      // Create asset record in database
      const assetData: ProjectAssetInsert = {
        project_id: projectId || 'default',
        type: 'frame',
        file_path: originalUpload.path!,
        file_name: image.name,
        file_size: image.size,
        mime_type: image.type,
        order_index: 0,
        metadata: {
          width: image.metadata.width,
          height: image.metadata.height,
          is_primary: false,
          thumbnail_path: Object.keys(thumbnailUploads).length > 0 ? thumbnailUploads['300x300'] : undefined,
          optimized_versions: {
            web: optimizedUpload?.path,
            thumbnail: thumbnailUploads['150x150'],
            ...Object.fromEntries(
              Object.entries(thumbnailUploads).map(([size, path]) => [`thumb_${size}`, path])
            )
          }
        }
      }

      const { data: asset, error: dbError } = await supabase
        .from('project_assets')
        .insert(assetData)
        .select()
        .single()

      if (dbError) {
        throw new Error(`Failed to save asset metadata: ${dbError.message}`)
      }

      onProgress?.({
        stage: 'completed',
        progress: 100,
        message: 'Upload concluído com sucesso!'
      })

      // Generate public URLs
      const urls = await this.generatePublicUrls({
        original: originalUpload.path!,
        optimized: optimizedUpload?.path,
        thumbnails: thumbnailUploads
      })

      return {
        asset,
        urls,
        metadata: {
          originalSize: image.size,
          optimizedSize: optimizedFile?.size,
          compressionRatio: optimizedFile ? image.size / optimizedFile.size : undefined,
          thumbnailsGenerated
        }
      }

    } catch (error) {
      onProgress?.({
        stage: 'error',
        progress: 0,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      })
      throw error
    }
  }

  /**
   * Store multiple images with progress tracking
   */
  async storeImages(
    images: ProcessedImage[],
    options: ImageStorageOptions = {},
    onProgress?: (imageIndex: number, progress: ImageUploadProgress) => void,
    onComplete?: (results: StoredImageResult[]) => void
  ): Promise<StoredImageResult[]> {
    const results: StoredImageResult[] = []

    for (let i = 0; i < images.length; i++) {
      const image = images[i]
      
      try {
        const result = await this.storeImage(
          image,
          options,
          (progress) => onProgress?.(i, progress)
        )
        results.push(result)
      } catch (error) {
        console.error(`Failed to store image ${image.name}:`, error)
        onProgress?.(i, {
          stage: 'error',
          progress: 0,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    onComplete?.(results)
    return results
  }

  /**
   * Upload a file to Supabase storage
   */
  private async uploadFile(
    file: File,
    path: string,
    bucket: string = this.STORAGE_BUCKET
  ): Promise<{ success: boolean; path?: string; error?: string }> {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true, path: data.path }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown upload error'
      }
    }
  }

  /**
   * Generate public URLs for stored files
   */
  private async generatePublicUrls(paths: {
    original: string
    optimized?: string
    thumbnails: { [key: string]: string }
  }): Promise<StoredImageResult['urls']> {
    const urls: StoredImageResult['urls'] = {
      original: '',
      thumbnails: {}
    }

    // Get original URL
    const { data: originalUrl } = supabase.storage
      .from(this.STORAGE_BUCKET)
      .getPublicUrl(paths.original)
    urls.original = originalUrl.publicUrl

    // Get optimized URL
    if (paths.optimized) {
      const { data: optimizedUrl } = supabase.storage
        .from(this.STORAGE_BUCKET)
        .getPublicUrl(paths.optimized)
      urls.optimized = optimizedUrl.publicUrl
    }

    // Get thumbnail URLs
    for (const [size, path] of Object.entries(paths.thumbnails)) {
      const { data: thumbnailUrl } = supabase.storage
        .from(this.THUMBNAILS_BUCKET)
        .getPublicUrl(path)
      urls.thumbnails![size] = thumbnailUrl.publicUrl
    }

    // Set primary thumbnail URL
    if (urls.thumbnails!['300x300']) {
      urls.thumbnail = urls.thumbnails!['300x300']
    }

    return urls
  }

  /**
   * Delete an image and all its variants
   */
  async deleteImage(assetId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Get asset metadata
      const { data: asset, error: fetchError } = await supabase
        .from('project_assets')
        .select('*')
        .eq('id', assetId)
        .single()

      if (fetchError) {
        return { success: false, error: `Failed to fetch asset: ${fetchError.message}` }
      }

      // Delete files from storage
      const filesToDelete: string[] = [asset.file_path]
      
      if (asset.metadata?.optimized_versions?.web) {
        filesToDelete.push(asset.metadata.optimized_versions.web)
      }

      // Delete original and optimized files
      const { error: storageError } = await supabase.storage
        .from(this.STORAGE_BUCKET)
        .remove(filesToDelete)

      if (storageError) {
        console.warn('Failed to delete some storage files:', storageError)
      }

      // Delete thumbnails
      if (asset.metadata?.optimized_versions) {
        const thumbnailPaths = Object.values(asset.metadata.optimized_versions)
          .filter(path => typeof path === 'string' && path.startsWith('thumbnails/'))
        
        if (thumbnailPaths.length > 0) {
          const { error: thumbnailError } = await supabase.storage
            .from(this.THUMBNAILS_BUCKET)
            .remove(thumbnailPaths as string[])

          if (thumbnailError) {
            console.warn('Failed to delete thumbnail files:', thumbnailError)
          }
        }
      }

      // Delete database record
      const { error: dbError } = await supabase
        .from('project_assets')
        .delete()
        .eq('id', assetId)

      if (dbError) {
        return { success: false, error: `Failed to delete asset record: ${dbError.message}` }
      }

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown deletion error'
      }
    }
  }

  /**
   * Get stored images for a project
   */
  async getProjectImages(projectId: string): Promise<{
    success: boolean
    images?: (ProjectAsset & { urls: StoredImageResult['urls'] })[]
    error?: string
  }> {
    try {
      const { data: assets, error } = await supabase
        .from('project_assets')
        .select('*')
        .eq('project_id', projectId)
        .eq('type', 'frame')
        .order('order_index', { ascending: true })

      if (error) {
        return { success: false, error: error.message }
      }

      // Generate URLs for each asset
      const imagesWithUrls = await Promise.all(
        assets.map(async (asset) => {
          const urls = await this.generatePublicUrls({
            original: asset.file_path,
            optimized: asset.metadata?.optimized_versions?.web,
            thumbnails: asset.metadata?.optimized_versions ? 
              Object.fromEntries(
                Object.entries(asset.metadata.optimized_versions)
                  .filter(([key]) => key.startsWith('thumb_'))
                  .map(([key, value]) => [key.replace('thumb_', ''), value])
              ) : {}
          })

          return { ...asset, urls }
        })
      )

      return { success: true, images: imagesWithUrls }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown fetch error'
      }
    }
  }

  /**
   * Update image order within a project
   */
  async updateImageOrder(
    imageIds: string[],
    projectId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const updates = imageIds.map((id, index) => ({
        id,
        order_index: index
      }))

      const { error } = await supabase
        .from('project_assets')
        .upsert(updates, { onConflict: 'id' })

      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown update error'
      }
    }
  }

  /**
   * Get storage usage statistics
   */
  async getStorageStats(): Promise<{
    success: boolean
    stats?: {
      totalImages: number
      totalSize: number
      thumbnailsCount: number
      optimizedCount: number
    }
    error?: string
  }> {
    try {
      const { data: assets, error } = await supabase
        .from('project_assets')
        .select('file_size, metadata')
        .eq('type', 'frame')

      if (error) {
        return { success: false, error: error.message }
      }

      const stats = assets.reduce(
        (acc, asset) => {
          acc.totalImages++
          acc.totalSize += asset.file_size
          
          if (asset.metadata?.optimized_versions?.web) {
            acc.optimizedCount++
          }
          
          if (asset.metadata?.thumbnail_path) {
            acc.thumbnailsCount++
          }
          
          return acc
        },
        { totalImages: 0, totalSize: 0, thumbnailsCount: 0, optimizedCount: 0 }
      )

      return { success: true, stats }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown stats error'
      }
    }
  }

  /**
   * Sanitize file name for storage
   */
  private sanitizeFileName(fileName: string): string {
    return fileName
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
  }
}

// Singleton instance
export const imageStorageService = new ImageStorageService()

// Convenience functions
export const storeImage = (
  image: ProcessedImage,
  options?: ImageStorageOptions,
  onProgress?: (progress: ImageUploadProgress) => void
) => imageStorageService.storeImage(image, options, onProgress)

export const storeImages = (
  images: ProcessedImage[],
  options?: ImageStorageOptions,
  onProgress?: (imageIndex: number, progress: ImageUploadProgress) => void,
  onComplete?: (results: StoredImageResult[]) => void
) => imageStorageService.storeImages(images, options, onProgress, onComplete)

export const deleteImage = (assetId: string) => 
  imageStorageService.deleteImage(assetId)

export const getProjectImages = (projectId: string) =>
  imageStorageService.getProjectImages(projectId)

export const updateImageOrder = (imageIds: string[], projectId: string) =>
  imageStorageService.updateImageOrder(imageIds, projectId)

export const getStorageStats = () =>
  imageStorageService.getStorageStats()

export default imageStorageService