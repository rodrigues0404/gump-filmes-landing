import { useState, useCallback } from 'react'
import { useFileUpload, UploadFile } from './useFileUpload'
import { optimizeFile, generateThumbnail } from '@/lib/fileOptimization'
import { createImageValidator } from '@/lib/fileValidation'

export interface ImageUploadOptions {
  projectId?: string
  maxFiles?: number
  maxFileSize?: number
  generateThumbnails?: boolean
  optimizeImages?: boolean
  thumbnailSize?: { width: number; height: number }
  onUploadComplete?: (images: ProcessedImage[]) => void
  onUploadProgress?: (progress: ImageUploadProgress[]) => void
  onError?: (error: string) => void
}

export interface ProcessedImage extends UploadFile {
  thumbnail?: File
  optimized?: File
  metadata: {
    width: number
    height: number
    aspectRatio: number
    hasExif: boolean
    compressionRatio?: number
  }
}

export interface ImageUploadProgress {
  fileId: string
  fileName: string
  stage: 'validating' | 'uploading' | 'optimizing' | 'generating-thumbnail' | 'completed' | 'error'
  progress: number
  error?: string
}

export const useImageUpload = (options: ImageUploadOptions = {}) => {
  const {
    projectId,
    maxFiles = 20,
    maxFileSize = 10 * 1024 * 1024, // 10MB
    generateThumbnails = true,
    optimizeImages = true,
    thumbnailSize = { width: 300, height: 300 },
    onUploadComplete,
    onUploadProgress,
    onError
  } = options

  const [processedImages, setProcessedImages] = useState<ProcessedImage[]>([])
  const [uploadProgress, setUploadProgress] = useState<ImageUploadProgress[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  // Create image validator
  const imageValidator = createImageValidator({
    maxFileSize,
    minResolution: { width: 100, height: 100 },
    maxResolution: { width: 8192, height: 8192 }
  })

  const updateProgress = useCallback((fileId: string, updates: Partial<ImageUploadProgress>) => {
    setUploadProgress(prev => {
      const existing = prev.find(p => p.fileId === fileId)
      if (existing) {
        return prev.map(p => p.fileId === fileId ? { ...p, ...updates } : p)
      } else {
        return [...prev, { fileId, fileName: '', stage: 'validating', progress: 0, ...updates } as ImageUploadProgress]
      }
    })
    
    // Notify parent component
    onUploadProgress?.(uploadProgress)
  }, [uploadProgress, onUploadProgress])

  const processImages = useCallback(async (files: UploadFile[]): Promise<ProcessedImage[]> => {
    setIsProcessing(true)
    const processed: ProcessedImage[] = []

    try {
      for (const file of files) {
        updateProgress(file.id, {
          fileName: file.name,
          stage: 'validating',
          progress: 0
        })

        // Validate image
        const validationResult = await imageValidator.validateFile(file)
        if (!validationResult.isValid) {
          const errorMessage = validationResult.errors.map(e => e.message).join(', ')
          updateProgress(file.id, {
            stage: 'error',
            progress: 0,
            error: errorMessage
          })
          onError?.(errorMessage)
          continue
        }

        updateProgress(file.id, {
          stage: 'uploading',
          progress: 25
        })

        // Extract basic metadata
        const metadata = await extractImageMetadata(file)
        
        let processedImage: ProcessedImage = {
          ...file,
          metadata
        }

        // Generate thumbnail if requested
        if (generateThumbnails) {
          updateProgress(file.id, {
            stage: 'generating-thumbnail',
            progress: 50
          })

          const thumbnail = await generateThumbnail(file, {
            width: thumbnailSize.width,
            height: thumbnailSize.height,
            quality: 0.8,
            crop: true,
            maintainAspectRatio: true
          })

          if (thumbnail) {
            processedImage.thumbnail = thumbnail
          }
        }

        // Optimize image if requested
        if (optimizeImages) {
          updateProgress(file.id, {
            stage: 'optimizing',
            progress: 75
          })

          const optimizationResult = await optimizeFile(file, {
            quality: 0.85,
            maxWidth: 1920,
            maxHeight: 1080,
            maintainAspectRatio: true
          })

          if (optimizationResult.optimizedFile && !optimizationResult.error) {
            processedImage.optimized = optimizationResult.optimizedFile
            processedImage.metadata.compressionRatio = optimizationResult.metadata.compressionRatio
          }
        }

        updateProgress(file.id, {
          stage: 'completed',
          progress: 100
        })

        processed.push(processedImage)
      }

      setProcessedImages(prev => [...prev, ...processed])
      onUploadComplete?.(processed)
      
      return processed
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error during image processing'
      onError?.(errorMessage)
      throw error
    } finally {
      setIsProcessing(false)
    }
  }, [
    imageValidator,
    generateThumbnails,
    optimizeImages,
    thumbnailSize,
    onUploadComplete,
    onError,
    updateProgress
  ])

  // Use the base file upload hook with image-specific processing
  const fileUploadHook = useFileUpload({
    acceptedTypes: 'image',
    maxFiles,
    maxFileSize,
    onUploadComplete: processImages,
    onValidationError: (errors) => {
      errors.forEach(error => {
        onError?.(`${error.file.name}: ${error.message}`)
      })
    }
  })

  const clearProcessedImages = useCallback(() => {
    setProcessedImages([])
    setUploadProgress([])
  }, [])

  const removeProcessedImage = useCallback((imageId: string) => {
    setProcessedImages(prev => prev.filter(img => img.id !== imageId))
    setUploadProgress(prev => prev.filter(p => p.fileId !== imageId))
  }, [])

  const getImageById = useCallback((imageId: string) => {
    return processedImages.find(img => img.id === imageId)
  }, [processedImages])

  const getUploadStats = useCallback(() => {
    const total = uploadProgress.length
    const completed = uploadProgress.filter(p => p.stage === 'completed').length
    const failed = uploadProgress.filter(p => p.stage === 'error').length
    const processing = uploadProgress.filter(p => 
      ['validating', 'uploading', 'optimizing', 'generating-thumbnail'].includes(p.stage)
    ).length

    return {
      total,
      completed,
      failed,
      processing,
      overallProgress: total > 0 ? (completed / total) * 100 : 0
    }
  }, [uploadProgress])

  return {
    // From base file upload hook
    ...fileUploadHook,
    
    // Image-specific state
    processedImages,
    uploadProgress,
    isProcessing,
    
    // Image-specific actions
    processImages,
    clearProcessedImages,
    removeProcessedImage,
    getImageById,
    getUploadStats
  }
}

// Helper function to extract image metadata
async function extractImageMetadata(file: File): Promise<ProcessedImage['metadata']> {
  return new Promise((resolve) => {
    const img = new Image()
    
    img.onload = () => {
      const metadata = {
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio: img.naturalWidth / img.naturalHeight,
        hasExif: false // Will be updated if EXIF data is found
      }
      
      resolve(metadata)
      URL.revokeObjectURL(img.src)
    }
    
    img.onerror = () => {
      resolve({
        width: 0,
        height: 0,
        aspectRatio: 1,
        hasExif: false
      })
      URL.revokeObjectURL(img.src)
    }
    
    img.src = URL.createObjectURL(file)
  })
}

export default useImageUpload