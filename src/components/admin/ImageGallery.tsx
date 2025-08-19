import React, { useState, useCallback, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { 
  Image as ImageIcon, 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  ZoomIn,
  Download,
  Trash2,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Copy,
  Edit
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ProcessedImage } from '@/hooks/useImageUpload'

export interface ImageGalleryProps {
  images: ProcessedImage[]
  onImageSelect?: (image: ProcessedImage) => void
  onImageDelete?: (imageId: string) => void
  onImageEdit?: (image: ProcessedImage) => void
  onBulkAction?: (action: 'delete' | 'download', imageIds: string[]) => void
  className?: string
  showSearch?: boolean
  showFilters?: boolean
  showBulkActions?: boolean
  viewMode?: 'grid' | 'list'
  gridColumns?: 2 | 3 | 4 | 5 | 6
}

type SortOption = 'name' | 'size' | 'date' | 'dimensions'
type FilterOption = 'all' | 'small' | 'medium' | 'large' | 'portrait' | 'landscape' | 'square'

export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  onImageSelect,
  onImageDelete,
  onImageEdit,
  onBulkAction,
  className,
  showSearch = true,
  showFilters = true,
  showBulkActions = true,
  viewMode: initialViewMode = 'grid',
  gridColumns = 4
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(initialViewMode)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('date')
  const [filterBy, setFilterBy] = useState<FilterOption>('all')
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set())
  const [lightboxImage, setLightboxImage] = useState<ProcessedImage | null>(null)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)

  // Filter and sort images
  const filteredAndSortedImages = useMemo(() => {
    let filtered = images

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(image =>
        image.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Apply category filter
    if (filterBy !== 'all') {
      filtered = filtered.filter(image => {
        const { width, height } = image.metadata
        const aspectRatio = width / height
        const size = image.size

        switch (filterBy) {
          case 'small':
            return size < 1024 * 1024 // < 1MB
          case 'medium':
            return size >= 1024 * 1024 && size < 5 * 1024 * 1024 // 1-5MB
          case 'large':
            return size >= 5 * 1024 * 1024 // > 5MB
          case 'portrait':
            return aspectRatio < 0.9
          case 'landscape':
            return aspectRatio > 1.1
          case 'square':
            return aspectRatio >= 0.9 && aspectRatio <= 1.1
          default:
            return true
        }
      })
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name)
        case 'size':
          return b.size - a.size
        case 'date':
          return b.lastModified - a.lastModified
        case 'dimensions':
          return (b.metadata.width * b.metadata.height) - (a.metadata.width * a.metadata.height)
        default:
          return 0
      }
    })

    return filtered
  }, [images, searchQuery, sortBy, filterBy])

  const handleImageClick = useCallback((image: ProcessedImage, index: number) => {
    setLightboxImage(image)
    setLightboxIndex(index)
    setIsLightboxOpen(true)
    onImageSelect?.(image)
  }, [onImageSelect])

  const handleImageSelect = useCallback((imageId: string, selected: boolean) => {
    setSelectedImages(prev => {
      const newSet = new Set(prev)
      if (selected) {
        newSet.add(imageId)
      } else {
        newSet.delete(imageId)
      }
      return newSet
    })
  }, [])

  const handleSelectAll = useCallback((selected: boolean) => {
    if (selected) {
      setSelectedImages(new Set(filteredAndSortedImages.map(img => img.id)))
    } else {
      setSelectedImages(new Set())
    }
  }, [filteredAndSortedImages])

  const handleBulkAction = useCallback((action: 'delete' | 'download') => {
    if (selectedImages.size > 0) {
      onBulkAction?.(action, Array.from(selectedImages))
      setSelectedImages(new Set())
    }
  }, [selectedImages, onBulkAction])

  const navigateLightbox = useCallback((direction: 'prev' | 'next') => {
    const newIndex = direction === 'prev' 
      ? Math.max(0, lightboxIndex - 1)
      : Math.min(filteredAndSortedImages.length - 1, lightboxIndex + 1)
    
    setLightboxIndex(newIndex)
    setLightboxImage(filteredAndSortedImages[newIndex])
  }, [lightboxIndex, filteredAndSortedImages])

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getGridColumnsClass = () => {
    const columnClasses = {
      2: 'grid-cols-2',
      3: 'grid-cols-2 md:grid-cols-3',
      4: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
      5: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
      6: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6'
    }
    return columnClasses[gridColumns]
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          <h3 className="text-lg font-semibold">
            Galeria de Imagens ({filteredAndSortedImages.length})
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex border rounded-md">
            <Button
              size="sm"
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              onClick={() => setViewMode('grid')}
              className="rounded-r-none"
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              onClick={() => setViewMode('list')}
              className="rounded-l-none"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      {(showSearch || showFilters) && (
        <div className="flex flex-col sm:flex-row gap-4">
          {showSearch && (
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar imagens..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          )}

          {showFilters && (
            <div className="flex gap-2">
              <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Data</SelectItem>
                  <SelectItem value="name">Nome</SelectItem>
                  <SelectItem value="size">Tamanho</SelectItem>
                  <SelectItem value="dimensions">Dimensões</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterBy} onValueChange={(value: FilterOption) => setFilterBy(value)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="small">Pequenas (&lt;1MB)</SelectItem>
                  <SelectItem value="medium">Médias (1-5MB)</SelectItem>
                  <SelectItem value="large">Grandes (&gt;5MB)</SelectItem>
                  <SelectItem value="portrait">Retrato</SelectItem>
                  <SelectItem value="landscape">Paisagem</SelectItem>
                  <SelectItem value="square">Quadrada</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      )}

      {/* Bulk Actions */}
      {showBulkActions && selectedImages.size > 0 && (
        <div className="flex items-center gap-4 p-3 bg-muted rounded-lg">
          <span className="text-sm font-medium">
            {selectedImages.size} imagem(ns) selecionada(s)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('download')}
            >
              <Download className="w-4 h-4 mr-1" />
              Download
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleBulkAction('delete')}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Excluir
            </Button>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedImages(new Set())}
          >
            Cancelar
          </Button>
        </div>
      )}

      {/* Images Display */}
      {filteredAndSortedImages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ImageIcon className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {searchQuery || filterBy !== 'all' 
                ? 'Nenhuma imagem encontrada com os filtros aplicados'
                : 'Nenhuma imagem disponível'
              }
            </p>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className={cn('grid gap-4', getGridColumnsClass())}>
          {filteredAndSortedImages.map((image, index) => (
            <ImageGridItem
              key={image.id}
              image={image}
              index={index}
              isSelected={selectedImages.has(image.id)}
              onSelect={handleImageSelect}
              onClick={handleImageClick}
              onDelete={onImageDelete}
              onEdit={onImageEdit}
              showBulkActions={showBulkActions}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="space-y-0">
              {showBulkActions && (
                <div className="p-4 border-b">
                  <Checkbox
                    checked={selectedImages.size === filteredAndSortedImages.length && filteredAndSortedImages.length > 0}
                    onCheckedChange={handleSelectAll}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium">Selecionar todas</span>
                </div>
              )}
              {filteredAndSortedImages.map((image, index) => (
                <ImageListItem
                  key={image.id}
                  image={image}
                  index={index}
                  isSelected={selectedImages.has(image.id)}
                  onSelect={handleImageSelect}
                  onClick={handleImageClick}
                  onDelete={onImageDelete}
                  onEdit={onImageEdit}
                  showBulkActions={showBulkActions}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lightbox */}
      <Dialog open={isLightboxOpen} onOpenChange={setIsLightboxOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] p-0">
          {lightboxImage && (
            <ImageLightbox
              image={lightboxImage}
              currentIndex={lightboxIndex}
              totalImages={filteredAndSortedImages.length}
              onClose={() => setIsLightboxOpen(false)}
              onNavigate={navigateLightbox}
              onDelete={onImageDelete}
              onEdit={onImageEdit}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Grid Item Component
interface ImageGridItemProps {
  image: ProcessedImage
  index: number
  isSelected: boolean
  onSelect: (imageId: string, selected: boolean) => void
  onClick: (image: ProcessedImage, index: number) => void
  onDelete?: (imageId: string) => void
  onEdit?: (image: ProcessedImage) => void
  showBulkActions: boolean
}

const ImageGridItem: React.FC<ImageGridItemProps> = ({
  image,
  index,
  isSelected,
  onSelect,
  onClick,
  onDelete,
  onEdit,
  showBulkActions
}) => {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="group relative aspect-square bg-muted rounded-lg overflow-hidden">
      {/* Selection Checkbox */}
      {showBulkActions && (
        <div className="absolute top-2 left-2 z-10">
          <Checkbox
            checked={isSelected}
            onCheckedChange={(checked) => onSelect(image.id, checked as boolean)}
            className="bg-white/80 border-white"
          />
        </div>
      )}

      {/* Image */}
      <img
        src={image.thumbnail ? URL.createObjectURL(image.thumbnail) : (image.preview || URL.createObjectURL(image))}
        alt={image.name}
        className="w-full h-full object-cover cursor-pointer transition-transform group-hover:scale-105"
        onClick={() => onClick(image, index)}
      />

      {/* Overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />

      {/* Actions */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
        {onEdit && (
          <Button
            size="sm"
            variant="secondary"
            className="h-6 w-6 p-0"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(image)
            }}
          >
            <Edit className="w-3 h-3" />
          </Button>
        )}
        {onDelete && (
          <Button
            size="sm"
            variant="destructive"
            className="h-6 w-6 p-0"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(image.id)
            }}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        )}
      </div>

      {/* Info */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <p className="text-white text-xs font-medium truncate">{image.name}</p>
        <div className="flex justify-between items-center text-white/80 text-xs">
          <span>{image.metadata.width}×{image.metadata.height}</span>
          <span>{formatFileSize(image.size)}</span>
        </div>
      </div>

      {/* Zoom Icon */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <div className="bg-black/50 rounded-full p-2">
          <ZoomIn className="w-4 h-4 text-white" />
        </div>
      </div>
    </div>
  )
}

// List Item Component
interface ImageListItemProps extends ImageGridItemProps {}

const ImageListItem: React.FC<ImageListItemProps> = ({
  image,
  index,
  isSelected,
  onSelect,
  onClick,
  onDelete,
  onEdit,
  showBulkActions
}) => {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="flex items-center gap-4 p-4 border-b last:border-b-0 hover:bg-muted/50 transition-colors">
      {/* Selection Checkbox */}
      {showBulkActions && (
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect(image.id, checked as boolean)}
        />
      )}

      {/* Thumbnail */}
      <div className="w-16 h-16 bg-muted rounded-lg overflow-hidden flex-shrink-0">
        <img
          src={image.thumbnail ? URL.createObjectURL(image.thumbnail) : (image.preview || URL.createObjectURL(image))}
          alt={image.name}
          className="w-full h-full object-cover cursor-pointer"
          onClick={() => onClick(image, index)}
        />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-medium truncate">{image.name}</h4>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{image.metadata.width}×{image.metadata.height}</span>
          <span>{formatFileSize(image.size)}</span>
          <span>{new Date(image.lastModified).toLocaleDateString('pt-BR')}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onClick(image, index)}
        >
          <Eye className="w-4 h-4" />
        </Button>
        {onEdit && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEdit(image)}
          >
            <Edit className="w-4 h-4" />
          </Button>
        )}
        {onDelete && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDelete(image.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  )
}

// Lightbox Component
interface ImageLightboxProps {
  image: ProcessedImage
  currentIndex: number
  totalImages: number
  onClose: () => void
  onNavigate: (direction: 'prev' | 'next') => void
  onDelete?: (imageId: string) => void
  onEdit?: (image: ProcessedImage) => void
}

const ImageLightbox: React.FC<ImageLightboxProps> = ({
  image,
  currentIndex,
  totalImages,
  onClose,
  onNavigate,
  onDelete,
  onEdit
}) => {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const downloadImage = () => {
    const link = document.createElement('a')
    link.href = image.preview || URL.createObjectURL(image)
    link.download = image.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const copyImageUrl = async () => {
    try {
      const url = image.preview || URL.createObjectURL(image)
      await navigator.clipboard.writeText(url)
      // You might want to show a toast notification here
    } catch (error) {
      console.error('Failed to copy URL:', error)
    }
  }

  return (
    <div className="flex h-full max-h-[90vh]">
      {/* Image Display */}
      <div className="flex-1 flex items-center justify-center bg-black relative">
        <img
          src={image.preview || URL.createObjectURL(image)}
          alt={image.name}
          className="max-w-full max-h-full object-contain"
        />

        {/* Navigation */}
        {totalImages > 1 && (
          <>
            <Button
              size="sm"
              variant="secondary"
              className="absolute left-4 top-1/2 transform -translate-y-1/2"
              onClick={() => onNavigate('prev')}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="absolute right-4 top-1/2 transform -translate-y-1/2"
              onClick={() => onNavigate('next')}
              disabled={currentIndex === totalImages - 1}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </>
        )}

        {/* Image Counter */}
        {totalImages > 1 && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
            {currentIndex + 1} de {totalImages}
          </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="w-80 bg-background border-l flex flex-col">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="flex items-center justify-between">
            <span className="truncate">{image.name}</span>
            <Button size="sm" variant="ghost" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {/* Actions */}
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={downloadImage} className="flex-1">
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
              <Button size="sm" variant="outline" onClick={copyImageUrl}>
                <Copy className="w-4 h-4" />
              </Button>
              {onEdit && (
                <Button size="sm" variant="outline" onClick={() => onEdit(image)}>
                  <Edit className="w-4 h-4" />
                </Button>
              )}
              {onDelete && (
                <Button size="sm" variant="destructive" onClick={() => onDelete(image.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>

            <Separator />

            {/* Image Info */}
            <div className="space-y-3">
              <h3 className="font-semibold">Informações da Imagem</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dimensões:</span>
                  <span>{image.metadata.width} × {image.metadata.height}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Proporção:</span>
                  <span>{image.metadata.aspectRatio.toFixed(2)}:1</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tamanho:</span>
                  <span>{formatFileSize(image.size)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tipo:</span>
                  <span>{image.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Modificado:</span>
                  <span>{new Date(image.lastModified).toLocaleDateString('pt-BR')}</span>
                </div>
                {image.metadata.compressionRatio && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Compressão:</span>
                    <span>{image.metadata.compressionRatio.toFixed(1)}x</span>
                  </div>
                )}
              </div>
            </div>

            {/* Processing Info */}
            {(image.thumbnail || image.optimized) && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h3 className="font-semibold">Processamento</h3>
                  <div className="space-y-2">
                    {image.thumbnail && (
                      <Badge variant="secondary">Thumbnail gerado</Badge>
                    )}
                    {image.optimized && (
                      <Badge variant="secondary">Imagem otimizada</Badge>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

export default ImageGallery