import React, { useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Image as ImageIcon, 
  Upload, 
  CheckCircle, 
  AlertCircle, 
  Clock,
  Trash2,
  Download,
  Eye,
  Settings,
  Database
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { FileDropzone } from './FileDropzone'
import { ImageGallery } from './ImageGallery'
import { useImageUploadWithStorage, ImageUploadWithStorageOptions } from '@/hooks/useImageUploadWithStorage'
import { StoredImageResult } from '@/services/imageStorageService'

interface ImageUploadWithStorageProps extends ImageUploadWithStorageOptions {
  className?: string
  showGallery?: boolean
  showProgress?: boolean
  showStats?: boolean
}

export const ImageUploadWithStorage: React.FC<ImageUploadWithStorageProps> = ({
  className,
  showGallery = true,
  showProgress = true,
  showStats = true,
  ...options
}) => {
  const [selectedImages, setSelectedImages] = useState<StoredImageResult[]>([])
  const [error, setError] = useState<string | null>(null)

  const {
    // Base upload functionality
    getRootProps,
    getInputProps,
    isDragActive,
    isDragAccept,
    isDragReject,
    validationErrors,
    clearValidationErrors,
    
    // Processing state
    processedImages,
    isProcessing,
    
    // Storage state
    isUploading,
    uploadProgress,
    storedImages,
    errors,
    
    // Actions
    deleteStoredImage,
    loadProjectImages,
    updateImageOrder,
    getStorageStats,
    clearUploadState,
    
    // Stats
    getOverallProgress,
    getUploadStats
  } = useImageUploadWithStorage({
    ...options,
    onError: (error) => {
      setError(error)
      options.onError?.(error)
    }
  })

  const handleImageSelect = useCallback((image: StoredImageResult) => {
    setSelectedImages(prev => {
      const exists = prev.find(img => img.asset.id === image.asset.id)
      if (exists) {
        return prev.filter(img => img.asset.id !== image.asset.id)
      } else {
        return [...prev, image]
      }
    })
  }, [])

  const handleImageDelete = useCallback(async (assetId: string) => {
    const success = await deleteStoredImage(assetId)
    if (success) {
      setSelectedImages(prev => prev.filter(img => img.asset.id !== assetId))
    }
  }, [deleteStoredImage])

  const handleBulkAction = useCallback(async (action: 'delete' | 'download', assetIds: string[]) => {
    if (action === 'delete') {
      for (const assetId of assetIds) {
        await handleImageDelete(assetId)
      }
    } else if (action === 'download') {
      // Implement bulk download
      for (const assetId of assetIds) {
        const image = storedImages.find(img => img.asset.id === assetId)
        if (image) {
          const link = document.createElement('a')
          link.href = image.urls.original
          link.download = image.asset.file_name
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        }
      }
    }
  }, [handleImageDelete, storedImages])

  const clearError = useCallback(() => {
    setError(null)
    clearValidationErrors()
  }, [clearValidationErrors])

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getProgressIcon = (stage: string) => {
    switch (stage) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-blue-500" />
    }
  }

  const uploadStats = getUploadStats()
  const overallProgress = getOverallProgress()

  // Convert StoredImageResult to ProcessedImage for gallery compatibility
  const galleryImages = storedImages.map(stored => ({
    id: stored.asset.id,
    name: stored.asset.file_name,
    type: stored.asset.mime_type,
    size: stored.asset.file_size,
    lastModified: new Date(stored.asset.created_at).getTime(),
    preview: stored.urls.thumbnail || stored.urls.original,
    metadata: {
      width: stored.asset.metadata?.width || 0,
      height: stored.asset.metadata?.height || 0,
      aspectRatio: stored.asset.metadata?.width && stored.asset.metadata?.height 
        ? stored.asset.metadata.width / stored.asset.metadata.height 
        : 1,
      hasExif: false,
      compressionRatio: stored.metadata.compressionRatio
    },
    thumbnail: stored.urls.thumbnail ? new File([], 'thumbnail') : undefined,
    optimized: stored.urls.optimized ? new File([], 'optimized') : undefined
  }))

  return (
    <div className={cn('space-y-6', className)}>
      {/* Error Display */}
      {(error || validationErrors.length > 0) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              {error && <div>{error}</div>}
              {validationErrors.map((err, index) => (
                <div key={index}><strong>{err.file.name}:</strong> {err.message}</div>
              ))}
            </div>
            <Button variant="ghost" size="sm" onClick={clearError}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Upload Dropzone */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Upload de Imagens com Armazenamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FileDropzone
            acceptedTypes="image"
            maxFiles={options.maxFiles}
            maxFileSize={options.maxFileSize}
            className="border-dashed border-2 border-muted-foreground/25"
          />
        </CardContent>
      </Card>

      {/* Upload Progress */}
      {showProgress && (isProcessing || isUploading || Object.keys(uploadProgress).length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Progresso do Upload
              </span>
              <Badge variant="outline">
                {uploadStats.completed}/{uploadStats.total}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Overall Progress */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progresso Geral</span>
                <span>{overallProgress}%</span>
              </div>
              <Progress value={overallProgress} className="h-2" />
            </div>

            <Separator />

            {/* Individual Progress */}
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {Object.entries(uploadProgress).map(([imageId, progress]) => {
                const image = processedImages.find(img => img.id === imageId)
                const imageName = image?.name || `Image ${imageId.slice(0, 8)}`
                
                return (
                  <div key={imageId} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getProgressIcon(progress.stage)}
                        <span className="text-sm font-medium truncate max-w-48">
                          {imageName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {progress.stage.replace('-', ' ')}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {progress.progress}%
                        </span>
                      </div>
                    </div>
                    
                    {progress.stage !== 'completed' && progress.stage !== 'error' && (
                      <Progress value={progress.progress} className="h-1" />
                    )}
                    
                    {progress.message && (
                      <p className="text-xs text-muted-foreground">{progress.message}</p>
                    )}
                    
                    {progress.error && (
                      <p className="text-xs text-red-500">{progress.error}</p>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Storage Stats */}
      {showStats && storedImages.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{storedImages.length}</div>
              <div className="text-sm text-muted-foreground">Imagens Armazenadas</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">
                {storedImages.reduce((sum, img) => sum + img.metadata.thumbnailsGenerated, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Thumbnails Gerados</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {storedImages.filter(img => img.urls.optimized).length}
              </div>
              <div className="text-sm text-muted-foreground">Imagens Otimizadas</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">
                {formatFileSize(storedImages.reduce((sum, img) => sum + img.metadata.originalSize, 0))}
              </div>
              <div className="text-sm text-muted-foreground">Tamanho Total</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Image Gallery */}
      {showGallery && galleryImages.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Imagens Armazenadas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ImageGallery
              images={galleryImages}
              onImageSelect={(image) => {
                const storedImage = storedImages.find(stored => stored.asset.id === image.id)
                if (storedImage) {
                  handleImageSelect(storedImage)
                }
              }}
              onImageDelete={handleImageDelete}
              onBulkAction={handleBulkAction}
              showSearch={true}
              showFilters={true}
              showBulkActions={true}
              viewMode="grid"
              gridColumns={4}
            />
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      {storedImages.length > 0 && (
        <div className="flex justify-between items-center">
          <div className="text-sm text-muted-foreground">
            {selectedImages.length > 0 && (
              <span>{selectedImages.length} imagem(ns) selecionada(s)</span>
            )}
          </div>
          
          <div className="flex gap-2">
            {options.projectId && (
              <Button
                variant="outline"
                onClick={() => loadProjectImages(options.projectId!)}
              >
                <Database className="w-4 h-4 mr-2" />
                Recarregar
              </Button>
            )}
            
            <Button
              variant="outline"
              onClick={clearUploadState}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Limpar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ImageUploadWithStorage