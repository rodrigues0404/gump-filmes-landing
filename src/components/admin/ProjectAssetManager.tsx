import React, { useState, useEffect } from 'react'
import { 
  X, 
  Upload, 
  Video, 
  Image, 
  FileImage, 
  Trash2, 
  Eye,
  Download,
  MoreHorizontal,
  Plus,
  Grid3X3,
  ScrollText
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { supabase, getAssetUrl } from '@/lib/supabase'
import { ProjectService } from '@/services/projectService'
import { ProjectAssetUploadNew } from './ProjectAssetUploadNew'
import { ThumbnailUpload } from './ThumbnailUpload'
import { FramesUpload } from './FramesUpload'

// Função para detectar se é URL externa (YouTube, Vimeo, etc)
const isExternalUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url)
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:'
  } catch {
    return false
  }
}

// Função para extrair ID do YouTube
const getYouTubeVideoId = (url: string): string | null => {
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
  const match = url.match(regex)
  return match ? match[1] : null
}

// Função para extrair ID do Vimeo
const getVimeoVideoId = (url: string): string | null => {
  const regex = /(?:vimeo\.com\/)([0-9]+)/
  const match = url.match(regex)
  return match ? match[1] : null
}
import type { Project, ProjectAsset } from '@/types/database'
import { cn } from '@/lib/utils'

interface ProjectAssetManagerProps {
  open: boolean
  onClose: () => void
  project: Project | null
}

