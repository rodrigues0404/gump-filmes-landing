import React, { useState, useCallback } from 'react'
import { FileDropzone } from './FileDropzone'
import { useFileUpload, UploadFile } from '@/hooks/useFileUpload'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Image as ImageIcon, 
  X, 
  ZoomIn, 
  Download, 
  Info,
  Calendar,
  HardDrive,
  Monitor,
  Camera
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface ImageMetadata {
  width: number
  height: number
  size: number
  type: string
  lastModified: number
  exif?: {
    camera?: string
    lens?: string
    iso?: number
    aperture?: string
    shutterSpeed?: string
    focalLength?: string
    dateTime?: string
  }
}

interface ImageUploadProps {
  projectId?: string
  maxFiles?: number
  maxFileSize?: number
  onUploadComplete?: (files: UploadFile[]) => void
  onImageSelect?: (image: UploadFile) => void
  className?: string
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  projectId,
  maxFiles = 20,
  maxFileSize = 10 * 1024 * 1024, // 10MB for images
  onUploadComplete,
  onImageSelect,
  className
}) => {
  const [uploadedImages, setUploadedImages] = useState<UploadFile[]>([])
  const [selectedImage, setSelectedImage] = useState<UploadFile | null>(null)
  const [imageMetadata, setImageMetadata] = useState<Map<string, ImageMetadata>>(new Map())
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)

  const handleUploadComplete = useCallback(async (files: UploadFile[]) => {
    console.log('📸 Images uploaded:', files)
    
    // Extract metadata for each image
    const metadataPromises = files.map(async (file) => {
      const metadata = await extractImageMetadata(file)
      return { fileId: file.id, metadata }
    })
    
    const metadataResults = await Promise.all(metadataPromises)
    
    // Update metadata map
    setImageMetadata(prev => {
      const newMap = new Map(prev)
      metadataResults.forEach(({ fileId, metadata }) => {
        newMap.set(fileId, metadata)
      })
      return newMap
    })
    
    setUploadedImages(prev => [...prev, ...files])
    onUploadComplete?.(files)
  }, [onUploadComplete])

  const handleImageClick = useCallback((image: UploadFile) => {
    setSelectedImage(image)
    setIsLightboxOpen(true)
    onImageSelect?.(image)
  }, [onImageSelect])

  const handleRemoveImage = useCallback((imageId: string) => {
    setUploadedImages(prev => prev.filter(img => img.id !== imageId))
    setImageMetadata(prev => {
      const newMap = new Map(prev)
      newMap.delete(imageId)
      return newMap
    })
  }, [])

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Image Upload Dropzone */}
      <FileDropzone
        acceptedTypes="image"
        maxFiles={maxFiles}
        maxFileSize={maxFileSize}
        onUploadComplete={handleUploadComplete}
        className="border-dashed border-2 border-muted-foreground/25"
      />

      {/* Image Grid */}
      {uploadedImages.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5" />
              Imagens Enviadas ({uploadedImages.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {uploadedImages.map((image) => {
                const metadata = imageMetadata.get(image.id)
                return (
                  <ImageThumbnail
                    key={image.id}
                    image={image}
                    metadata={metadata}
                    onClick={() => handleImageClick(image)}
                    onRemove={() => handleRemoveImage(image.id)}
                  />
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lightbox Modal */}
      <Dialog open={isLightboxOpen} onOpenChange={setIsLightboxOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] p-0">
          {selectedImage && (
            <ImageLightbox
              image={selectedImage}
              metadata={imageMetadata.get(selectedImage.id)}
              onClose={() => setIsLightboxOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface ImageThumbnailProps {
  image: UploadFile
  metadata?: ImageMetadata
  onClick: () => void
  onRemove: () => void
}

const ImageThumbnail: React.FC<ImageThumbnailProps> = ({
  image,
  metadata,
  onClick,
  onRemove
}) => {
  return (
    <div className="group relative aspect-square bg-muted rounded-lg overflow-hidden cursor-pointer">
      {/* Image */}
      <img
        src={image.preview || URL.createObjectURL(image)}
        alt={image.name}
        className="w-full h-full object-cover transition-transform group-hover:scale-105"
        onClick={onClick}
        onLoad={() => {
          if (image.preview) {
            URL.revokeObjectURL(image.preview)
          }
        }}
      />
      
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
      
      {/* Actions */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          size="sm"
          variant="destructive"
          className="h-6 w-6 p-0"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
        >
          <X className="w-3 h-3" />
        </Button>
      </div>
      
      {/* Info Badge */}
      <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Badge variant="secondary" className="text-xs">
          {metadata ? `${metadata.width}×${metadata.height}` : 'Loading...'}
        </Badge>
      </div>
      
      {/* Zoom Icon */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="bg-black/50 rounded-full p-2">
          <ZoomIn className="w-4 h-4 text-white" />
        </div>
      </div>
    </div>
  )
}

interface ImageLightboxProps {
  image: UploadFile
  metadata?: ImageMetadata
  onClose: () => void
}

const ImageLightbox: React.FC<ImageLightboxProps> = ({
  image,
  metadata,
  onClose
}) => {
  const downloadImage = () => {
    const link = document.createElement('a')
    link.href = image.preview || URL.createObjectURL(image)
    link.download = image.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="flex h-full">
      {/* Image Display */}
      <div className="flex-1 flex items-center justify-center bg-black p-4">
        <img
          src={image.preview || URL.createObjectURL(image)}
          alt={image.name}
          className="max-w-full max-h-full object-contain"
        />
      </div>
      
      {/* Metadata Sidebar */}
      <div className="w-80 bg-background border-l">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="flex items-center justify-between">
            <span className="truncate">{image.name}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={downloadImage}>
                <Download className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[calc(100vh-8rem)]">
          <div className="p-4 space-y-4">
            {/* Basic Info */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Info className="w-4 h-4" />
                Informações Básicas
              </h3>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tipo:</span>
                  <span>{image.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tamanho:</span>
                  <span>{formatFileSize(image.size)}</span>
                </div>
                {metadata && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Dimensões:</span>
                      <span>{metadata.width} × {metadata.height}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Proporção:</span>
                      <span>{(metadata.width / metadata.height).toFixed(2)}:1</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Modificado:</span>
                  <span>{formatDate(image.lastModified)}</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* EXIF Data */}
            {metadata?.exif && (
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  Dados EXIF
                </h3>
                
                <div className="space-y-2 text-sm">
                  {metadata.exif.camera && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Câmera:</span>
                      <span className="text-right">{metadata.exif.camera}</span>
                    </div>
                  )}
                  {metadata.exif.lens && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Lente:</span>
                      <span className="text-right">{metadata.exif.lens}</span>
                    </div>
                  )}
                  {metadata.exif.iso && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ISO:</span>
                      <span>{metadata.exif.iso}</span>
                    </div>
                  )}
                  {metadata.exif.aperture && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Abertura:</span>
                      <span>{metadata.exif.aperture}</span>
                    </div>
                  )}
                  {metadata.exif.shutterSpeed && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Velocidade:</span>
                      <span>{metadata.exif.shutterSpeed}</span>
                    </div>
                  )}
                  {metadata.exif.focalLength && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Focal:</span>
                      <span>{metadata.exif.focalLength}</span>
                    </div>
                  )}
                  {metadata.exif.dateTime && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Data/Hora:</span>
                      <span className="text-right">{metadata.exif.dateTime}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

// Helper function to extract image metadata including EXIF data
async function extractImageMetadata(file: File): Promise<ImageMetadata> {
  return new Promise((resolve) => {
    const img = new Image()
    
    img.onload = async () => {
      const metadata: ImageMetadata = {
        width: img.naturalWidth,
        height: img.naturalHeight,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified
      }

      // Try to extract EXIF data
      try {
        const exifData = await extractEXIFData(file)
        if (exifData) {
          metadata.exif = exifData
        }
      } catch (error) {
        console.warn('Failed to extract EXIF data:', error)
      }

      resolve(metadata)
      URL.revokeObjectURL(img.src)
    }
    
    img.onerror = () => {
      resolve({
        width: 0,
        height: 0,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified
      })
      URL.revokeObjectURL(img.src)
    }
    
    img.src = URL.createObjectURL(file)
  })
}

// Basic EXIF data extraction (simplified version)
async function extractEXIFData(file: File): Promise<ImageMetadata['exif'] | null> {
  // This is a simplified EXIF extraction
  // In a real implementation, you would use a library like 'exif-js' or 'piexifjs'
  
  try {
    const arrayBuffer = await file.arrayBuffer()
    const dataView = new DataView(arrayBuffer)
    
    // Check for JPEG EXIF marker
    if (dataView.getUint16(0) !== 0xFFD8) {
      return null // Not a JPEG
    }
    
    // This is a very basic implementation
    // A real implementation would parse the EXIF data structure
    return {
      // Placeholder data - in reality, this would be extracted from the EXIF structure
      dateTime: new Date(file.lastModified).toLocaleString('pt-BR')
    }
  } catch (error) {
    console.warn('EXIF extraction failed:', error)
    return null
  }
}

export default ImageUpload