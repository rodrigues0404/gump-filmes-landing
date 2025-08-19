export interface OptimizationOptions {
  quality?: number // 0-1 for images, 0-51 for video (lower = better quality)
  maxWidth?: number
  maxHeight?: number
  format?: string
  maintainAspectRatio?: boolean
}

export interface ThumbnailOptions extends OptimizationOptions {
  width?: number
  height?: number
  crop?: boolean
}

export interface VideoCompressionOptions extends OptimizationOptions {
  targetBitrate?: number // in bps
  maxDuration?: number // in seconds
  extractPoster?: boolean
  posterTime?: number // time in seconds to extract poster
}

export interface OptimizationResult {
  originalFile: File
  optimizedFile?: File
  thumbnail?: File
  poster?: File
  metadata: {
    originalSize: number
    optimizedSize?: number
    compressionRatio?: number
    dimensions?: { width: number; height: number }
    duration?: number
  }
  error?: string
}

export class FileOptimizer {
  /**
   * Generate thumbnail for image files
   */
  async generateImageThumbnail(
    file: File, 
    options: ThumbnailOptions = {}
  ): Promise<File | null> {
    const {
      width = 300,
      height = 300,
      quality = 0.8,
      format = 'image/jpeg',
      crop = true,
      maintainAspectRatio = true
    } = options

    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas context not available')

      const img = await this.loadImage(file)
      
      let { width: imgWidth, height: imgHeight } = img
      let { width: targetWidth, height: targetHeight } = { width, height }

      if (maintainAspectRatio && !crop) {
        const aspectRatio = imgWidth / imgHeight
        if (aspectRatio > 1) {
          targetHeight = targetWidth / aspectRatio
        } else {
          targetWidth = targetHeight * aspectRatio
        }
      }

      canvas.width = targetWidth
      canvas.height = targetHeight

      if (crop && maintainAspectRatio) {
        // Calculate crop dimensions to maintain aspect ratio
        const targetAspectRatio = targetWidth / targetHeight
        const imgAspectRatio = imgWidth / imgHeight

        let sourceX = 0, sourceY = 0, sourceWidth = imgWidth, sourceHeight = imgHeight

        if (imgAspectRatio > targetAspectRatio) {
          // Image is wider, crop horizontally
          sourceWidth = imgHeight * targetAspectRatio
          sourceX = (imgWidth - sourceWidth) / 2
        } else {
          // Image is taller, crop vertically
          sourceHeight = imgWidth / targetAspectRatio
          sourceY = (imgHeight - sourceHeight) / 2
        }

        ctx.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, targetWidth, targetHeight)
      } else {
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
      }

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const thumbnailFile = new File([blob], `thumb_${file.name}`, {
              type: format,
              lastModified: Date.now()
            })
            resolve(thumbnailFile)
          } else {
            resolve(null)
          }
        }, format, quality)
      })
    } catch (error) {
      console.error('Thumbnail generation failed:', error)
      return null
    }
  }

  /**
   * Optimize image file by resizing and compressing
   */
  async optimizeImage(
    file: File, 
    options: OptimizationOptions = {}
  ): Promise<OptimizationResult> {
    const {
      quality = 0.8,
      maxWidth = 1920,
      maxHeight = 1080,
      format = file.type,
      maintainAspectRatio = true
    } = options

    try {
      const img = await this.loadImage(file)
      let { width: imgWidth, height: imgHeight } = img

      // Calculate new dimensions
      if (imgWidth > maxWidth || imgHeight > maxHeight) {
        if (maintainAspectRatio) {
          const aspectRatio = imgWidth / imgHeight
          if (aspectRatio > 1) {
            imgWidth = Math.min(imgWidth, maxWidth)
            imgHeight = imgWidth / aspectRatio
          } else {
            imgHeight = Math.min(imgHeight, maxHeight)
            imgWidth = imgHeight * aspectRatio
          }
        } else {
          imgWidth = Math.min(imgWidth, maxWidth)
          imgHeight = Math.min(imgHeight, maxHeight)
        }
      }

      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas context not available')

      canvas.width = imgWidth
      canvas.height = imgHeight
      ctx.drawImage(img, 0, 0, imgWidth, imgHeight)

      const optimizedFile = await new Promise<File>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const optimizedFile = new File([blob], file.name, {
              type: format,
              lastModified: Date.now()
            })
            resolve(optimizedFile)
          } else {
            reject(new Error('Failed to create optimized image'))
          }
        }, format, quality)
      })

      // Generate thumbnail
      const thumbnail = await this.generateImageThumbnail(file)

      return {
        originalFile: file,
        optimizedFile,
        thumbnail: thumbnail || undefined,
        metadata: {
          originalSize: file.size,
          optimizedSize: optimizedFile.size,
          compressionRatio: file.size / optimizedFile.size,
          dimensions: { width: imgWidth, height: imgHeight }
        }
      }
    } catch (error) {
      return {
        originalFile: file,
        metadata: {
          originalSize: file.size
        },
        error: error instanceof Error ? error.message : 'Unknown optimization error'
      }
    }
  }

  /**
   * Extract poster frame from video
   */
  async extractVideoPoster(
    file: File, 
    timeInSeconds: number = 1
  ): Promise<File | null> {
    try {
      const video = await this.loadVideo(file)
      
      // Seek to specified time
      video.currentTime = Math.min(timeInSeconds, video.duration || 1)
      
      // Wait for seek to complete
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked)
          resolve()
        }
        video.addEventListener('seeked', onSeeked)
      })

      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas context not available')

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      ctx.drawImage(video, 0, 0)

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const posterFile = new File([blob], `poster_${file.name}.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now()
            })
            resolve(posterFile)
          } else {
            resolve(null)
          }
        }, 'image/jpeg', 0.8)
      })
    } catch (error) {
      console.error('Poster extraction failed:', error)
      return null
    }
  }

  /**
   * Simulate video compression (in a real implementation, this would use FFmpeg or similar)
   */
  async compressVideo(
    file: File, 
    options: VideoCompressionOptions = {}
  ): Promise<OptimizationResult> {
    const {
      quality = 23, // CRF value for H.264
      maxWidth = 1920,
      maxHeight = 1080,
      targetBitrate = 2000000, // 2 Mbps
      extractPoster = true,
      posterTime = 1
    } = options

    try {
      const video = await this.loadVideo(file)
      const metadata = {
        originalSize: file.size,
        dimensions: { width: video.videoWidth, height: video.videoHeight },
        duration: video.duration
      }

      // In a real implementation, you would:
      // 1. Use FFmpeg.wasm or server-side processing
      // 2. Apply actual video compression
      // 3. Resize video if needed
      // 4. Adjust bitrate and quality settings

      // For demo purposes, we'll simulate compression by creating a "compressed" file
      // with reduced size (this is just for demonstration)
      const compressionRatio = this.calculateCompressionRatio(file.size, quality, targetBitrate, video.duration)
      const simulatedCompressedSize = Math.floor(file.size / compressionRatio)
      
      // Create a simulated compressed file (in reality, this would be the actual compressed video)
      const compressedBlob = file.slice(0, simulatedCompressedSize)
      const optimizedFile = new File([compressedBlob], file.name, {
        type: file.type,
        lastModified: Date.now()
      })

      // Extract poster frame
      let poster: File | undefined
      if (extractPoster) {
        poster = await this.extractVideoPoster(file, posterTime) || undefined
      }

      return {
        originalFile: file,
        optimizedFile,
        poster,
        metadata: {
          ...metadata,
          optimizedSize: simulatedCompressedSize,
          compressionRatio
        }
      }
    } catch (error) {
      return {
        originalFile: file,
        metadata: {
          originalSize: file.size
        },
        error: error instanceof Error ? error.message : 'Unknown compression error'
      }
    }
  }

  /**
   * Optimize file based on type
   */
  async optimizeFile(
    file: File, 
    options: OptimizationOptions = {}
  ): Promise<OptimizationResult> {
    if (file.type.startsWith('image/')) {
      return this.optimizeImage(file, options)
    } else if (file.type.startsWith('video/')) {
      return this.compressVideo(file, options as VideoCompressionOptions)
    } else {
      return {
        originalFile: file,
        metadata: {
          originalSize: file.size
        },
        error: 'Unsupported file type for optimization'
      }
    }
  }

  private async loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = URL.createObjectURL(file)
    })
  }

  private async loadVideo(file: File): Promise<HTMLVideoElement> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      video.preload = 'metadata'
      
      video.onloadedmetadata = () => resolve(video)
      video.onerror = () => reject(new Error('Failed to load video'))
      
      video.src = URL.createObjectURL(file)
    })
  }

  private calculateCompressionRatio(
    fileSize: number, 
    quality: number, 
    targetBitrate: number, 
    duration: number
  ): number {
    // Simplified compression ratio calculation
    // In reality, this would depend on many factors including content complexity
    const qualityFactor = Math.max(0.1, (51 - quality) / 51) // Higher quality = less compression
    const bitrateRatio = Math.min(2, fileSize * 8 / duration / targetBitrate)
    return Math.max(1.1, qualityFactor * bitrateRatio * 2)
  }
}

// Convenience functions
export const optimizeFile = async (
  file: File, 
  options?: OptimizationOptions
): Promise<OptimizationResult> => {
  const optimizer = new FileOptimizer()
  return optimizer.optimizeFile(file, options)
}

export const generateThumbnail = async (
  file: File, 
  options?: ThumbnailOptions
): Promise<File | null> => {
  const optimizer = new FileOptimizer()
  return optimizer.generateImageThumbnail(file, options)
}

export const extractPoster = async (
  file: File, 
  timeInSeconds?: number
): Promise<File | null> => {
  const optimizer = new FileOptimizer()
  return optimizer.extractVideoPoster(file, timeInSeconds)
}