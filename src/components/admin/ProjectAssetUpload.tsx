import React, { useState, useRef, useCallback } from 'react'
import { 
  Upload, 
  Video, 
  Image, 
  FileImage, 
  X,
  Plus,
  Check,
  Link,
  Wand2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SimpleFileUpload } from './SimpleFileUpload'
import { AutoThumbnailGenerator } from './AutoThumbnailGenerator'
import { ProjectService } from '@/services/projectService'
import { useToast } from '@/hooks/use-toast'
import type { Project } from '@/types/database'

interface ProjectAssetUploadProps {
  open: boolean
  onClose: () => void
  project: Project | null
  onUploadComplete?: () => void
}

export const ProjectAssetUpload: React.FC<ProjectAssetUploadProps> = ({
  open,
  onClose,
  project,
  onUploadComplete
}) => {
  const [activeTab, setActiveTab] = useState('video')
  const [uploadedAssets, setUploadedAssets] = useState<{
    videos: any[]
    frames: any[]
    thumbnails: any[]
  }>({
    videos: [],
    frames: [],
    thumbnails: []
  })
  
  // Estados para URLs
  const [urlInputs, setUrlInputs] = useState({
    video: { url: '', title: '' },
    frame: { url: '', title: '' },
    thumbnail: { url: '', title: '' }
  })
  
  // Modal separado para o gerador de thumbnail
  const [thumbnailModalOpen, setThumbnailModalOpen] = useState(false)
  
  // Debug: log quando o componente renderiza
  console.log('🔄 ProjectAssetUpload renderizou - thumbnailModalOpen:', thumbnailModalOpen)
  
  const { toast } = useToast()

  if (!project) return null

  // Adicionar URL de asset
  const addAssetUrl = async (type: 'video' | 'frame' | 'thumbnail') => {
    const input = urlInputs[type]
    
    if (!input.url.trim()) {
      toast({
        title: 'Erro',
        description: 'URL é obrigatória',
        variant: 'destructive'
      })
      return
    }

    // Validar se é uma URL válida
    try {
      new URL(input.url)
    } catch {
      toast({
        title: 'Erro',
        description: 'URL inválida',
        variant: 'destructive'
      })
      return
    }

    try {
      // Usar o ProjectService para adicionar URL
      switch (type) {
        case 'video':
          await ProjectService.addVideoUrl(project.id, input.url.trim(), input.title?.trim())
          break
        case 'frame':
          await ProjectService.addFrameUrl(project.id, input.url.trim(), input.title?.trim())
          break
        case 'thumbnail':
          await ProjectService.addThumbnailUrl(project.id, input.url.trim(), input.title?.trim())
          break
      }

      // Limpar input
      setUrlInputs(prev => ({
        ...prev,
        [type]: { url: '', title: '' }
      }))

      toast({
        title: 'Sucesso!',
        description: 'URL adicionada com sucesso',
      })

      onUploadComplete?.()
    } catch (error) {
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Erro ao adicionar URL',
        variant: 'destructive'
      })
    }
  }

  // Função para lidar com thumbnail gerado automaticamente
  const handleThumbnailGenerated = async (thumbnailUrl: string, source: string) => {
    try {
      // Adicionar thumbnail gerado como URL
      await ProjectService.addThumbnailUrl(
        project.id, 
        thumbnailUrl, 
        `Thumbnail automático (${source.toUpperCase()})`
      )

      toast({
        title: 'Thumbnail gerado!',
        description: `Thumbnail criado via ${source.toUpperCase()} e adicionado ao projeto`,
      })

      // Mudar para a aba de thumbnail para mostrar o resultado
      setActiveTab('thumbnail')
      
      // Atualizar o componente pai se necessário
      onUploadComplete?.()
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Falha ao salvar thumbnail gerado',
        variant: 'destructive'
      })
    }
  }

  const handleVideoUpload = async (files: File[]) => {
    try {
      // Usar ProjectService para upload transacional
      for (const file of files) {
        await ProjectService.uploadVideo(
          project.slug, 
          project.id, 
          file,
          {
            width: file.metadata?.width,
            height: file.metadata?.height,
            duration: file.metadata?.duration
          }
        )
      }
      
      setUploadedAssets(prev => ({
        ...prev,
        videos: [...prev.videos, ...files.map(file => ({ file }))]
      }))
      
      onUploadComplete?.()
    } catch (error) {
      console.error('Erro ao fazer upload de vídeos:', error)
      throw error // Propagar erro para feedback visual
    }
  }

  const handleFrameUpload = async (files: File[]) => {
    try {
      // Usar ProjectService para upload transacional
      for (const file of files) {
        await ProjectService.uploadFrame(
          project.slug,
          project.id,
          file,
          {
            width: file.metadata?.width,
            height: file.metadata?.height
          }
        )
      }
      
      setUploadedAssets(prev => ({
        ...prev,
        frames: [...prev.frames, ...files.map(file => ({ file }))]
      }))
      
      onUploadComplete?.()
    } catch (error) {
      console.error('Erro ao fazer upload de frames:', error)
      throw error // Propagar erro para feedback visual
    }
  }

  const handleThumbnailUpload = async (files: File[]) => {
    try {
      // Usar ProjectService para upload transacional
      for (const file of files) {
        await ProjectService.uploadThumbnail(
          project.slug,
          project.id,
          file,
          {
            width: file.metadata?.width,
            height: file.metadata?.height
          }
        )
      }
      
      setUploadedAssets(prev => ({
        ...prev,
        thumbnails: [...prev.thumbnails, ...files.map(file => ({ file }))]
      }))
      
      onUploadComplete?.()
    } catch (error) {
      console.error('Erro ao fazer upload de thumbnails:', error)
      throw error // Propagar erro para feedback visual
    }
  }

  const handleClose = () => {
    setUploadedAssets({ videos: [], frames: [], thumbnails: [] })
    setThumbnailModalOpen(false)
    setUrlInputs({
      video: { url: '', title: '' },
      frame: { url: '', title: '' },
      thumbnail: { url: '', title: '' }
    })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload de Assets - {project.title}
          </DialogTitle>
          <DialogDescription>
            Faça upload do vídeo principal, frames e thumbnail do projeto. Use as abas para organizar os diferentes tipos de arquivo.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="video" className="flex items-center gap-2">
                <Video className="h-4 w-4" />
                Vídeo Principal
                {uploadedAssets.videos.length > 0 && (
                  <Badge variant="default" className="ml-1">
                    <Check className="h-3 w-3" />
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="frames" className="flex items-center gap-2">
                <Image className="h-4 w-4" />
                Frames
                {uploadedAssets.frames.length > 0 && (
                  <Badge variant="default" className="ml-1">
                    {uploadedAssets.frames.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="thumbnail" className="flex items-center gap-2">
                <FileImage className="h-4 w-4" />
                Thumbnail
                {uploadedAssets.thumbnails.length > 0 && (
                  <Badge variant="default" className="ml-1">
                    <Check className="h-3 w-3" />
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto mt-4">
              <TabsContent value="video" className="mt-0 h-full">
                <div className="space-y-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <Video className="h-8 w-8 mx-auto text-blue-600 mb-2" />
                    <h3 className="font-medium text-blue-900">Vídeo Principal do Projeto</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Faça upload do vídeo principal que será exibido no portfólio
                    </p>
                  </div>
                  
                  <SimpleFileUpload
                    acceptedTypes="video"
                    maxFiles={1}
                    maxFileSize={200 * 1024 * 1024} // 200MB para vídeos
                    onUploadComplete={handleVideoUpload}
                    onUploadSuccess={() => {
                      console.log('Upload de vídeo concluído!')
                      // Mudar para a aba de frames após upload do vídeo
                      setTimeout(() => setActiveTab('frames'), 1000)
                    }}
                  />

                  {/* Seção de URL para vídeo */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <Link className="h-4 w-4" />
                        Adicionar Vídeo por URL
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <Label htmlFor="video-url">URL do Vídeo *</Label>
                          <Input
                            id="video-url"
                            placeholder="https://vimeo.com/123456789 ou YouTube URL..."
                            value={urlInputs.video.url}
                            onChange={(e) => setUrlInputs(prev => ({
                              ...prev,
                              video: { ...prev.video, url: e.target.value }
                            }))}
                            onKeyDown={(e) => e.key === 'Enter' && addAssetUrl('video')}
                          />
                        </div>
                        <div>
                          <Label htmlFor="video-title">Título (opcional)</Label>
                          <Input
                            id="video-title"
                            placeholder="Nome do vídeo"
                            value={urlInputs.video.title}
                            onChange={(e) => setUrlInputs(prev => ({
                              ...prev,
                              video: { ...prev.video, title: e.target.value }
                            }))}
                            onKeyDown={(e) => e.key === 'Enter' && addAssetUrl('video')}
                          />
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => addAssetUrl('video')}
                          className="flex-1"
                          disabled={!urlInputs.video.url.trim()}
                          size="sm"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Adicionar URL
                        </Button>
                        
                        {urlInputs.video.url.trim() && (
                          <Button 
                            onClick={() => {
                              console.log('🎯 Abrindo modal de thumbnail!')
                              setThumbnailModalOpen(true)
                            }}
                            variant="outline"
                            size="sm"
                            className="bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
                          >
                            <Wand2 className="h-4 w-4 mr-2" />
                            Gerar Thumb
                          </Button>
                        )}
                        
                        {/* Debug visual */}
                        <div className="text-xs text-gray-500 mt-2">
                          Debug: URL="{urlInputs.video.url}" | Modal Open={String(thumbnailModalOpen)}
                        </div>
                      </div>

                      <div className="text-xs text-muted-foreground">
                        <p>Suporta: YouTube, Vimeo, Dailymotion, links diretos para MP4, etc.</p>
                      </div>
                    </CardContent>
                  </Card>

                </div>
              </TabsContent>

              <TabsContent value="frames" className="mt-0 h-full">
                <div className="space-y-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <Image className="h-8 w-8 mx-auto text-green-600 mb-2" />
                    <h3 className="font-medium text-green-900">Frames do Projeto</h3>
                    <p className="text-sm text-green-700 mt-1">
                      Adicione capturas de tela ou frames importantes do vídeo
                    </p>
                  </div>
                  
                  <SimpleFileUpload
                    acceptedTypes="image"
                    maxFiles={10}
                    maxFileSize={15 * 1024 * 1024} // 15MB para imagens
                    onUploadComplete={handleFrameUpload}
                    onUploadSuccess={() => {
                      console.log('Upload de frames concluído!')
                      // Mudar para a aba de thumbnail após upload dos frames
                      setTimeout(() => setActiveTab('thumbnail'), 1000)
                    }}
                  />

                  {/* Seção de URL para frames */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <Link className="h-4 w-4" />
                        Adicionar Frame por URL
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <Label htmlFor="frame-url">URL da Imagem *</Label>
                          <Input
                            id="frame-url"
                            placeholder="https://exemplo.com/frame.jpg"
                            value={urlInputs.frame.url}
                            onChange={(e) => setUrlInputs(prev => ({
                              ...prev,
                              frame: { ...prev.frame, url: e.target.value }
                            }))}
                            onKeyDown={(e) => e.key === 'Enter' && addAssetUrl('frame')}
                          />
                        </div>
                        <div>
                          <Label htmlFor="frame-title">Título (opcional)</Label>
                          <Input
                            id="frame-title"
                            placeholder="Descrição do frame"
                            value={urlInputs.frame.title}
                            onChange={(e) => setUrlInputs(prev => ({
                              ...prev,
                              frame: { ...prev.frame, title: e.target.value }
                            }))}
                            onKeyDown={(e) => e.key === 'Enter' && addAssetUrl('frame')}
                          />
                        </div>
                      </div>
                      
                      <Button 
                        onClick={() => addAssetUrl('frame')}
                        className="w-full"
                        disabled={!urlInputs.frame.url.trim()}
                        size="sm"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar URL do Frame
                      </Button>

                      <div className="text-xs text-muted-foreground">
                        <p>Suporta: JPG, PNG, WebP e outros formatos de imagem</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="thumbnail" className="mt-0 h-full">
                <div className="space-y-4">
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <FileImage className="h-8 w-8 mx-auto text-purple-600 mb-2" />
                    <h3 className="font-medium text-purple-900">Thumbnail do Projeto</h3>
                    <p className="text-sm text-purple-700 mt-1">
                      Imagem de capa que aparecerá no portfólio
                    </p>
                  </div>
                  
                  <SimpleFileUpload
                    acceptedTypes="image"
                    maxFiles={1}
                    maxFileSize={10 * 1024 * 1024} // 10MB para thumbnail
                    onUploadComplete={handleThumbnailUpload}
                    onUploadSuccess={() => {
                      console.log('Upload de thumbnail concluído!')
                    }}
                  />

                  {/* Seção de URL para thumbnail */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <Link className="h-4 w-4" />
                        Adicionar Thumbnail por URL
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <Label htmlFor="thumbnail-url">URL da Imagem *</Label>
                          <Input
                            id="thumbnail-url"
                            placeholder="https://exemplo.com/thumbnail.jpg"
                            value={urlInputs.thumbnail.url}
                            onChange={(e) => setUrlInputs(prev => ({
                              ...prev,
                              thumbnail: { ...prev.thumbnail, url: e.target.value }
                            }))}
                            onKeyDown={(e) => e.key === 'Enter' && addAssetUrl('thumbnail')}
                          />
                        </div>
                        <div>
                          <Label htmlFor="thumbnail-title">Título (opcional)</Label>
                          <Input
                            id="thumbnail-title"
                            placeholder="Descrição do thumbnail"
                            value={urlInputs.thumbnail.title}
                            onChange={(e) => setUrlInputs(prev => ({
                              ...prev,
                              thumbnail: { ...prev.thumbnail, title: e.target.value }
                            }))}
                            onKeyDown={(e) => e.key === 'Enter' && addAssetUrl('thumbnail')}
                          />
                        </div>
                      </div>
                      
                      <Button 
                        onClick={() => addAssetUrl('thumbnail')}
                        className="w-full"
                        disabled={!urlInputs.thumbnail.url.trim()}
                        size="sm"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar URL do Thumbnail
                      </Button>

                      <div className="text-xs text-muted-foreground">
                        <p>Imagem de capa que será exibida no portfólio</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-gray-600">
            {uploadedAssets.videos.length > 0 && (
              <Badge variant="outline" className="mr-2">
                ✅ Vídeo enviado
              </Badge>
            )}
            {uploadedAssets.frames.length > 0 && (
              <Badge variant="outline" className="mr-2">
                ✅ {uploadedAssets.frames.length} frame(s)
              </Badge>
            )}
            {uploadedAssets.thumbnails.length > 0 && (
              <Badge variant="outline" className="mr-2">
                ✅ Thumbnail enviado
              </Badge>
            )}
          </div>
          <Button onClick={handleClose}>
            Concluir
          </Button>
        </div>
      </DialogContent>

      {/* Modal do Gerador de Thumbnail */}
      <Dialog open={thumbnailModalOpen} onOpenChange={setThumbnailModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>🎬 Gerador Automático de Thumbnails</DialogTitle>
            <DialogDescription>
              Gere thumbnails automaticamente a partir do vídeo: {urlInputs.video.url}
            </DialogDescription>
          </DialogHeader>
          
          <div className="mt-4">
            <AutoThumbnailGenerator
              videoUrl={urlInputs.video.url}
              onThumbnailGenerated={(thumbnailUrl, source) => {
                handleThumbnailGenerated(thumbnailUrl, source)
                setThumbnailModalOpen(false) // Fechar modal após gerar
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}