import { useState, useCallback } from 'react'
import { useDropzone, FileRejection, DropzoneOptions } from 'react-dropzone'
import { validateFile, FileValidationResult } from '@/lib/fileValidation'
import { optimizeFile, OptimizationResult } from '@/lib/fileOptimization'

export interface UploadFile extends File {
  id: string
  preview?: string
  thumbnail?: File
  poster?: File
  optimized?: File
  validationResult?: FileValidationResult
  optimizationResult?: OptimizationResult
}

export interface UploadProgress {
  fileId: string
  fileName: string
  progress: number
  status: 'pending' | 'validating' | 'optimizing' | 'uploading' | 'processing' | 'completed' | 'error'
  error?: string
}

export interface FileValidationError {
  code: string
  message: string
  file: File
}

export interface UseFileUploadOptions {
  acceptedTypes?: 'video' | 'image' | 'all'
  maxFiles?: number
  maxFileSize?: number
  enableValidation?: boolean
  enableOptimization?: boolean
  optimizationOptions?: {
    quality?: number
    maxWidth?: number
    maxHeight?: number
    generateThumbnails?: boolean
    extractPosters?: boolean
  }
  onUploadComplete?: (files: UploadFile[]) => void
  onUploadProgress?: (progress: UploadProgress[]) => void
  onValidationError?: (errors: FileValidationError[]) => void
}

const ACCEPTED_VIDEO_TYPES = {
  'video/mp4': ['.mp4'],
  'video/quicktime': ['.mov'],
  'video/x-msvideo': ['.avi'],
  'video/x-matroska': ['.mkv']
}

const ACCEPTED_IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp']
}

const DEFAULT_MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB
const DEFAULT_MAX_FILES = 5