export const ProjectAssetManager: React.FC<ProjectAssetManagerProps> = ({
  open,
  onClose,
  project
}) => {
  const [assets, setAssets] = useState<ProjectAsset[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedAsset, setSelectedAsset] = useState<ProjectAsset | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [showThumbnailUpload, setShowThumbnailUpload] = useState(false)
  const [showFramesUpload, setShowFramesUpload] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'scroll'>('grid')

  const loadAssets = async () => {
    if (!project) return

    try {
      setLoading(true)
      setError(null)

      const { data, error: assetsError } = await supabase
        .from('project_assets')
        .select('*')
        .eq('project_id', project.id)
        .order('order_index', { ascending: true })

      if (assetsError) throw assetsError
      setAssets(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar assets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && project) {
      loadAssets()
    }
  }, [open, project])

  const handleDeleteAsset = async (asset: ProjectAsset) => {
    try {
      await ProjectService.deleteAsset(asset.id)
      loadAssets()
    } catch (err) {
      console.error('Erro ao deletar asset:', err)
    }
  }

  const handlePreviewAsset = (asset: ProjectAsset) => {
    setSelectedAsset(asset)
    setShowPreview(true)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'video':
        return Video
      case 'frame':
        return Image
      case 'thumbnail':
        return FileImage
      default:
        return FileImage
    }
  }

  const getAssetTypeLabel = (type: string) => {
    switch (type) {
      case 'video':
        return 'Vídeo'
      case 'frame':
        return 'Frame'
      case 'thumbnail':
        return 'Thumbnail'
      default:
        return type
    }
  }

  const groupedAssets = {
    videos: assets.filter(asset => asset.type === 'video'),
    frames: assets.filter(asset => asset.type === 'frame'),
    thumbnails: assets.filter(asset => asset.type === 'thumbnail')
  }

  const AssetCard = ({ asset, compact = false }: { asset: ProjectAsset, compact?: boolean }) => {
    const Icon = getAssetIcon(asset.type)
    const assetUrl = getAssetUrl(asset.file_path)
    const isExternal = isExternalUrl(asset.file_path)

    if (compact) {
      return (
        <Card className="group hover:shadow-md transition-shadow cursor-pointer" onClick={() => handlePreviewAsset(asset)}>
          <CardContent className="p-3">
            {/* Asset preview */}
            <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden">
              {asset.type === 'video' ? (
                <video 
                  src={assetUrl}
                  className="w-full h-full object-cover"
                  muted
                  onMouseEnter={(e) => e.currentTarget.play()}
                  onMouseLeave={(e) => e.currentTarget.pause()}
                />
              ) : (
                <img 
                  src={assetUrl}
                  alt={asset.file_name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            {/* Compact info */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Icon className="h-3 w-3 text-gray-500" />
                <Badge variant="outline" className="text-xs">
                  {getAssetTypeLabel(asset.type)}
                </Badge>
              </div>
              <p className="text-xs font-medium truncate" title={asset.file_name}>
                {asset.file_name}
              </p>
              <div className="text-xs text-gray-500">
                {formatFileSize(asset.file_size)}
              </div>
            </div>
          </CardContent>
        </Card>
      )
    }

    return (
      <Card className="group hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 text-gray-500" />
              <Badge variant="outline" className="text-xs">
                {getAssetTypeLabel(asset.type)}
              </Badge>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handlePreviewAsset(asset)}>
                  <Eye className="h-4 w-4 mr-2" />
                  Visualizar
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href={assetUrl} download target="_blank" rel="noopener noreferrer">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </a>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => handleDeleteAsset(asset)}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Deletar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Asset preview */}
          <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden">
            {asset.type === 'video' ? (
              isExternal ? (
                // Para URLs externas, mostrar um placeholder com ícone
                <div className="w-full h-full flex items-center justify-center bg-blue-50">
                  <div className="text-center">
                    <Video className="h-8 w-8 mx-auto text-blue-600 mb-2" />
                    <p className="text-xs text-blue-700 font-medium">Vídeo Externo</p>
                    <p className="text-xs text-blue-600">
                      {asset.file_path.includes('youtube') ? 'YouTube' :
                       asset.file_path.includes('vimeo') ? 'Vimeo' : 'Link'}
                    </p>
                  </div>
                </div>
              ) : (
                <video 
                  src={assetUrl}
                  className="w-full h-full object-cover"
                  muted
                  onMouseEnter={(e) => e.currentTarget.play()}
                  onMouseLeave={(e) => e.currentTarget.pause()}
                />
              )
            ) : (
              <img 
                src={assetUrl}
                alt={asset.file_name}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {/* Asset info */}
          <div className="space-y-1">
            <p className="text-sm font-medium truncate" title={asset.file_name}>
              {asset.file_name}
            </p>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{formatFileSize(asset.file_size)}</span>
              <span>{formatDate(asset.created_at)}</span>
            </div>
            {asset.metadata && (
              <div className="text-xs text-gray-500">
                {asset.metadata.width && asset.metadata.height && (
                  <span>{asset.metadata.width}x{asset.metadata.height}</span>
                )}
                {asset.metadata.duration && (
                  <span className="ml-2">{Math.round(asset.metadata.duration)}s</span>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  const AssetGrid = ({ assets, emptyMessage }: { assets: ProjectAsset[], emptyMessage: string }) => {
    if (assets.length === 0) {
      return (
        <div className="text-center py-12 text-gray-500">
          <div className="mb-4">
            <Upload className="h-12 w-12 mx-auto text-gray-300" />
          </div>
          <p>{emptyMessage}</p>
        </div>
      )
    }

    if (viewMode === 'scroll') {
      return (
        <div className="w-full">
          <div className="flex gap-4 overflow-x-auto pb-4 scroll-smooth" style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#d1d5db #f3f4f6'
          }}>
            {assets.map((asset) => (
              <div 
                key={asset.id} 
                className={`flex-shrink-0 ${asset.type === 'video' ? 'w-72' : 'w-64'}`}
              >
                <AssetCard asset={asset} compact={true} />
              </div>
            ))}
          </div>
          {assets.length > 3 && (
            <div className="text-center text-sm text-gray-500 mt-2 flex items-center justify-center gap-2">
              <ScrollText className="h-4 w-4" />
              Deslize horizontalmente para ver todos os assets
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {assets.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    )
  }

  if (!project) return null

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Assets do Projeto: {project.title}</span>
              <div className="flex items-center gap-2">
                <div className="flex border rounded-lg">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                    className="rounded-r-none"
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'scroll' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('scroll')}
                    className="rounded-l-none"
                  >
                    <ScrollText className="h-4 w-4" />
                  </Button>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Adicionar Assets
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setShowUpload(true)}>
                      <Video className="h-4 w-4 mr-2" />
                      Vídeo Completo
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setShowThumbnailUpload(true)}>
                      <Image className="h-4 w-4 mr-2" />
                      Thumbnail
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowFramesUpload(true)}>
                      <FileImage className="h-4 w-4 mr-2" />
                      Frames/Screenshots
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Badge variant="outline">
                  {assets.length} asset{assets.length !== 1 ? 's' : ''}
                </Badge>
              </div>
            </DialogTitle>
            <DialogDescription>
              Visualize e gerencie todos os assets deste projeto: vídeos, frames e thumbnails.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Carregando assets...</p>
                </div>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-red-600 mb-4">{error}</p>
                <Button onClick={loadAssets} variant="outline">
                  Tentar novamente
                </Button>
              </div>
            ) : (
              <Tabs defaultValue="all" className="h-full flex flex-col">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="all">
                    Todos ({assets.length})
                  </TabsTrigger>
                  <TabsTrigger value="videos">
                    Vídeos ({groupedAssets.videos.length})
                  </TabsTrigger>
                  <TabsTrigger value="frames">
                    Frames ({groupedAssets.frames.length})
                  </TabsTrigger>
                  <TabsTrigger value="thumbnails">
                    Thumbnails ({groupedAssets.thumbnails.length})
                  </TabsTrigger>
                </TabsList>

                <div className="flex-1 overflow-y-auto mt-4">
                  <TabsContent value="all" className="mt-0">
                    <AssetGrid 
                      assets={assets} 
                      emptyMessage="Nenhum asset encontrado neste projeto"
                    />
                  </TabsContent>

                  <TabsContent value="videos" className="mt-0">
                    <AssetGrid 
                      assets={groupedAssets.videos} 
                      emptyMessage="Nenhum vídeo encontrado neste projeto"
                    />
                  </TabsContent>

                  <TabsContent value="frames" className="mt-0">
                    <AssetGrid 
                      assets={groupedAssets.frames} 
                      emptyMessage="Nenhum frame encontrado neste projeto"
                    />
                  </TabsContent>

                  <TabsContent value="thumbnails" className="mt-0">
                    <AssetGrid 
                      assets={groupedAssets.thumbnails} 
                      emptyMessage="Nenhum thumbnail encontrado neste projeto"
                    />
                  </TabsContent>
                </div>
              </Tabs>
            )}
          </div>

          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-gray-600">
              Total: {formatFileSize(assets.reduce((sum, asset) => sum + asset.file_size, 0))}
            </div>
            <Button onClick={onClose}>
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Asset Preview Modal */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {selectedAsset?.file_name}
            </DialogTitle>
            <DialogDescription>
              Visualização do asset selecionado
            </DialogDescription>
          </DialogHeader>
          
          {selectedAsset && (
            <div className="space-y-4">
              <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                {selectedAsset.type === 'video' ? (
                  isExternalUrl(selectedAsset.file_path) ? (
                    // Para URLs externas, mostrar iframe se for YouTube/Vimeo ou link
                    (() => {
                      const youtubeId = getYouTubeVideoId(selectedAsset.file_path)
                      const vimeoId = getVimeoVideoId(selectedAsset.file_path)
                      
                      if (youtubeId) {
                        return (
                          <iframe
                            src={`https://www.youtube.com/embed/${youtubeId}`}
                            className="w-full h-full"
                            frameBorder="0"
                            allowFullScreen
                          />
                        )
                      } else if (vimeoId) {
                        return (
                          <iframe
                            src={`https://player.vimeo.com/video/${vimeoId}`}
                            className="w-full h-full"
                            frameBorder="0"
                            allowFullScreen
                          />
                        )
                      } else {
                        return (
                          <div className="w-full h-full flex items-center justify-center bg-blue-50">
                            <div className="text-center">
                              <Video className="h-12 w-12 mx-auto text-blue-600 mb-4" />
                              <p className="text-blue-700 font-medium mb-2">Vídeo Externo</p>
                              <a 
                                href={selectedAsset.file_path} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline text-sm"
                              >
                                Abrir Link Original
                              </a>
                            </div>
                          </div>
                        )
                      }
                    })()
                  ) : (
                    <video 
                      src={getAssetUrl(selectedAsset.file_path)}
                      className="w-full h-full object-contain"
                      controls
                    />
                  )
                ) : (
                  <img 
                    src={getAssetUrl(selectedAsset.file_path)}
                    alt={selectedAsset.file_name}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>Tipo:</strong> {getAssetTypeLabel(selectedAsset.type)}
                </div>
                <div>
                  <strong>Tamanho:</strong> {formatFileSize(selectedAsset.file_size)}
                </div>
                <div>
                  <strong>Formato:</strong> {selectedAsset.mime_type}
                </div>
                <div>
                  <strong>Criado em:</strong> {formatDate(selectedAsset.created_at)}
                </div>
                {selectedAsset.metadata?.width && selectedAsset.metadata?.height && (
                  <div>
                    <strong>Resolução:</strong> {selectedAsset.metadata.width}x{selectedAsset.metadata.height}
                  </div>
                )}
                {selectedAsset.metadata?.duration && (
                  <div>
                    <strong>Duração:</strong> {Math.round(selectedAsset.metadata.duration)}s
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Asset Upload Modal */}
      <ProjectAssetUploadNew
        open={showUpload}
        onClose={() => setShowUpload(false)}
        project={project}
        onUploadComplete={() => {
          loadAssets() // Recarregar assets após upload
          setShowUpload(false)
        }}
        onAssetUpdate={() => {
          loadAssets() // Apenas recarregar assets sem fechar modal
        }}
      />

      {/* Thumbnail Upload Modal */}
      <ThumbnailUpload
        open={showThumbnailUpload}
        onClose={() => setShowThumbnailUpload(false)}
        project={project}
        onUploadComplete={() => {
          loadAssets() // Recarregar assets após upload
          setShowThumbnailUpload(false)
        }}
      />

      {/* Frames Upload Modal */}
      <FramesUpload
        open={showFramesUpload}
        onClose={() => setShowFramesUpload(false)}
        project={project}
        onUploadComplete={() => {
          loadAssets() // Recarregar assets após upload
          setShowFramesUpload(false)
        }}
      />
    </>
  )
}