import React, { useState } from 'react'
import { 
  Upload, 
  Video, 
  Image, 
  Link,
  Check,
  Loader2,
  X,
  Download,
  Sparkles
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { SimpleFileUpload } from './SimpleFileUpload'
import { ThumbnailService } from '@/services/thumbnailService'
import { ProjectService } from '@/services/projectService'
import { useToast } from '@/hooks/use-toast'
import type { Project } from '@/types/database'

interface ProjectAssetUploadNewProps {
  open: boolean
  onClose: () => void
  project: Project | null
  onUploadComplete?: () => void
  onAssetUpdate?: () => void
}

interface GeneratedThumbnail {
  id: string
  url: string
  source: string
  width?: number
  height?: number
}

export const ProjectAssetUploadNew: React.FC<ProjectAssetUploadNewProps> = ({
  open,
  onClose,
  project,
  onUploadComplete,
  onAssetUpdate
}) => {
  // Estados do fluxo principal
  const [videoMethod, setVideoMethod] = useState<'upload' | 'link'>('link')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoTitle, setVideoTitle] = useState('')
  const [isProcessingVideo, setIsProcessingVideo] = useState(false)
  const [videoSaved, setVideoSaved] = useState(false)
  
  // Estados dos thumbnails gerados
  const [generatedThumbnails, setGeneratedThumbnails] = useState<GeneratedThumbnail[]>([])
  const [selectedThumbnail, setSelectedThumbnail] = useState<string | null>(null)
  const [isGeneratingThumbnails, setIsGeneratingThumbnails] = useState(false)
  const [customThumbnailUrl, setCustomThumbnailUrl] = useState('')
  const [isUploadingCustomThumbnail, setIsUploadingCustomThumbnail] = useState(false)
  
  // Estados dos frames
  const [frameUrls, setFrameUrls] = useState<string[]>([''])
  const [isUploadingFrames, setIsUploadingFrames] = useState(false)
  
  const { toast } = useToast()

  if (!project) return null

  // Função para processar vídeo por link
  const handleVideoLinkSubmit = async () => {
    if (!videoUrl.trim()) {
      toast({
        title: 'Erro',
        description: 'URL do vídeo é obrigatória',
        variant: 'destructive'
      })
      return
    }

    setIsProcessingVideo(true)

    try {
      // 1. Salvar vídeo no banco
      console.log('💾 Salvando vídeo no banco...')
      await ProjectService.addVideoUrl(
        project.id, 
        videoUrl.trim(), 
        videoTitle.trim() || `Vídeo ${project.title}`
      )
      
      setVideoSaved(true)
      
      // Notificar que assets foram atualizados
      onAssetUpdate?.()
      
      toast({
        title: 'Vídeo salvo!',
        description: 'Agora vamos gerar os thumbnails...',
      })

      // 2. Gerar thumbnails automaticamente
      setIsGeneratingThumbnails(true)
      
      console.log('🎬 Gerando thumbnails...')
      const videoInfo = ThumbnailService.detectVideoInfo(videoUrl)
      
      if (videoInfo.platform === 'youtube' || videoInfo.platform === 'vimeo') {
        // Para YouTube/Vimeo: um thumbnail de alta qualidade
        const result = await ThumbnailService.generateThumbnail(videoUrl)
        setGeneratedThumbnails([{
          id: '1',
          url: result.thumbnailUrl,
          source: result.source,
          width: result.width,
          height: result.height
        }])
      } else {
        // Para outros vídeos: 5 thumbnails em momentos diferentes
        const results = await ThumbnailService.generateMultipleThumbnails(videoUrl, [1, 3, 5, 8, 12])
        setGeneratedThumbnails(results.map((result, index) => ({
          id: String(index + 1),
          url: result.thumbnailUrl,
          source: result.source,
          width: result.width,
          height: result.height
        })))
      }

      toast({
        title: 'Thumbnails gerados!',
        description: 'Escolha o thumbnail que preferir',
      })

    } catch (error) {
      console.error('Erro processando vídeo:', error)
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Erro ao processar vídeo',
        variant: 'destructive'
      })
      setVideoSaved(false)
    } finally {
      setIsProcessingVideo(false)
      setIsGeneratingThumbnails(false)
    }
  }

  // Função para upload de vídeo por arquivo
  const handleVideoFileUpload = async (files: File[]) => {
    if (files.length === 0) return

    setIsProcessingVideo(true)

    try {
      const file = files[0]
      console.log('📁 Upload de arquivo de vídeo:', file.name)
      
      await ProjectService.uploadVideo(
        project.slug,
        project.id,
        file
      )
      
      setVideoSaved(true)
      
      // Notificar que assets foram atualizados
      onAssetUpdate?.()
      
      toast({
        title: 'Vídeo enviado!',
        description: 'Vídeo salvo com sucesso',
      })

    } catch (error) {
      console.error('Erro no upload do vídeo:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao fazer upload do vídeo',
        variant: 'destructive'
      })
    } finally {
      setIsProcessingVideo(false)
    }
  }

  // Função para selecionar thumbnail
  const handleThumbnailSelect = async (thumbnail: GeneratedThumbnail) => {
    try {
      console.log('🖼️ Salvando thumbnail selecionado...')
      
      await ProjectService.addThumbnailUrl(
        project.id,
        thumbnail.url,
        `Thumbnail ${thumbnail.source} - ${project.title}`
      )
      
      setSelectedThumbnail(thumbnail.id)
      
      // Notificar que assets foram atualizados
      onAssetUpdate?.()
      
      toast({
        title: 'Thumbnail salvo!',
        description: 'Thumbnail adicionado ao projeto',
      })

    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao salvar thumbnail',
        variant: 'destructive'
      })
    }
  }

  // Função para adicionar thumbnail customizado por URL
  const handleCustomThumbnailUrl = async () => {
    if (!customThumbnailUrl.trim()) {
      toast({
        title: 'Erro',
        description: 'URL do thumbnail é obrigatória',
        variant: 'destructive'
      })
      return
    }

    try {
      // Validar URL
      new URL(customThumbnailUrl)
    } catch {
      toast({
        title: 'Erro',
        description: 'URL inválida',
        variant: 'destructive'
      })
      return
    }

    setIsUploadingCustomThumbnail(true)

    try {
      console.log('🖼️ Salvando thumbnail customizado...')
      
      await ProjectService.addThumbnailUrl(
        project.id,
        customThumbnailUrl.trim(),
        `Thumbnail customizado - ${project.title}`
      )
      
      setSelectedThumbnail('custom')
      setCustomThumbnailUrl('')
      
      // Notificar que assets foram atualizados
      onAssetUpdate?.()
      
      toast({
        title: 'Thumbnail customizado salvo!',
        description: 'Seu thumbnail foi adicionado ao projeto',
      })

    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao salvar thumbnail customizado',
        variant: 'destructive'
      })
    } finally {
      setIsUploadingCustomThumbnail(false)
    }
  }

  // Função para upload de thumbnail customizado por arquivo
  const handleCustomThumbnailFile = async (files: File[]) => {
    if (files.length === 0) return

    setIsUploadingCustomThumbnail(true)

    try {
      const file = files[0]
      console.log('📁 Upload de thumbnail customizado:', file.name)
      
      await ProjectService.uploadThumbnail(
        project.slug,
        project.id,
        file
      )
      
      setSelectedThumbnail('custom')
      
      // Notificar que assets foram atualizados
      onAssetUpdate?.()
      
      toast({
        title: 'Thumbnail customizado enviado!',
        description: 'Seu thumbnail foi adicionado ao projeto',
      })

    } catch (error) {
      console.error('Erro no upload do thumbnail:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao fazer upload do thumbnail',
        variant: 'destructive'
      })
    } finally {
      setIsUploadingCustomThumbnail(false)
    }
  }

  // Função para adicionar URL de frame
  const addFrameUrl = () => {
    setFrameUrls([...frameUrls, ''])
  }

  // Função para remover URL de frame
  const removeFrameUrl = (index: number) => {
    setFrameUrls(frameUrls.filter((_, i) => i !== index))
  }

  // Função para atualizar URL de frame
  const updateFrameUrl = (index: number, url: string) => {
    const newUrls = [...frameUrls]
    newUrls[index] = url
    setFrameUrls(newUrls)
  }

  // Função para salvar frames
  const handleFramesSave = async () => {
    const validUrls = frameUrls.filter(url => url.trim())
    
    if (validUrls.length === 0) {
      // Se não há frames, finalizar mesmo assim
      handleComplete()
      return
    }

    setIsUploadingFrames(true)

    try {
      for (const url of validUrls) {
        await ProjectService.addFrameUrl(
          project.id,
          url.trim(),
          `Frame - ${project.title}`
        )
      }

      toast({
        title: 'Frames salvos!',
        description: `${validUrls.length} frame(s) adicionado(s) ao projeto`,
      })

      handleComplete()

    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao salvar frames',
        variant: 'destructive'
      })
    } finally {
      setIsUploadingFrames(false)
    }
  }

  // Função para upload de frames por arquivo
  const handleFrameFileUpload = async (files: File[]) => {
    if (files.length === 0) return

    setIsUploadingFrames(true)

    try {
      for (const file of files) {
        await ProjectService.uploadFrame(
          project.slug,
          project.id,
          file
        )
      }

      toast({
        title: 'Frames enviados!',
        description: `${files.length} frame(s) enviado(s) com sucesso`,
      })

      handleComplete()

    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao enviar frames',
        variant: 'destructive'
      })
    } finally {
      setIsUploadingFrames(false)
    }
  }

  // Função para finalizar processo
  const handleComplete = () => {
    onUploadComplete?.()
    handleClose()
  }

  // Função para fechar e resetar
  const handleClose = () => {
    setVideoMethod('link')
    setVideoUrl('')
    setVideoTitle('')
    setIsProcessingVideo(false)
    setVideoSaved(false)
    setGeneratedThumbnails([])
    setSelectedThumbnail(null)
    setIsGeneratingThumbnails(false)
    setCustomThumbnailUrl('')
    setIsUploadingCustomThumbnail(false)
    setFrameUrls([''])
    setIsUploadingFrames(false)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-orange-600" />
            Upload de Assets - {project.title}
          </DialogTitle>
          <DialogDescription>
            Fluxo simplificado: adicione o vídeo, escolha o thumbnail e adicione frames opcionais
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* ETAPA 1: VÍDEO PRINCIPAL */}
          <Card className={videoSaved ? "border-green-200 bg-green-50" : ""}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Video className="h-5 w-5" />
                1. Vídeo Principal
                {videoSaved && <Badge className="bg-green-600">✓ Concluído</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!videoSaved ? (
                <>
                  {/* Escolha do método */}
                  <RadioGroup 
                    value={videoMethod} 
                    onValueChange={(value: 'upload' | 'link') => setVideoMethod(value)}
                    className="flex gap-6"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="link" id="link" />
                      <Label htmlFor="link">Link externo (YouTube, Vimeo, etc.)</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="upload" id="upload" />
                      <Label htmlFor="upload">Upload de arquivo (max 50MB)</Label>
                    </div>
                  </RadioGroup>

                  {/* Link externo */}
                  {videoMethod === 'link' && (
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="video-url">URL do Vídeo *</Label>
                        <Input
                          id="video-url"
                          placeholder="https://vimeo.com/123456789"
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleVideoLinkSubmit()}
                        />
                      </div>
                      <div>
                        <Label htmlFor="video-title">Título (opcional)</Label>
                        <Input
                          id="video-title"
                          placeholder="Nome do vídeo"
                          value={videoTitle}
                          onChange={(e) => setVideoTitle(e.target.value)}
                        />
                      </div>
                      <Button 
                        onClick={handleVideoLinkSubmit}
                        disabled={!videoUrl.trim() || isProcessingVideo}
                        className="w-full"
                      >
                        {isProcessingVideo ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Processando...
                          </>
                        ) : (
                          <>
                            <Link className="h-4 w-4 mr-2" />
                            Enviar Link e Gerar Thumbnails
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {/* Upload de arquivo */}
                  {videoMethod === 'upload' && (
                    <div>
                      <SimpleFileUpload
                        acceptedTypes="video"
                        maxFiles={1}
                        maxFileSize={50 * 1024 * 1024} // 50MB
                        onUploadComplete={handleVideoFileUpload}
                        disabled={isProcessingVideo}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-4">
                  <Check className="h-12 w-12 text-green-600 mx-auto mb-2" />
                  <p className="text-green-800 font-medium">Vídeo principal salvo com sucesso!</p>
                  <p className="text-green-600 text-sm">
                    {videoMethod === 'link' ? `URL: ${videoUrl}` : 'Arquivo enviado'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ETAPA 2: THUMBNAILS */}
          {videoSaved && (
            <Card className={selectedThumbnail ? "border-green-200 bg-green-50" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image className="h-5 w-5" />
                  2. Escolher Thumbnail
                  {selectedThumbnail && <Badge className="bg-green-600">✓ Concluído</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Thumbnails gerados automaticamente (só para links) */}
                {videoMethod === 'link' && (
                  <>
                    {isGeneratingThumbnails ? (
                      <div className="text-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                        <p>Gerando thumbnails automáticos...</p>
                      </div>
                    ) : generatedThumbnails.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                    {generatedThumbnails.map((thumbnail) => (
                      <div 
                        key={thumbnail.id}
                        className={`border rounded-lg overflow-hidden cursor-pointer transition-all ${
                          selectedThumbnail === thumbnail.id 
                            ? 'border-green-500 ring-2 ring-green-200' 
                            : 'border-gray-200 hover:border-orange-300'
                        }`}
                        onClick={() => handleThumbnailSelect(thumbnail)}
                      >
                        <div className="aspect-video bg-gray-100 relative">
                          <img
                            src={thumbnail.url}
                            alt={`Thumbnail ${thumbnail.id}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement
                              // Se for Vimeo e falhar, tentar URLs alternativos
                              if (thumbnail.source === 'vimeo' && thumbnail.url.includes('1280x720')) {
                                const videoId = thumbnail.url.match(/video\/(\d+)_/)?.[1]
                                if (videoId) {
                                  target.src = `https://i.vimeocdn.com/video/${videoId}_640x360.jpg`
                                  return
                                }
                              }
                              // Fallback genérico: esconder imagem quebrada
                              target.style.display = 'none'
                              const parent = target.parentElement
                              if (parent) {
                                parent.innerHTML = `
                                  <div class="w-full h-full flex items-center justify-center bg-gray-100">
                                    <div class="text-center text-gray-400">
                                      <div class="w-12 h-12 mx-auto mb-2 rounded bg-gray-200 flex items-center justify-center">
                                        📷
                                      </div>
                                      <p class="text-xs">Thumbnail indisponível</p>
                                    </div>
                                  </div>
                                `
                              }
                            }}
                          />
                          {selectedThumbnail === thumbnail.id && (
                            <div className="absolute inset-0 bg-green-500 bg-opacity-20 flex items-center justify-center">
                              <Check className="h-8 w-8 text-green-600" />
                            </div>
                          )}
                          <Badge className="absolute top-2 left-2 bg-black bg-opacity-75 text-white">
                            {thumbnail.source.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="p-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">
                              {generatedThumbnails.length > 1 
                                ? `${[1, 3, 5, 8, 12][parseInt(thumbnail.id) - 1]}s`
                                : 'Thumb'
                              }
                            </span>
                            {thumbnail.width && thumbnail.height && (
                              <span className="text-xs text-gray-500">
                                {thumbnail.width}×{thumbnail.height}
                              </span>
                            )}
                          </div>
                          <Button
                            size="sm"
                            variant={selectedThumbnail === thumbnail.id ? "default" : "outline"}
                            className="w-full mt-2"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleThumbnailSelect(thumbnail)
                            }}
                          >
                            {selectedThumbnail === thumbnail.id ? 'Selecionado' : 'Usar Este'}
                          </Button>
                        </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Image className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                      <p>Nenhum thumbnail foi gerado ainda</p>
                    </div>
                  )}
                  </>
                )}

                {/* Seção de Thumbnail Customizado */}
                <div className={`${videoMethod === 'link' && generatedThumbnails.length > 0 ? 'mt-6 pt-6 border-t' : ''}`}>
                  <h4 className="text-sm font-medium mb-4 flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Ou use seu próprio thumbnail
                  </h4>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Upload de arquivo */}
                    <div>
                      <Label className="text-sm mb-2 block">Upload de imagem</Label>
                      <SimpleFileUpload
                        acceptedTypes="image"
                        maxFiles={1}
                        maxFileSize={10 * 1024 * 1024} // 10MB
                        onUploadComplete={handleCustomThumbnailFile}
                        disabled={isUploadingCustomThumbnail}
                      />
                      {selectedThumbnail === 'custom' && (
                        <div className="mt-2">
                          <Badge className="bg-green-600">✓ Thumbnail customizado salvo</Badge>
                        </div>
                      )}
                    </div>

                    {/* URL de imagem */}
                    <div>
                      <Label className="text-sm mb-2 block">URL da imagem</Label>
                      <div className="space-y-2">
                        <Input
                          placeholder="https://exemplo.com/meu-thumbnail.jpg"
                          value={customThumbnailUrl}
                          onChange={(e) => setCustomThumbnailUrl(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleCustomThumbnailUrl()}
                        />
                        <Button
                          onClick={handleCustomThumbnailUrl}
                          disabled={!customThumbnailUrl.trim() || isUploadingCustomThumbnail}
                          size="sm"
                          className="w-full"
                        >
                          {isUploadingCustomThumbnail ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Salvando...
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-2" />
                              Usar Esta Imagem
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ETAPA 3: FRAMES OPCIONAIS */}
          {videoSaved && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image className="h-5 w-5" />
                  3. Frames Adicionais (Opcional)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Upload de arquivos */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">Upload de Imagens</Label>
                  <SimpleFileUpload
                    acceptedTypes="image"
                    maxFiles={10}
                    maxFileSize={15 * 1024 * 1024} // 15MB
                    onUploadComplete={handleFrameFileUpload}
                    disabled={isUploadingFrames}
                  />
                </div>

                {/* Ou URLs */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">ou</span>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium mb-2 block">URLs de Imagens</Label>
                  <div className="space-y-2">
                    {frameUrls.map((url, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          placeholder="https://exemplo.com/frame.jpg"
                          value={url}
                          onChange={(e) => updateFrameUrl(index, e.target.value)}
                        />
                        {frameUrls.length > 1 && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => removeFrameUrl(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={addFrameUrl}
                      className="w-full"
                    >
                      + Adicionar mais uma URL
                    </Button>
                  </div>
                </div>

                <Button 
                  onClick={handleFramesSave}
                  disabled={isUploadingFrames}
                  className="w-full"
                  size="lg"
                >
                  {isUploadingFrames ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Finalizar Upload de Assets
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Footer com status */}
        <div className="flex justify-between items-center pt-4 border-t mt-6">
          <div className="text-sm text-gray-600">
            {videoSaved && (
              <Badge variant="outline" className="mr-2">
                ✅ Vídeo salvo
              </Badge>
            )}
            {selectedThumbnail && (
              <Badge variant="outline" className="mr-2">
                ✅ {selectedThumbnail === 'custom' ? 'Thumbnail customizado' : 'Thumbnail escolhido'}
              </Badge>
            )}
          </div>
          <Button variant="outline" onClick={handleClose}>
            {videoSaved ? 'Concluído' : 'Cancelar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}