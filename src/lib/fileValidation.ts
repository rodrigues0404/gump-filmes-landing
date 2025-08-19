export interface FileValidationResult {
  isValid: boolean
  errors: FileValidationError[]
  warnings: FileValidationWarning[]
}

export interface FileValidationError {
  code: string
  message: string
  severity: 'error' | 'warning'
}

export interface FileValidationWarning {
  code: string
  message: string
  suggestion?: string
}

export interface FileValidationOptions {
  maxFileSize?: number
  allowedTypes?: string[]
  allowedExtensions?: string[]
  minResolution?: { width: number; height: number }
  maxResolution?: { width: number; height: number }
  checkCorruption?: boolean
}

const DEFAULT_MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB
const DEFAULT_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska']
const DEFAULT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const DEFAULT_VIDEO_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv']
const DEFAULT_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']

export class FileValidator {
  private options: Required<FileValidationOptions>

  constructor(options: FileValidationOptions = {}) {
    this.options = {
      maxFileSize: options.maxFileSize || DEFAULT_MAX_FILE_SIZE,
      allowedTypes: options.allowedTypes || [...DEFAULT_VIDEO_TYPES, ...DEFAULT_IMAGE_TYPES],
      allowedExtensions: options.allowedExtensions || [...DEFAULT_VIDEO_EXTENSIONS, ...DEFAULT_IMAGE_EXTENSIONS],
      minResolution: options.minResolution || { width: 100, height: 100 },
      maxResolution: options.maxResolution || { width: 7680, height: 4320 }, // 8K
      checkCorruption: options.checkCorruption ?? true
    }
  }