export const useFileUpload = (options: UseFileUploadOptions = {}) => {
  const {
    acceptedTypes = 'all',
    maxFiles = DEFAULT_MAX_FILES,
    maxFileSize = DEFAULT_MAX_FILE_SIZE,
    enableValidation = true,
    enableOptimization = true,
    optimizationOptions = {},
    onUploadComplete,
    onUploadProgress,
    onValidationError
  } = options

  const [uploadQueue, setUploadQueue] = useState<UploadProgress[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [validationErrors, setValidationErrors] = useState<FileValidationError[]>([])

  // Get accepted file types based on configuration
  const getAcceptedTypes = useCallback(() => {
    switch (acceptedTypes) {
      case 'video':
        return ACCEPTED_VIDEO_TYPES
      case 'image':
        return ACCEPTED_IMAGE_TYPES
      case 'all':
      default:
        return { ...ACCEPTED_VIDEO_TYPES, ...ACCEPTED_IMAGE_TYPES }
    }
  }, [acceptedTypes])

  // Enhanced file validator using the validation library
  const customFileValidator = useCallback((file: File) => {
    const errors: { code: string; message: string }[] = []

    // Basic checks (keep for immediate feedback)
    if (file.size > maxFileSize) {
      errors.push({
        code: 'file-too-large',
        message: `File is larger than ${Math.round(maxFileSize / (1024 * 1024))}MB`
      })
    }

    if (file.size === 0) {
      errors.push({
        code: 'file-corrupted',
        message: 'File appears to be corrupted or empty'
      })
    }

    // Check file type
    const acceptedTypes = getAcceptedTypes()
    const isValidType = Object.keys(acceptedTypes).some(mimeType => {
      return file.type === mimeType || 
             acceptedTypes[mimeType as keyof typeof acceptedTypes].some(ext => 
               file.name.toLowerCase().endsWith(ext)
             )
    })

    if (!isValidType) {
      const allowedExtensions = Object.values(acceptedTypes).flat().join(', ')
      errors.push({
        code: 'file-invalid-type',
        message: `File type not supported. Allowed types: ${allowedExtensions}`
      })
    }

    return errors.length > 0 ? errors[0] : null
  }, [maxFileSize, getAcceptedTypes])

  // Process files with validation and optimization
  const processFiles = useCallback(async (files: File[]): Promise<UploadFile[]> => {
    console.log('🔄 processFiles called with:', files)
    const processedFiles: UploadFile[] = []

    for (const file of files) {
      console.log('📄 Processing individual file:', {
        name: file.name,
        type: file.type,
        size: file.size
      })
      
      const fileWithId = Object.assign(file, {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      }) as UploadFile

      // Update progress to validating
      const progressItem: UploadProgress = {
        fileId: fileWithId.id,
        fileName: file.name,
        progress: 0,
        status: 'validating'
      }
      
      setUploadQueue(prev => [...prev, progressItem])

      try {
        // Advanced validation
        if (enableValidation) {
          console.log('🔍 Running validation for:', file.name)
          const validationResult = await validateFile(file, {
            maxFileSize,
            allowedTypes: Object.keys(getAcceptedTypes()),
            allowedExtensions: Object.values(getAcceptedTypes()).flat()
          })

          console.log('📋 Validation result:', validationResult)
          fileWithId.validationResult = validationResult

          if (!validationResult.isValid) {
            console.log('❌ Validation failed for:', file.name, validationResult.errors)
            setUploadQueue(prev => prev.map(item => 
              item.fileId === fileWithId.id 
                ? { ...item, status: 'error', error: validationResult.errors[0]?.message }
                : item
            ))
            continue
          }
          console.log('✅ Validation passed for:', file.name)
        }

        // Update progress to optimizing
        setUploadQueue(prev => prev.map(item => 
          item.fileId === fileWithId.id 
            ? { ...item, status: 'optimizing', progress: 25 }
            : item
        ))

        // Optimization
        if (enableOptimization) {
          const optimizationResult = await optimizeFile(file, {
            quality: optimizationOptions.quality || 0.8,
            maxWidth: optimizationOptions.maxWidth || 1920,
            maxHeight: optimizationOptions.maxHeight || 1080
          })

          fileWithId.optimizationResult = optimizationResult
          
          if (optimizationResult.optimizedFile) {
            fileWithId.optimized = optimizationResult.optimizedFile
          }
          
          if (optimizationResult.thumbnail) {
            fileWithId.thumbnail = optimizationResult.thumbnail
          }
          
          if (optimizationResult.poster) {
            fileWithId.poster = optimizationResult.poster
          }
        }

        // Create preview for images
        if (file.type.startsWith('image/')) {
          fileWithId.preview = URL.createObjectURL(file)
        }

        // Update progress to ready
        setUploadQueue(prev => prev.map(item => 
          item.fileId === fileWithId.id 
            ? { ...item, status: 'pending', progress: 50 }
            : item
        ))

        console.log('✅ File processed successfully:', file.name)
        processedFiles.push(fileWithId)
      } catch (error) {
        console.log('❌ Error processing file:', file.name, error)
        setUploadQueue(prev => prev.map(item => 
          item.fileId === fileWithId.id 
            ? { 
                ...item, 
                status: 'error', 
                error: error instanceof Error ? error.message : 'Processing failed' 
              }
            : item
        ))
      }
    }

    console.log('🎯 processFiles returning:', processedFiles)
    return processedFiles
  }, [enableValidation, enableOptimization, optimizationOptions, maxFileSize, getAcceptedTypes])

  // Handle file drop
  const handleFileDrop = useCallback(async (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
    console.log('🎯 useFileUpload - handleFileDrop called')
    console.log('✅ Accepted files:', acceptedFiles)
    console.log('❌ Rejected files:', rejectedFiles)
    
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      const errors: FileValidationError[] = rejectedFiles.map(rejection => ({
        code: rejection.errors[0]?.code || 'unknown-error',
        message: rejection.errors[0]?.message || 'Unknown validation error',
        file: rejection.file
      }))
      
      setValidationErrors(errors)
      onValidationError?.(errors)
    }

    // Process accepted files
    if (acceptedFiles.length > 0) {
      console.log('🔄 Processing accepted files...')
      const processedFiles = await processFiles(acceptedFiles)
      console.log('✅ Processed files:', processedFiles)
      console.log('📞 Calling onUploadComplete with:', processedFiles)
      onUploadComplete?.(processedFiles)
    }
  }, [processFiles, onUploadComplete, onValidationError])

  // Configure dropzone
  const dropzoneOptions: DropzoneOptions = {
    accept: getAcceptedTypes(),
    maxFiles,
    maxSize: maxFileSize,
    onDrop: handleFileDrop,
    validator: customFileValidator,
    disabled: isUploading
  }

  const dropzone = useDropzone(dropzoneOptions)

  // Utility functions
  const clearValidationErrors = useCallback(() => {
    setValidationErrors([])
  }, [])

  const removeFromQueue = useCallback((fileId: string) => {
    setUploadQueue(prev => prev.filter(item => item.fileId !== fileId))
  }, [])

  const updateProgress = useCallback((fileId: string, progress: Partial<UploadProgress>) => {
    setUploadQueue(prev => 
      prev.map(item => 
        item.fileId === fileId ? { ...item, ...progress } : item
      )
    )
  }, [])

  const retryUpload = useCallback((fileId: string) => {
    updateProgress(fileId, { status: 'pending', error: undefined, progress: 0 })
  }, [updateProgress])

  return {
    // Dropzone props and state
    ...dropzone,
    
    // Upload state
    uploadQueue,
    isUploading,
    validationErrors,
    
    // Actions
    setIsUploading,
    clearValidationErrors,
    removeFromQueue,
    updateProgress,
    retryUpload,
    
    // Utilities
    acceptedTypes: getAcceptedTypes()
  }
}