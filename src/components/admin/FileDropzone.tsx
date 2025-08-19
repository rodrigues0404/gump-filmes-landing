import React from 'react'
import { Upload, FileVideo, Image, AlertCircle, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFileUpload, UseFileUploadOptions, FileValidationError } from '@/hooks/useFileUpload'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface FileDropzoneProps extends UseFileUploadOptions {
  className?: string
  children?: React.ReactNode
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  className,
  children,
  ...uploadOptions
}) => {
  console.log('🎯 FileDropzone received options:', uploadOptions)
  
  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragAccept,
    isDragReject,
    validationErrors,
    clearValidationErrors,
    acceptedTypes
  } = useFileUpload(uploadOptions)

  const getDropzoneIcon = () => {
    if (uploadOptions.acceptedTypes === 'video') {
      return <FileVideo className="w-12 h-12 text-muted-foreground" />
    }
    if (uploadOptions.acceptedTypes === 'image') {
      return <Image className="w-12 h-12 text-muted-foreground" />
    }
    return <Upload className="w-12 h-12 text-muted-foreground" />
  }

  const getAcceptedTypesText = () => {
    const extensions = Object.values(acceptedTypes).flat()
    return extensions.join(', ').toUpperCase()
  }

  const getDropzoneText = () => {
    if (isDragActive) {
      if (isDragAccept) {
        return 'Drop files here...'
      }
      if (isDragReject) {
        return 'Some files are not supported'
      }
    }
    
    const typeText = uploadOptions.acceptedTypes === 'video' ? 'videos' : 
                    uploadOptions.acceptedTypes === 'image' ? 'images' : 'files'
    
    return `Drag & drop ${typeText} here, or click to select`
  }

  const getDropzoneSubtext = () => {
    const maxSize = uploadOptions.maxFileSize || 100 * 1024 * 1024
    const maxSizeMB = Math.round(maxSize / (1024 * 1024))
    const maxFiles = uploadOptions.maxFiles || 5
    
    return `Supports: ${getAcceptedTypesText()} • Max ${maxFiles} files • Up to ${maxSizeMB}MB each`
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="space-y-2">
          {validationErrors.map((error, index) => (
            <Alert key={index} variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>
                  <strong>{error.file.name}:</strong> {error.message}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearValidationErrors}
                  className="h-auto p-1"
                >
                  <X className="h-3 w-3" />
                </Button>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={cn(
          'relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200',
          'hover:border-primary/50 hover:bg-muted/50',
          {
            'border-primary bg-primary/5': isDragAccept,
            'border-destructive bg-destructive/5': isDragReject,
            'border-muted-foreground/25': !isDragActive,
          }
        )}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center space-y-4">
          {getDropzoneIcon()}
          
          <div className="space-y-2">
            <p className={cn(
              'text-lg font-medium',
              {
                'text-primary': isDragAccept,
                'text-destructive': isDragReject,
                'text-foreground': !isDragActive,
              }
            )}>
              {getDropzoneText()}
            </p>
            
            <p className="text-sm text-muted-foreground">
              {getDropzoneSubtext()}
            </p>
          </div>
        </div>

        {children}
      </div>
    </div>
  )
}

export default FileDropzone