  async validateFile(file: File): Promise<FileValidationResult> {
    const errors: FileValidationError[] = []
    const warnings: FileValidationWarning[] = []

    // Basic file checks
    this.validateFileSize(file, errors)
    this.validateFileType(file, errors)
    this.validateFileExtension(file, errors)
    
    // Advanced checks
    if (this.options.checkCorruption) {
      await this.validateFileIntegrity(file, errors)
    }

    // Media-specific checks
    if (file.type.startsWith('image/')) {
      await this.validateImage(file, errors, warnings)
    } else if (file.type.startsWith('video/')) {
      await this.validateVideo(file, errors, warnings)
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }

  private validateFileSize(file: File, errors: FileValidationError[]): void {
    if (file.size === 0) {
      errors.push({
        code: 'FILE_EMPTY',
        message: 'File appears to be empty or corrupted',
        severity: 'error'
      })
    } else if (file.size > this.options.maxFileSize) {
      const maxSizeMB = Math.round(this.options.maxFileSize / (1024 * 1024))
      const fileSizeMB = Math.round(file.size / (1024 * 1024))
      errors.push({
        code: 'FILE_TOO_LARGE',
        message: `File size (${fileSizeMB}MB) exceeds maximum allowed size (${maxSizeMB}MB)`,
        severity: 'error'
      })
    }
  }

  private validateFileType(file: File, errors: FileValidationError[]): void {
    if (!this.options.allowedTypes.includes(file.type)) {
      errors.push({
        code: 'INVALID_FILE_TYPE',
        message: `File type '${file.type}' is not supported. Allowed types: ${this.options.allowedTypes.join(', ')}`,
        severity: 'error'
      })
    }
  }

  private validateFileExtension(file: File, errors: FileValidationError[]): void {
    const extension = this.getFileExtension(file.name)
    if (!this.options.allowedExtensions.includes(extension)) {
      errors.push({
        code: 'INVALID_FILE_EXTENSION',
        message: `File extension '${extension}' is not supported. Allowed extensions: ${this.options.allowedExtensions.join(', ')}`,
        severity: 'error'
      })
    }
  }

  private async validateFileIntegrity(file: File, errors: FileValidationError[]): Promise<void> {
    try {
      // Read first few bytes to check file signature
      const buffer = await this.readFileBytes(file, 0, 12)
      const signature = Array.from(new Uint8Array(buffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('')

      if (!this.isValidFileSignature(signature, file.type)) {
        errors.push({
          code: 'CORRUPTED_FILE',
          message: 'File appears to be corrupted or has invalid format',
          severity: 'error'
        })
      }
    } catch (error) {
      errors.push({
        code: 'FILE_READ_ERROR',
        message: 'Unable to read file for validation',
        severity: 'error'
      })
    }
  }

  private async validateImage(
    file: File, 
    errors: FileValidationError[], 
    warnings: FileValidationWarning[]
  ): Promise<void> {
    try {
      const dimensions = await this.getImageDimensions(file)
      
      if (dimensions.width < this.options.minResolution.width || 
          dimensions.height < this.options.minResolution.height) {
        warnings.push({
          code: 'LOW_RESOLUTION',
          message: `Image resolution (${dimensions.width}x${dimensions.height}) is below recommended minimum (${this.options.minResolution.width}x${this.options.minResolution.height})`,
          suggestion: 'Consider using a higher resolution image for better quality'
        })
      }

      if (dimensions.width > this.options.maxResolution.width || 
          dimensions.height > this.options.maxResolution.height) {
        warnings.push({
          code: 'HIGH_RESOLUTION',
          message: `Image resolution (${dimensions.width}x${dimensions.height}) is very high`,
          suggestion: 'Image will be automatically resized to optimize performance'
        })
      }

      // Check aspect ratio for common issues
      const aspectRatio = dimensions.width / dimensions.height
      if (aspectRatio < 0.1 || aspectRatio > 10) {
        warnings.push({
          code: 'UNUSUAL_ASPECT_RATIO',
          message: 'Image has an unusual aspect ratio',
          suggestion: 'Verify this is the intended image format'
        })
      }
    } catch (error) {
      errors.push({
        code: 'IMAGE_VALIDATION_ERROR',
        message: 'Unable to validate image properties',
        severity: 'error'
      })
    }
  }

  private async validateVideo(
    file: File, 
    errors: FileValidationError[], 
    warnings: FileValidationWarning[]
  ): Promise<void> {
    try {
      const metadata = await this.getVideoMetadata(file)
      
      if (metadata.duration && metadata.duration > 3600) { // 1 hour
        warnings.push({
          code: 'LONG_VIDEO',
          message: `Video duration (${Math.round(metadata.duration / 60)} minutes) is quite long`,
          suggestion: 'Consider splitting into shorter segments for better user experience'
        })
      }

      if (metadata.bitrate && metadata.bitrate > 50000000) { // 50 Mbps
        warnings.push({
          code: 'HIGH_BITRATE',
          message: 'Video has very high bitrate',
          suggestion: 'Video will be automatically compressed to optimize file size'
        })
      }

      if (metadata.width && metadata.height) {
        if (metadata.width < this.options.minResolution.width || 
            metadata.height < this.options.minResolution.height) {
          warnings.push({
            code: 'LOW_RESOLUTION_VIDEO',
            message: `Video resolution (${metadata.width}x${metadata.height}) is below recommended minimum`,
            suggestion: 'Consider using higher resolution video for better quality'
          })
        }
      }
    } catch (error) {
      // Video metadata extraction can fail for various reasons, don't treat as error
      warnings.push({
        code: 'VIDEO_METADATA_WARNING',
        message: 'Unable to extract video metadata',
        suggestion: 'Video will be processed with default settings'
      })
    }
  }

  private getFileExtension(filename: string): string {
    return filename.toLowerCase().substring(filename.lastIndexOf('.'))
  }

  private async readFileBytes(file: File, start: number, length: number): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as ArrayBuffer)
      reader.onerror = () => reject(reader.error)
      reader.readAsArrayBuffer(file.slice(start, start + length))
    })
  }

  private isValidFileSignature(signature: string, mimeType: string): boolean {
    const signatures: Record<string, string[]> = {
      'image/jpeg': ['ffd8ff'],
      'image/png': ['89504e47'],
      'image/webp': ['52494646'],
      'video/mp4': ['00000018', '00000020'],
      'video/quicktime': ['00000014', '00000020'],
      'video/x-msvideo': ['52494646'],
      'video/x-matroska': ['1a45dfa3']
    }

    const validSignatures = signatures[mimeType]
    if (!validSignatures) return true // Unknown type, skip signature check

    return validSignatures.some(validSig => 
      signature.toLowerCase().startsWith(validSig.toLowerCase())
    )
  }

  private async getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight })
        URL.revokeObjectURL(img.src)
      }
      img.onerror = () => {
        URL.revokeObjectURL(img.src)
        reject(new Error('Failed to load image'))
      }
      img.src = URL.createObjectURL(file)
    })
  }

  private async getVideoMetadata(file: File): Promise<{
    duration?: number
    width?: number
    height?: number
    bitrate?: number
  }> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      video.preload = 'metadata'
      
      video.onloadedmetadata = () => {
        resolve({
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
          // Bitrate estimation (rough)
          bitrate: file.size * 8 / video.duration
        })
        URL.revokeObjectURL(video.src)
      }
      
      video.onerror = () => {
        URL.revokeObjectURL(video.src)
        reject(new Error('Failed to load video metadata'))
      }
      
      video.src = URL.createObjectURL(file)
    })
  }
}

// Convenience functions
export const createVideoValidator = (options?: FileValidationOptions) => {
  return new FileValidator({
    ...options,
    allowedTypes: DEFAULT_VIDEO_TYPES,
    allowedExtensions: DEFAULT_VIDEO_EXTENSIONS
  })
}

export const createImageValidator = (options?: FileValidationOptions) => {
  return new FileValidator({
    ...options,
    allowedTypes: DEFAULT_IMAGE_TYPES,
    allowedExtensions: DEFAULT_IMAGE_EXTENSIONS
  })
}

export const validateFile = async (file: File, options?: FileValidationOptions): Promise<FileValidationResult> => {
  const validator = new FileValidator(options)
  return validator.validateFile(file)
}