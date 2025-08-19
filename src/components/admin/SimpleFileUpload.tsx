import React, { useState } from 'react'
import { FileDropzone } from './FileDropzone'
import { useFileUpload, UploadFile, FileValidationError } from '@/hooks/useFileUpload'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'

interface SimpleFileUploadProps {
  acceptedTypes?: 'video' | 'image' | 'all'
  maxFiles?: number
  maxFileSize?: number
  onUploadComplete?: (files: File[]) => Promise<void>
  onUploadSuccess?: () => void
}

export const SimpleFileUpload: React.FC<SimpleFileUploadProps> = ({
  acceptedTypes = 'all',
  maxFiles = 5,
  maxFileSize = 100 * 1024 * 1024, // 100MB
  onUploadComplete,
  onUploadSuccess
}) => {
  const [uploading, setUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleUploadComplete = async (files: UploadFile[]) => {
    try {
      console.log('📁 Files received in SimpleFileUpload:', files)
      
      setError(null)
      setUploading(true)

      // Converter UploadFile para File simples
      const regularFiles = files.map(uploadFile => {
        // Criar um File regular a partir do UploadFile
        const file = new File([uploadFile], uploadFile.name, {
          type: uploadFile.type,
          lastModified: uploadFile.lastModified
        })
        
        // Preservar metadata se existir
        if (uploadFile.validationResult || uploadFile.optimizationResult) {
          ;(file as any).metadata = {
            ...uploadFile.validationResult,
            ...uploadFile.optimizationResult
          }
        }
        
        return file
      })
      
      // Chamar o handler de upload
      if (onUploadComplete) {
        await onUploadComplete(regularFiles)
      }
      
      setUploadedFiles(prev => [...prev, ...regularFiles])
      
      toast({
        title: 'Sucesso!',
        description: `${regularFiles.length} arquivo(s) enviado(s) com sucesso`,
      })
      
      onUploadSuccess?.()
      
    } catch (error) {
      console.error('❌ Error in handleUploadComplete:', error)
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
      setError(errorMessage)
      
      toast({
        title: 'Erro no upload',
        description: errorMessage,
        variant: 'destructive'
      })
    } finally {
      setUploading(false)
    }
  }

  const handleValidationError = (errors: FileValidationError[]) => {
    console.error('❌ Validation errors:', errors)
    const errorMessage = errors.map(e => e.message).join(', ')
    setError(errorMessage)
    
    toast({
      title: 'Erro de validação',
      description: errorMessage,
      variant: 'destructive'
    })
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="text-red-600 font-medium">Erro:</div>
            <div className="text-red-700">{error}</div>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-600 hover:text-red-800"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* File Dropzone */}
      <FileDropzone
        acceptedTypes={acceptedTypes}
        maxFiles={maxFiles}
        maxFileSize={maxFileSize}
        onUploadComplete={handleUploadComplete}
        onValidationError={handleValidationError}
        disabled={uploading}
      />

      {/* Upload Status */}
      {uploading && (
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Enviando arquivos...</p>
          </div>
        </div>
      )}

      {/* Uploaded Files Preview */}
      {uploadedFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Arquivos Enviados ({uploadedFiles.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {uploadedFiles.map((file, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="aspect-video bg-muted rounded-md mb-3 flex items-center justify-center">
                    <div className="text-muted-foreground text-sm text-center">
                      {file.type.startsWith('video/') ? '🎥 Vídeo' : '🖼️ Imagem'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium text-sm truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default SimpleFileUpload