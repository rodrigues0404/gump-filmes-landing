import { useState, useCallback } from 'react'
import { useImageUpload, ProcessedImage } from './useImageUpload'
import { 
  imageStorageService, 
  ImageStorageOptions, 
  StoredImageResult,
  ImageUploadProgress as StorageProgress
} from '@/services/imageStorageService'

export interface ImageUploadWithStorageOptions extends ImageStorageOptions {
  // Image processing options
  maxFiles?: number
  maxFileSize?: number
  generateThumbnails?: boolean
  optimizeImages?: boolean
  thumbnailSize?: { width: number; height: number }
  
  // Storage options
  projectId?: string
  thumbnailSizes?: { width: number; height: number }[]
  compressionQuality?: number
  
  // Callbacks
  onUploadComplete?: (results: StoredImageResult[]) => void
  onUploadProgress?: (imageIndex: number, progress: StorageProgress) => void
  onError?: (error: string) => void
}

export interface ImageUploadState {
  isUploading: boolean
  uploadProgress: { [imageId: string]: StorageProgress }
  storedImages: StoredImageResult[]
  errors: { [imageId: string]: string }
}

export const useImageUploadWithStorage = (options: ImageUploadWithStorageOptions = {}) => {
  const {
    projectId,
    maxFiles = 20,
    maxFileSize = 10 * 1024 * 1024, // 10MB
    generateThumbnails = true,
    optimizeImages = true,
    thumbnailSize = { width: 300, height: 300 },
    thumbnailSizes = [
      { width: 150, height: 150 },
      { width: 300, height: 300 },
      { width: 600, height: 600 }
    ],
    compressionQuality = 0.85,
    onUploadComplete,
    onUploadProgress,
    onError
  } = options

  const [uploadState, setUploadState] = useState<ImageUploadState>({
    isUploading: false,
    uploadProgress: {},
    storedImages: [],
    errors: {}
  })

  // Use the base image upload hook for processing
  const imageUploadHook = useImageUpload({
    maxFiles,
    maxFileSize,
    generateThumbnails,
    optimizeImages,
    thumbnailSize,
    onUploadComplete: handleProcessedImages,
    onError: (error) => {
      console.error('Image processing error:', error)
      onError?.(error)
    }
  })

  const updateProgress = useCallback((imageId: string, progress: StorageProgress) => {
    setUploadState(prev => ({
      ...prev,
      uploadProgress: {
        ...prev.uploadProgress,
        [imageId]: progress
      }
    }))
  }, [])

  const updateError = useCallback((imageId: string, error: string) => {
    setUploadState(prev => ({
      ...prev,
      errors: {
        ...prev.errors,
        [imageId]: error
      }
    }))
  }, [])

  async function handleProcessedImages(processedImages: ProcessedImage[]) {
    console.log('📸 Starting storage upload for processed images:', processedImages.length)
    
    setUploadState(prev => ({
      ...prev,
      isUploading: true,
      uploadProgress: {},
      errors: {}
    }))

    try {
      const storageOptions: ImageStorageOptions = {
        projectId,
        generateThumbnails,
        optimizeImages,
        thumbnailSizes,
        compressionQuality
      }

      const results = await imageStorageService.storeImages(
        processedImages,
        storageOptions,
        (imageIndex, progress) => {
          const image = processedImages[imageIndex]
          updateProgress(image.id, progress)
          onUploadProgress?.(imageIndex, progress)
        },
        (results) => {
          console.log('✅ All images stored successfully:', results.length)
          setUploadState(prev => ({
            ...prev,
            isUploading: false,
            storedImages: [...prev.storedImages, ...results]
          }))
          onUploadComplete?.(results)
        }
      )

      return results
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown storage error'
      console.error('❌ Storage error:', errorMessage)
      
      setUploadState(prev => ({
        ...prev,
        isUploading: false
      }))
      
      onError?.(errorMessage)
      throw error
    }
  }

  const deleteStoredImage = useCallback(async (assetId: string) => {
    try {
      const result = await imageStorageService.deleteImage(assetId)
      
      if (result.success) {
        setUploadState(prev => ({
          ...prev,
          storedImages: prev.storedImages.filter(img => img.asset.id !== assetId)
        }))
        return true
      } else {
        onError?.(result.error || 'Failed to delete image')
        return false
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown deletion error'
      onError?.(errorMessage)
      return false
    }
  }, [onError])

  const loadProjectImages = useCallback(async (projectId: string) => {
    try {
      const result = await imageStorageService.getProjectImages(projectId)
      
      if (result.success && result.images) {
        const storedResults: StoredImageResult[] = result.images.map(image => ({
          asset: image,
          urls: image.urls,
          metadata: {
            originalSize: image.file_size,
            optimizedSize: undefined, // Would need to be stored in metadata
            compressionRatio: undefined,
            thumbnailsGenerated: Object.keys(image.urls.thumbnails || {}).length
          }
        }))

        setUploadState(prev => ({
          ...prev,
          storedImages: storedResults
        }))

        return storedResults
      } else {
        onError?.(result.error || 'Failed to load project images')
        return []
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown load error'
      onError?.(errorMessage)
      return []
    }
  }, [onError])

  const updateImageOrder = useCallback(async (imageIds: string[], projectId: string) => {
    try {
      const result = await imageStorageService.updateImageOrder(imageIds, projectId)
      
      if (!result.success) {
        onError?.(result.error || 'Failed to update image order')
        return false
      }
      
      // Update local state to reflect new order
      setUploadState(prev => {
        const orderedImages = imageIds.map(id => 
          prev.storedImages.find(img => img.asset.id === id)
        ).filter(Boolean) as StoredImageResult[]
        
        return {
          ...prev,
          storedImages: orderedImages
        }
      })
      
      return true
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown order update error'
      onError?.(errorMessage)
      return false
    }
  }, [onError])

  const getStorageStats = useCallback(async () => {
    try {
      const result = await imageStorageService.getStorageStats()
      
      if (result.success) {
        return result.stats
      } else {
        onError?.(result.error || 'Failed to get storage stats')
        return null
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown stats error'
      onError?.(errorMessage)
      return null
    }
  }, [onError])

  const clearUploadState = useCallback(() => {
    setUploadState({
      isUploading: false,
      uploadProgress: {},
      storedImages: [],
      errors: {}
    })
  }, [])

  const getOverallProgress = useCallback(() => {
    const progressValues = Object.values(uploadState.uploadProgress)
    if (progressValues.length === 0) return 0
    
    const totalProgress = progressValues.reduce((sum, progress) => sum + progress.progress, 0)
    return Math.round(totalProgress / progressValues.length)
  }, [uploadState.uploadProgress])

  const getUploadStats = useCallback(() => {
    const progressEntries = Object.entries(uploadState.uploadProgress)
    const total = progressEntries.length
    const completed = progressEntries.filter(([_, progress]) => progress.stage === 'completed').length
    const failed = progressEntries.filter(([_, progress]) => progress.stage === 'error').length
    const uploading = progressEntries.filter(([_, progress]) => 
      ['uploading', 'optimizing', 'generating-thumbnails', 'storing-metadata'].includes(progress.stage)
    ).length

    return {
      total,
      completed,
      failed,
      uploading,
      overallProgress: getOverallProgress()
    }
  }, [uploadState.uploadProgress, getOverallProgress])

  return {
    // From base image upload hook
    ...imageUploadHook,
    
    // Storage-specific state
    ...uploadState,
    
    // Storage-specific actions
    deleteStoredImage,
    loadProjectImages,
    updateImageOrder,
    getStorageStats,
    clearUploadState,
    
    // Computed values
    getOverallProgress,
    getUploadStats
  }
}

export default useImageUploadWithStorage