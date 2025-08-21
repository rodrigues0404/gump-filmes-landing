import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Loader2, 
  Download, 
  Image, 
  Video, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Sparkles,
  Youtube,
  Play
} from 'lucide-react'
import { ThumbnailService } from '@/services/thumbnailService'
import { useToast } from '@/hooks/use-toast'

interface ThumbnailResult {
  thumbnailUrl: string
  width?: number
  height?: number
  source: 'youtube' | 'vimeo' | 'wistia' | 'ffmpeg' | 'manual'
}

interface AutoThumbnailGeneratorProps {
  videoUrl: string
  onThumbnailGenerated: (thumbnailUrl: string, source: string) => void
}

export const AutoThumbnailGenerator = ({ 
  videoUrl, 
  onThumbnailGenerated 
}: AutoThumbnailGeneratorProps) => {
  const [isGenerating, setIsGenerating] = useState(false)
  const [timeInSeconds, setTimeInSeconds] = useState(2)
  const [generatedThumbnails, setGeneratedThumbnails] = useState<ThumbnailResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  // Detectar plataforma do vídeo
  const videoInfo = ThumbnailService.detectVideoInfo(videoUrl)

  const generateSingleThumbnail = async () => {
    if (!videoUrl.trim()) {
      toast({
        title: 'Erro',
        description: 'URL do vídeo é obrigatória',
        variant: 'destructive'
      })
      return
    }

    setIsGenerating(true)
    setError(null)

    try {
      console.log('🎬 Iniciando geração de thumbnail para:', videoUrl)
      
      const result = await ThumbnailService.generateThumbnail(videoUrl, timeInSeconds)
      
      setGeneratedThumbnails([result])
      
      toast({
        title: 'Thumbnail gerado!',
        description: `Thumbnail criado via ${result.source.toUpperCase()}`,
      })
      
      // Notificar componente pai
      onThumbnailGenerated(result.thumbnailUrl, result.source)
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
      setError(errorMessage)
      
      toast({
        title: 'Erro ao gerar thumbnail',
        description: errorMessage,
        variant: 'destructive'
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const generateMultipleThumbnails = async () => {
    if (!videoUrl.trim()) {
      toast({
        title: 'Erro',
        description: 'URL do vídeo é obrigatória',
        variant: 'destructive'
      })
      return
    }

    setIsGenerating(true)
    setError(null)

    try {
      console.log('🎬 Iniciando geração de múltiplos thumbnails para:', videoUrl)
      
      const timePoints = [1, 5, 10, 15] // segundos
      const results = await ThumbnailService.generateMultipleThumbnails(videoUrl, timePoints)
      
      if (results.length > 0) {
        setGeneratedThumbnails(results)
        
        toast({
          title: 'Thumbnails gerados!',
          description: `${results.length} thumbnails criados com sucesso`,
        })
      } else {
        throw new Error('Nenhum thumbnail pôde ser gerado')
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
      setError(errorMessage)
      
      toast({
        title: 'Erro ao gerar thumbnails',
        description: errorMessage,
        variant: 'destructive'
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const selectThumbnail = (thumbnail: ThumbnailResult) => {
    onThumbnailGenerated(thumbnail.thumbnailUrl, thumbnail.source)
    
    toast({
      title: 'Thumbnail selecionado!',
      description: 'Thumbnail adicionado ao projeto',
    })
  }

  const downloadThumbnail = async (thumbnailUrl: string, index: number) => {
    try {
      const response = await fetch(thumbnailUrl)
      const blob = await response.blob()
      
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `thumbnail-${index + 1}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
      
      toast({
        title: 'Download iniciado',
        description: 'Thumbnail baixado com sucesso',
      })
    } catch (error) {
      toast({
        title: 'Erro no download',
        description: 'Não foi possível baixar o thumbnail',
        variant: 'destructive'
      })
    }
  }

  const getPlatformIcon = () => {
    switch (videoInfo.platform) {
      case 'youtube':
        return <Youtube className="h-4 w-4 text-red-600" />
      case 'vimeo':
        return <Play className="h-4 w-4 text-blue-600" />
      case 'wistia':
        return <Video className="h-4 w-4 text-purple-600" />
      default:
        return <Video className="h-4 w-4 text-gray-600" />
    }
  }

  const getPlatformBadgeColor = () => {
    switch (videoInfo.platform) {
      case 'youtube':
        return 'bg-red-100 text-red-800'
      case 'vimeo':
        return 'bg-blue-100 text-blue-800'
      case 'wistia':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <Card className="border-orange-200">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Sparkles className="h-5 w-5 text-orange-600" />
          <span>Gerador Automático de Thumbnail</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Informações do vídeo */}
        <div className="flex items-center space-x-2">
          {getPlatformIcon()}
          <Badge className={getPlatformBadgeColor()}>
            {videoInfo.platform === 'unknown' ? 'Vídeo Genérico' : videoInfo.platform.toUpperCase()}
          </Badge>
          {videoInfo.videoId && (
            <span className="text-sm text-gray-500">ID: {videoInfo.videoId}</span>
          )}
        </div>

        {/* Configurações para FFmpeg */}
        {(videoInfo.platform === 'unknown' || videoInfo.platform === 'wistia') && (
          <div className="space-y-2">
            <Label htmlFor="timeInSeconds">Capturar thumbnail em (segundos):</Label>
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <Input
                id="timeInSeconds"
                type="number"
                min="0"
                step="0.5"
                value={timeInSeconds}
                onChange={(e) => setTimeInSeconds(Number(e.target.value))}
                className="w-20"
              />
              <span className="text-sm text-gray-500">segundos</span>
            </div>
          </div>
        )}

        {/* Botões de ação */}
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={generateSingleThumbnail}
            disabled={isGenerating}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Image className="h-4 w-4 mr-2" />
                Gerar Thumbnail
              </>
            )}
          </Button>

          {videoInfo.platform === 'unknown' && (
            <Button
              onClick={generateMultipleThumbnails}
              disabled={isGenerating}
              variant="outline"
              className="border-orange-600 text-orange-600 hover:bg-orange-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Gerando múltiplos...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Gerar Múltiplos (1s, 5s, 10s, 15s)
                </>
              )}
            </Button>
          )}
        </div>

        {/* Erro */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Thumbnails gerados */}
        {generatedThumbnails.length > 0 && (
          <div className="space-y-3">
            <Label>Thumbnails Gerados:</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {generatedThumbnails.map((thumbnail, index) => (
                <div key={index} className="border rounded-lg overflow-hidden">
                  <div className="aspect-video bg-gray-100 relative">
                    <img
                      src={thumbnail.thumbnailUrl}
                      alt={`Thumbnail ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.src = '/placeholder-video.jpg' // fallback
                      }}
                    />
                    <Badge className="absolute top-2 left-2 bg-black bg-opacity-75 text-white">
                      {thumbnail.source.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">
                        Thumbnail {index + 1}
                      </span>
                      {thumbnail.width && thumbnail.height && (
                        <span className="text-xs text-gray-500">
                          {thumbnail.width}×{thumbnail.height}
                        </span>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => selectThumbnail(thumbnail)}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Usar Este
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadThumbnail(thumbnail.thumbnailUrl, index)}
                      >
                        <Download className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Informações adicionais */}
        <div className="text-xs text-gray-500 space-y-1">
          <div className="flex items-center space-x-1">
            <CheckCircle className="h-3 w-3 text-green-600" />
            <span>YouTube e Vimeo: thumbnails instantâneos</span>
          </div>
          <div className="flex items-center space-x-1">
            <Clock className="h-3 w-3 text-orange-600" />
            <span>Outros vídeos: processamento no browser (pode demorar)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}