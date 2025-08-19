import { supabase, STORAGE_BUCKET, getProjectPath, getAssetUrl } from '@/lib/supabase'
import { ProjectAsset, ProjectAssetInsert } from '@/types/database'

export interface VideoProcessingOptions {
  projectId?: string
  generateThumbnail?: boolean
  generatePoster?: boolean
  optimizeForWeb?: boolean
  extractMetadata?: boolean
  quality?: number
  maxWidth?: number
  maxHeight?: number
}

export interface VideoMetadata {
  duration: number
  width: number
  height: number
  fps?: number
  bitrate?: number
  codec?: string
  size: number
  aspectRatio: number
}

export interface VideoProcessingResult {
  originalFile: {
    path: string
    publicUrl: string
    size: number
  }
  optimizedFile?: {
    path: string
    publicUrl: string
    size: number
  }
  thumbnail?: {
    path: string
    publicUrl: string
    size: number
  }
  poster?: {
    path: string
    publicUrl: string
    size: number
  }
  metadata: VideoMetadata
  processingTime: number
}

export interface UploadProgress {
  stage: 'uploading' | 'processing' | 'optimizing' | 'generating_thumbnail' | 'generating_poster' | 'saving_metadata' | 'completed'
  progress: number
  message: string
}

export class VideoProcessingService {
  private onProgress?: (progress: UploadProgress) => void

  constructor(onProgress?: (progress: UploadProgress) => void) {
    this.onProgress = onProgress
  }

