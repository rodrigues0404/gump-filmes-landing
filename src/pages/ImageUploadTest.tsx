import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { ImageGallery } from '@/components/admin/ImageGallery'
import { ImageUploadWithStorage } from '@/components/admin/ImageUploadWithStorage'
import { useImageUpload, ProcessedImage } from '@/hooks/useImageUpload'
import { StoredImageResult } from '@/services/imageStorageService'
import { 
  Image as ImageIcon, 
  Upload, 
  Images, 
  Settings,
  CheckCircle,
  AlertCircle,
  Clock,
  Trash2
} from 'lucide-react'

export const ImageUploadTest: React.FC = () => {
  const [uploadedImages, setUploadedImages] = useState<ProcessedImage[]>([])
  const [selectedImages, setSelectedImages] = useState<ProcessedImage[]>([])
  const [storedImages, setStoredImages] = useState<StoredImageResult[]>([])

  const {
    processedImages,
    uploadProgress,
    isProcessing,
    getUploadStats,
    clearProcessedImages,
    removeProcessedImage
  } = useImageUpload({
    maxFiles: 20,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    generateThumbnails: true,
    optimizeImages: true,
    thumbnailSize: { width: 300, height: 300 },
    onUploadComplete: (images) => {
      console.log('✅ Images processed:', images)
      setUploadedImages(prev => [...prev, ...images])
    },
    onError: (error) => {
      console.error('❌ Upload error:', error)
    }
  })

  const handleImageSelect = (image: ProcessedImage) => {
    console.log('🖼️ Image selected:', image.name)
    setSelectedImages(prev => {
      const exists = prev.find(img => img.id === image.id)
      if (exists) {
        return prev.filter(img => img.id !== image.id)
      } else {
        return [...prev, image]
      }
    })
  }

  const handleImageDelete = (imageId: string) => {
    setUploadedImages(prev => prev.filter(img => img.id !== imageId))
    setSelectedImages(prev => prev.filter(img => img.id !== imageId))
    removeProcessedImage(imageId)
  }

  const handleImageEdit = (image: ProcessedImage) => {
    console.log('✏️ Edit image:', image.name)
    // Implement edit functionality
  }

  const handleBulkAction = (action: 'delete' | 'download', imageIds: string[]) => {
    console.log(`🔄 Bulk ${action}:`, imageIds)
    
    if (action === 'delete') {
      imageIds.forEach(id => handleImageDelete(id))
    } else if (action === 'download') {
      // Implement bulk download
      imageIds.forEach(id => {
        const image = uploadedImages.find(img => img.id === id)
        if (image) {
          const link = document.createElement('a')
          link.href = image.preview || URL.createObjectURL(image)
          link.download = image.name
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        }
      })
    }
  }

  const clearAllImages = () => {
    setUploadedImages([])
    setSelectedImages([])
    clearProcessedImages()
  }

  const stats = getUploadStats()

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getTotalSize = () => {
    return uploadedImages.reduce((total, img) => total + img.size, 0)
  }

  const getProcessingStatusIcon = (stage: string) => {
    switch (stage) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-blue-500" />
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ImageIcon className="w-8 h-8" />
            Teste de Upload de Imagens
          </h1>
          <p className="text-muted-foreground mt-2">
            Sistema completo de upload, otimização e galeria de imagens
          </p>
        </div>

        {uploadedImages.length > 0 && (
          <Button variant="outline" onClick={clearAllImages}>
            <Trash2 className="w-4 h-4 mr-2" />
            Limpar Tudo
          </Button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total de Imagens</p>
                <p className="text-2xl font-bold">{uploadedImages.length}</p>
              </div>
              <ImageIcon className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Tamanho Total</p>
                <p className="text-2xl font-bold">{formatFileSize(getTotalSize())}</p>
              </div>
              <Upload className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Processando</p>
                <p className="text-2xl font-bold">{stats.processing}</p>
              </div>
              <Clock className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Selecionadas</p>
                <p className="text-2xl font-bold">{selectedImages.length}</p>
              </div>
              <Images className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="upload" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="storage" className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Storage
          </TabsTrigger>
          <TabsTrigger value="gallery" className="flex items-center gap-2">
            <Images className="w-4 h-4" />
            Galeria
          </TabsTrigger>
          <TabsTrigger value="progress" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Progresso
          </TabsTrigger>
        </TabsList>

        {/* Upload Tab */}
        <TabsContent value="upload" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload de Imagens</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUpload
                maxFiles={20}
                maxFileSize={10 * 1024 * 1024}
                onUploadComplete={(files) => {
                  console.log('📸 Upload completed:', files)
                }}
                onImageSelect={handleImageSelect}
              />
            </CardContent>
          </Card>

          {/* Recent Uploads */}
          {processedImages.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Uploads Recentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {processedImages.slice(-12).map((image) => (
                    <div key={image.id} className="relative aspect-square bg-muted rounded-lg overflow-hidden">
                      <img
                        src={image.thumbnail ? URL.createObjectURL(image.thumbnail) : (image.preview || URL.createObjectURL(image))}
                        alt={image.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-1 left-1">
                        <Badge variant="secondary" className="text-xs">
                          {image.metadata.width}×{image.metadata.height}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Storage Tab */}
        <TabsContent value="storage" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload com Armazenamento Integrado</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUploadWithStorage
                projectId="test-project"
                maxFiles={20}
                maxFileSize={10 * 1024 * 1024}
                generateThumbnails={true}
                optimizeImages={true}
                thumbnailSizes={[
                  { width: 150, height: 150 },
                  { width: 300, height: 300 },
                  { width: 600, height: 600 }
                ]}
                compressionQuality={0.85}
                onUploadComplete={(results) => {
                  console.log('🗄️ Images stored:', results)
                  setStoredImages(prev => [...prev, ...results])
                }}
                onError={(error) => {
                  console.error('❌ Storage error:', error)
                }}
                showGallery={true}
                showProgress={true}
                showStats={true}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gallery Tab */}
        <TabsContent value="gallery" className="space-y-6">
          <ImageGallery
            images={uploadedImages}
            onImageSelect={handleImageSelect}
            onImageDelete={handleImageDelete}
            onImageEdit={handleImageEdit}
            onBulkAction={handleBulkAction}
            showSearch={true}
            showFilters={true}
            showBulkActions={true}
            viewMode="grid"
            gridColumns={4}
          />
        </TabsContent>

        {/* Progress Tab */}
        <TabsContent value="progress" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status do Processamento</CardTitle>
            </CardHeader>
            <CardContent>
              {uploadProgress.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum upload em andamento
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Overall Progress */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progresso Geral</span>
                      <span>{Math.round(stats.overallProgress)}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${stats.overallProgress}%` }}
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Individual Progress */}
                  <div className="space-y-3">
                    {uploadProgress.map((progress) => (
                      <div key={progress.fileId} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {getProcessingStatusIcon(progress.stage)}
                            <span className="text-sm font-medium truncate">
                              {progress.fileName}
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
                          <div className="w-full bg-muted rounded-full h-1">
                            <div 
                              className="bg-primary h-1 rounded-full transition-all duration-300"
                              style={{ width: `${progress.progress}%` }}
                            />
                          </div>
                        )}
                        
                        {progress.error && (
                          <p className="text-sm text-red-500">{progress.error}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Processing Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
                <div className="text-sm text-muted-foreground">Concluídos</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.processing}</div>
                <div className="text-sm text-muted-foreground">Processando</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
                <div className="text-sm text-muted-foreground">Falharam</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">{stats.total}</div>
                <div className="text-sm text-muted-foreground">Total</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default ImageUploadTest