import React, { useState, useEffect } from 'react'
import { 
  Upload, 
  Video, 
  Image, 
  Trash2, 
  Eye,
  Play,
  Pause,
  RefreshCw,
  Check,
  X,
  Settings
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { HeroVideoService } from '@/services/heroVideoService'
import { cn } from '@/lib/utils'

interface HeroVideoManagerProps {
  className?: string
}

interface HeroVideoConfig {
  src: string
  poster: string
  fallbackImage: string
  enabled: boolean
}

interface HeroAsset {
  name: string
  url: string
  path: string
  size?: number
  updated_at?: string
}

export const HeroVideoManager: React.FC<HeroVideoManagerProps> = ({ className }) => {
  const [config, setConfig] = useState<HeroVideoConfig | null>(null)
  const [videos, setVideos] = useState<HeroAsset[]>([])
  const [images, setImages] = useState<HeroAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Estados para upload
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [posterFile, setPosterFile] = useState<File | null>(null)
  const [fallbackFile, setFallbackFile] = useState<File | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [configData, videosData, imagesData] = await Promise.all([
        HeroVideoService.getHeroVideoConfig(),
        HeroVideoService.listHeroVideos(),
        HeroVideoService.listHeroImages()
      ])

      setConfig(configData)
      setVideos(videosData)
      setImages(imagesData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleToggleVideo = async () => {
    if (!config) return

    try {
      await HeroVideoService.toggleHeroVideo(!config.enabled)
      setConfig({ ...config, enabled: !config.enabled })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar configuração')
    }
  }

  const handleCompleteUpload = async () => {
    if (!videoFile) return

    try {
      setUploading(true)
      const newConfig = await HeroVideoService.uploadCompleteHeroSet(
        videoFile,
        posterFile || undefined,
        fallbackFile || undefined
      )
      
      setConfig(newConfig)
      setShowUploadModal(false)
      setVideoFile(null)
      setPosterFile(null)
      setFallbackFile(null)
      
      // Recarregar listas
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao fazer upload')
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteAsset = async (path: string) => {
    try {
      await HeroVideoService.deleteHeroAsset(path)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao deletar arquivo')
    }
  }

  const handleSelectVideo = async (video: HeroAsset) => {
    if (!config) return

    try {
      const newConfig = {
        ...config,
        src: video.url
      }
      await HeroVideoService.updateHeroVideoConfig(newConfig)
      setConfig(newConfig)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao selecionar vídeo')
    }
  }

  const handleSelectImage = async (image: HeroAsset, type: 'poster' | 'fallback') => {
    if (!config) return

    try {
      const newConfig = {
        ...config,
        [type === 'poster' ? 'poster' : 'fallbackImage']: image.url
      }
      await HeroVideoService.updateHeroVideoConfig(newConfig)
      setConfig(newConfig)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao selecionar imagem')
    }
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A'
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className={cn("space-y-6", className)}>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Vídeos do Hero</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-32 bg-gray-200 rounded mb-4"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Vídeos do Hero</h2>
          <p className="text-gray-600">
            Gerencie o vídeo de fundo da seção hero
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadData} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button onClick={() => setShowUploadModal(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Upload Completo
          </Button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-600">{error}</p>
            <Button 
              variant="outline" 
              onClick={() => setError(null)}
              className="mt-2"
            >
              Fechar
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Configuração Atual */}
      {config && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Configuração Atual</span>
              <div className="flex items-center gap-2">
                <Label htmlFor="hero-enabled">Ativado</Label>
                <Switch
                  id="hero-enabled"
                  checked={config.enabled}
                  onCheckedChange={handleToggleVideo}
                />
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Vídeo Atual */}
              <div className="space-y-2">
                <Label>Vídeo Principal</Label>
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  {config.src ? (
                    <video
                      src={config.src}
                      className="w-full h-full object-cover"
                      muted
                      loop
                      controls
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Video className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">{config.src || 'Nenhum vídeo'}</p>
              </div>

              {/* Poster */}
              <div className="space-y-2">
                <Label>Poster</Label>
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  {config.poster ? (
                    <img
                      src={config.poster}
                      alt="Poster"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Image className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">{config.poster || 'Nenhum poster'}</p>
              </div>

              {/* Fallback */}
              <div className="space-y-2">
                <Label>Imagem Fallback</Label>
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  {config.fallbackImage ? (
                    <img
                      src={config.fallbackImage}
                      alt="Fallback"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Image className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">{config.fallbackImage || 'Nenhuma imagem'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs para Assets */}
      <Tabs defaultValue="videos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="videos">
            Vídeos ({videos.length})
          </TabsTrigger>
          <TabsTrigger value="images">
            Imagens ({images.length})
          </TabsTrigger>
        </TabsList>

        {/* Lista de Vídeos */}
        <TabsContent value="videos" className="space-y-4">
          {videos.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center py-12">
                <Video className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Nenhum vídeo encontrado
                </h3>
                <p className="text-gray-600 mb-4">
                  Faça upload de vídeos para usar no hero.
                </p>
                <Button onClick={() => setShowUploadModal(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Fazer Upload
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {videos.map((video) => (
                <Card key={video.path} className="group hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden">
                      <video
                        src={video.url}
                        className="w-full h-full object-cover"
                        muted
                        onMouseEnter={(e) => e.currentTarget.play()}
                        onMouseLeave={(e) => e.currentTarget.pause()}
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium truncate" title={video.name}>
                        {video.name}
                      </p>
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>{formatFileSize(video.size)}</span>
                        <span>{formatDate(video.updated_at)}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSelectVideo(video)}
                          className="flex-1"
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Usar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPreviewUrl(video.url)}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteAsset(video.path)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Lista de Imagens */}
        <TabsContent value="images" className="space-y-4">
          {images.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center py-12">
                <Image className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Nenhuma imagem encontrada
                </h3>
                <p className="text-gray-600 mb-4">
                  Faça upload de imagens para usar como poster ou fallback.
                </p>
                <Button onClick={() => setShowUploadModal(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Fazer Upload
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {images.map((image) => (
                <Card key={image.path} className="group hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden">
                      <img
                        src={image.url}
                        alt={image.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium truncate" title={image.name}>
                        {image.name}
                      </p>
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>{formatFileSize(image.size)}</span>
                        <span>{formatDate(image.updated_at)}</span>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          onClick={() => handleSelectImage(image, 'poster')}
                          className="flex-1 text-xs"
                        >
                          Poster
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSelectImage(image, 'fallback')}
                          className="flex-1 text-xs"
                        >
                          Fallback
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteAsset(image.path)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal de Upload Completo */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Completo para Hero</DialogTitle>
            <DialogDescription>
              Faça upload de um vídeo e opcionalmente um poster e imagem de fallback.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Vídeo (obrigatório) */}
            <div className="space-y-2">
              <Label htmlFor="video-upload">Vídeo * (obrigatório)</Label>
              <Input
                id="video-upload"
                type="file"
                accept="video/*"
                onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              />
              {videoFile && (
                <p className="text-sm text-green-600">
                  ✓ {videoFile.name} ({formatFileSize(videoFile.size)})
                </p>
              )}
            </div>

            {/* Poster (opcional) */}
            <div className="space-y-2">
              <Label htmlFor="poster-upload">Poster (opcional)</Label>
              <Input
                id="poster-upload"
                type="file"
                accept="image/*"
                onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
              />
              {posterFile && (
                <p className="text-sm text-green-600">
                  ✓ {posterFile.name} ({formatFileSize(posterFile.size)})
                </p>
              )}
            </div>

            {/* Fallback (opcional) */}
            <div className="space-y-2">
              <Label htmlFor="fallback-upload">Imagem Fallback (opcional)</Label>
              <Input
                id="fallback-upload"
                type="file"
                accept="image/*"
                onChange={(e) => setFallbackFile(e.target.files?.[0] || null)}
              />
              {fallbackFile && (
                <p className="text-sm text-green-600">
                  ✓ {fallbackFile.name} ({formatFileSize(fallbackFile.size)})
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowUploadModal(false)}
                disabled={uploading}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleCompleteUpload}
                disabled={!videoFile || uploading}
              >
                {uploading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Fazendo Upload...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Fazer Upload
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Preview */}
      <Dialog open={!!previewUrl} onOpenChange={() => setPreviewUrl(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Preview do Vídeo</DialogTitle>
          </DialogHeader>
          {previewUrl && (
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              <video
                src={previewUrl}
                className="w-full h-full object-contain"
                controls
                autoPlay
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}