  /**
   * Process and upload a video file with all optimizations
   */
  async processAndUploadVideo(
    file: File,
    options: VideoProcessingOptions = {}
  ): Promise<VideoProcessingResult> {
    const startTime = Date.now()
    
    const {
      projectId,
      generateThumbnail = true,
      generatePoster = true,
      optimizeForWeb = true,
      extractMetadata = true,
      quality = 0.8,
      maxWidth = 1920,
      maxHeight = 1080
    } = options

    try {
      // Stage 1: Upload original file
      this.updateProgress('uploading', 10, 'Uploading original video...')
      const originalUpload = await this.uploadOriginalVideo(file, projectId)

      // Stage 2: Extract metadata
      this.updateProgress('processing', 25, 'Extracting video metadata...')
      const metadata = extractMetadata ? await this.extractVideoMetadata(file) : await this.getBasicMetadata(file)

      // Stage 3: Generate thumbnail
      let thumbnailUpload: { path: string; publicUrl: string; size: number } | undefined
      if (generateThumbnail) {
        this.updateProgress('generating_thumbnail', 40, 'Generating thumbnail...')
        thumbnailUpload = await this.generateAndUploadThumbnail(file, projectId)
      }

      // Stage 4: Generate poster frame
      let posterUpload: { path: string; publicUrl: string; size: number } | undefined
      if (generatePoster) {
        this.updateProgress('generating_poster', 60, 'Generating poster frame...')
        posterUpload = await this.generateAndUploadPoster(file, projectId)
      }

      // Stage 5: Optimize for web (if needed)
      let optimizedUpload: { path: string; publicUrl: string; size: number } | undefined
      if (optimizeForWeb && this.shouldOptimize(file, metadata)) {
        this.updateProgress('optimizing', 80, 'Optimizing video for web...')
        optimizedUpload = await this.optimizeAndUploadVideo(file, {
          quality,
          maxWidth,
          maxHeight
        }, projectId)
      }

      // Stage 6: Complete
      this.updateProgress('completed', 100, 'Video processing completed!')

      const processingTime = Date.now() - startTime

      return {
        originalFile: originalUpload,
        optimizedFile: optimizedUpload,
        thumbnail: thumbnailUpload,
        poster: posterUpload,
        metadata,
        processingTime
      }

    } catch (error) {
      console.error('❌ Video processing failed:', error)
      throw new Error(`Video processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Upload original video file to Supabase Storage
   */
  private async uploadOriginalVideo(
    file: File,
    projectId?: string
  ): Promise<{ path: string; publicUrl: string; size: number }> {
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substr(2, 9)
    const extension = file.name.split('.').pop() || 'mp4'
    const filename = `${timestamp}-${randomId}.${extension}`

    let uploadPath: string
    if (projectId) {
      const paths = getProjectPath(projectId)
      uploadPath = `${paths.videos}${filename}`
    } else {
      uploadPath = `videos/${filename}`
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(uploadPath, file, { upsert: false })

    if (error) {
      throw new Error(`Failed to upload video: ${error.message}`)
    }

    const publicUrl = getAssetUrl(uploadPath)

    return {
      path: uploadPath,
      publicUrl,
      size: file.size
    }
  }

  /**
   * Extract comprehensive video metadata
   */
  private async extractVideoMetadata(file: File): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      const url = URL.createObjectURL(file)

      video.onloadedmetadata = () => {
        const metadata: VideoMetadata = {
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
          size: file.size,
          aspectRatio: video.videoWidth / video.videoHeight
        }

        URL.revokeObjectURL(url)
        resolve(metadata)
      }

      video.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Failed to extract video metadata'))
      }

      video.src = url
    })
  }

  /**
   * Get basic metadata without video element (fallback)
   */
  private async getBasicMetadata(file: File): Promise<VideoMetadata> {
    return {
      duration: 0,
      width: 0,
      height: 0,
      size: file.size,
      aspectRatio: 16/9 // Default aspect ratio
    }
  }

  /**
   * Generate and upload video thumbnail
   */
  private async generateAndUploadThumbnail(
    file: File,
    projectId?: string
  ): Promise<{ path: string; publicUrl: string; size: number }> {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const video = document.createElement('video')
    
    if (!ctx) {
      throw new Error('Canvas context not available')
    }

    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)

      video.onloadedmetadata = () => {
        // Set canvas size (thumbnail size)
        canvas.width = 320
        canvas.height = Math.round((video.videoHeight / video.videoWidth) * 320)

        // Seek to 10% of video duration for thumbnail
        video.currentTime = video.duration * 0.1
      }

      video.onseeked = async () => {
        try {
          // Draw video frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

          // Convert canvas to blob
          canvas.toBlob(async (blob) => {
            if (!blob) {
              reject(new Error('Failed to generate thumbnail blob'))
              return
            }

            try {
              // Upload thumbnail
              const timestamp = Date.now()
              const randomId = Math.random().toString(36).substr(2, 9)
              const filename = `thumb-${timestamp}-${randomId}.jpg`

              let uploadPath: string
              if (projectId) {
                const paths = getProjectPath(projectId)
                uploadPath = `${paths.thumbnails}${filename}`
              } else {
                uploadPath = `thumbnails/${filename}`
              }

              const { data, error } = await supabase.storage
                .from(STORAGE_BUCKET)
                .upload(uploadPath, blob, { upsert: false })

              if (error) {
                throw new Error(`Failed to upload thumbnail: ${error.message}`)
              }

              const publicUrl = getAssetUrl(uploadPath)

              URL.revokeObjectURL(url)
              resolve({
                path: uploadPath,
                publicUrl,
                size: blob.size
              })
            } catch (error) {
              URL.revokeObjectURL(url)
              reject(error)
            }
          }, 'image/jpeg', 0.8)
        } catch (error) {
          URL.revokeObjectURL(url)
          reject(error)
        }
      }

      video.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Failed to load video for thumbnail generation'))
      }

      video.src = url
    })
  }

  /**
   * Generate and upload video poster frame
   */
  private async generateAndUploadPoster(
    file: File,
    projectId?: string
  ): Promise<{ path: string; publicUrl: string; size: number }> {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const video = document.createElement('video')
    
    if (!ctx) {
      throw new Error('Canvas context not available')
    }

    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)

      video.onloadedmetadata = () => {
        // Set canvas size to video size (but limit max dimensions)
        const maxWidth = 1920
        const maxHeight = 1080
        
        let { videoWidth: width, videoHeight: height } = video
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width
          width = maxWidth
        }
        
        if (height > maxHeight) {
          width = (width * maxHeight) / height
          height = maxHeight
        }

        canvas.width = width
        canvas.height = height

        // Seek to 25% of video duration for poster
        video.currentTime = video.duration * 0.25
      }

      video.onseeked = async () => {
        try {
          // Draw video frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

          // Convert canvas to blob
          canvas.toBlob(async (blob) => {
            if (!blob) {
              reject(new Error('Failed to generate poster blob'))
              return
            }

            try {
              // Upload poster
              const timestamp = Date.now()
              const randomId = Math.random().toString(36).substr(2, 9)
              const filename = `poster-${timestamp}-${randomId}.jpg`

              let uploadPath: string
              if (projectId) {
                const paths = getProjectPath(projectId)
                uploadPath = `${paths.thumbnails}${filename}`
              } else {
                uploadPath = `posters/${filename}`
              }

              const { data, error } = await supabase.storage
                .from(STORAGE_BUCKET)
                .upload(uploadPath, blob, { upsert: false })

              if (error) {
                throw new Error(`Failed to upload poster: ${error.message}`)
              }

              const publicUrl = getAssetUrl(uploadPath)

              URL.revokeObjectURL(url)
              resolve({
                path: uploadPath,
                publicUrl,
                size: blob.size
              })
            } catch (error) {
              URL.revokeObjectURL(url)
              reject(error)
            }
          }, 'image/jpeg', 0.9)
        } catch (error) {
          URL.revokeObjectURL(url)
          reject(error)
        }
      }

      video.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Failed to load video for poster generation'))
      }

      video.src = url
    })
  }

  /**
   * Optimize video for web delivery (placeholder - would need server-side processing)
   */
  private async optimizeAndUploadVideo(
    file: File,
    options: { quality: number; maxWidth: number; maxHeight: number },
    projectId?: string
  ): Promise<{ path: string; publicUrl: string; size: number }> {
    // Note: Real video optimization would require server-side processing
    // For now, we'll just upload the original file with a different name
    // In a production environment, this would involve:
    // 1. Sending the video to a processing service (like AWS MediaConvert, FFmpeg, etc.)
    // 2. Transcoding to multiple formats/qualities
    // 3. Uploading the optimized versions

    console.log('⚠️ Video optimization is not implemented - uploading original file')
    
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substr(2, 9)
    const extension = file.name.split('.').pop() || 'mp4'
    const filename = `optimized-${timestamp}-${randomId}.${extension}`

    let uploadPath: string
    if (projectId) {
      const paths = getProjectPath(projectId)
      uploadPath = `${paths.videos}${filename}`
    } else {
      uploadPath = `videos/optimized/${filename}`
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(uploadPath, file, { upsert: false })

    if (error) {
      throw new Error(`Failed to upload optimized video: ${error.message}`)
    }

    const publicUrl = getAssetUrl(uploadPath)

    return {
      path: uploadPath,
      publicUrl,
      size: file.size
    }
  }

  /**
   * Determine if video should be optimized
   */
  private shouldOptimize(file: File, metadata: VideoMetadata): boolean {
    const maxSize = 50 * 1024 * 1024 // 50MB
    const maxWidth = 1920
    const maxHeight = 1080

    return (
      file.size > maxSize ||
      metadata.width > maxWidth ||
      metadata.height > maxHeight
    )
  }

  /**
   * Save video asset metadata to database
   */
  async saveVideoAsset(
    projectId: string,
    processingResult: VideoProcessingResult,
    fileName: string,
    mimeType: string
  ): Promise<ProjectAsset> {
    const assetData: ProjectAssetInsert = {
      project_id: projectId,
      type: 'video',
      file_path: processingResult.originalFile.path,
      file_name: fileName,
      file_size: processingResult.originalFile.size,
      mime_type: mimeType,
      order_index: 0,
      metadata: {
        width: processingResult.metadata.width,
        height: processingResult.metadata.height,
        duration: processingResult.metadata.duration,
        fps: processingResult.metadata.fps,
        bitrate: processingResult.metadata.bitrate,
        codec: processingResult.metadata.codec,
        is_primary: false
      }
    }

    const { data, error } = await supabase
      .from('project_assets')
      .insert(assetData)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to save video asset: ${error.message}`)
    }

    return data
  }

  /**
   * Update progress callback
   */
  private updateProgress(stage: UploadProgress['stage'], progress: number, message: string) {
    if (this.onProgress) {
      this.onProgress({ stage, progress, message })
    }
  }
}

/**
 * Convenience function to process a single video
 */
export const processVideo = async (
  file: File,
  options: VideoProcessingOptions = {},
  onProgress?: (progress: UploadProgress) => void
): Promise<VideoProcessingResult> => {
  const service = new VideoProcessingService(onProgress)
  return service.processAndUploadVideo(file, options)
}

/**
 * Convenience function to process multiple videos
 */
export const processMultipleVideos = async (
  files: File[],
  options: VideoProcessingOptions = {},
  onProgress?: (fileIndex: number, progress: UploadProgress) => void
): Promise<VideoProcessingResult[]> => {
  const results: VideoProcessingResult[] = []

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const service = new VideoProcessingService((progress) => {
      onProgress?.(i, progress)
    })

    const result = await service.processAndUploadVideo(file, options)
    results.push(result)
  }

  return results
}

export default VideoProcessingService