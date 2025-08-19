import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Save, Eye, EyeOff, Upload, RefreshCw } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useHeroSettings, updateSiteSetting } from '@/hooks/useSiteSettings'

export const HeroSettingsManager = () => {
  const { videoSettings, contentSettings, loading } = useHeroSettings()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)

  // Estados para configurações de vídeo
  const [videoConfig, setVideoConfig] = useState({
    src: '',
    poster: '',
    fallbackImage: '',
    enabled: true
  })

  // Estados para configurações de conteúdo
  const [contentConfig, setContentConfig] = useState({
    title: '',
    subtitle: '',
    logo: '',
    buttons: {
      primary: '',
      secondary: ''
    }
  })

  // Carregar configurações quando disponíveis
  useEffect(() => {
    if (videoSettings) {
      setVideoConfig(videoSettings)
    }
    if (contentSettings) {
      setContentConfig(contentSettings)
    }
  }, [videoSettings, contentSettings])

  // Salvar configurações de vídeo
  const handleSaveVideoSettings = async () => {
    setSaving(true)
    try {
      await updateSiteSetting('hero_video', videoConfig)
      toast({
        title: 'Sucesso!',
        description: 'Configurações de vídeo salvas com sucesso',
      })
    } catch (error) {
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Erro ao salvar configurações',
        variant: 'destructive'
      })
    } finally {
      setSaving(false)
    }
  }

  // Salvar configurações de conteúdo
  const handleSaveContentSettings = async () => {
    setSaving(true)
    try {
      await updateSiteSetting('hero_content', contentConfig)
      toast({
        title: 'Sucesso!',
        description: 'Configurações de conteúdo salvas com sucesso',
      })
    } catch (error) {
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Erro ao salvar configurações',
        variant: 'destructive'
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Carregando configurações...</span>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Configurações da Hero Section
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="video" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="video">Vídeo de Fundo</TabsTrigger>
              <TabsTrigger value="content">Conteúdo</TabsTrigger>
            </TabsList>

            {/* Configurações de Vídeo */}
            <TabsContent value="video" className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="video-enabled">Vídeo Habilitado</Label>
                    <p className="text-sm text-muted-foreground">
                      Ativar/desativar o vídeo de fundo
                    </p>
                  </div>
                  <Switch
                    id="video-enabled"
                    checked={videoConfig.enabled}
                    onCheckedChange={(checked) => 
                      setVideoConfig(prev => ({ ...prev, enabled: checked }))
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="video-src">URL do Vídeo *</Label>
                  <Input
                    id="video-src"
                    value={videoConfig.src}
                    onChange={(e) => 
                      setVideoConfig(prev => ({ ...prev, src: e.target.value }))
                    }
                    placeholder="https://exemplo.com/video.mp4"
                    disabled={!videoConfig.enabled}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    URL do arquivo de vídeo (MP4 recomendado)
                  </p>
                </div>

                <div>
                  <Label htmlFor="video-poster">URL do Poster</Label>
                  <Input
                    id="video-poster"
                    value={videoConfig.poster}
                    onChange={(e) => 
                      setVideoConfig(prev => ({ ...prev, poster: e.target.value }))
                    }
                    placeholder="https://exemplo.com/poster.jpg"
                    disabled={!videoConfig.enabled}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Imagem exibida antes do vídeo carregar
                  </p>
                </div>

                <div>
                  <Label htmlFor="video-fallback">URL da Imagem de Fallback</Label>
                  <Input
                    id="video-fallback"
                    value={videoConfig.fallbackImage}
                    onChange={(e) => 
                      setVideoConfig(prev => ({ ...prev, fallbackImage: e.target.value }))
                    }
                    placeholder="https://exemplo.com/fallback.jpg"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Imagem de backup caso o vídeo falhe ou esteja desabilitado
                  </p>
                </div>

                {/* Preview do vídeo */}
                {videoConfig.enabled && videoConfig.src && (
                  <div className="border rounded-lg p-4">
                    <Label>Preview do Vídeo</Label>
                    <div className="mt-2 aspect-video bg-black rounded overflow-hidden">
                      <video
                        src={videoConfig.src}
                        poster={videoConfig.poster}
                        controls
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}

                <Button 
                  onClick={handleSaveVideoSettings} 
                  disabled={saving}
                  className="w-full"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar Configurações de Vídeo
                    </>
                  )}
                </Button>
              </div>
            </TabsContent>

            {/* Configurações de Conteúdo */}
            <TabsContent value="content" className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="content-logo">URL do Logo</Label>
                  <Input
                    id="content-logo"
                    value={contentConfig.logo}
                    onChange={(e) => 
                      setContentConfig(prev => ({ ...prev, logo: e.target.value }))
                    }
                    placeholder="/logo.svg"
                  />
                </div>

                <div>
                  <Label htmlFor="content-subtitle">Subtítulo</Label>
                  <Input
                    id="content-subtitle"
                    value={contentConfig.subtitle}
                    onChange={(e) => 
                      setContentConfig(prev => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder="Fazemos vídeos bons ficarem extraordinários"
                  />
                </div>

                <div>
                  <Label htmlFor="content-title">Título Principal</Label>
                  <Textarea
                    id="content-title"
                    value={contentConfig.title}
                    onChange={(e) => 
                      setContentConfig(prev => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="O futuro da produção audiovisual chegou..."
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Palavras como "produção", "audiovisual", "storytelling" e "premiado" serão destacadas automaticamente
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="button-primary">Botão Primário</Label>
                    <Input
                      id="button-primary"
                      value={contentConfig.buttons.primary}
                      onChange={(e) => 
                        setContentConfig(prev => ({ 
                          ...prev, 
                          buttons: { ...prev.buttons, primary: e.target.value }
                        }))
                      }
                      placeholder="Orçamento"
                    />
                  </div>

                  <div>
                    <Label htmlFor="button-secondary">Botão Secundário</Label>
                    <Input
                      id="button-secondary"
                      value={contentConfig.buttons.secondary}
                      onChange={(e) => 
                        setContentConfig(prev => ({ 
                          ...prev, 
                          buttons: { ...prev.buttons, secondary: e.target.value }
                        }))
                      }
                      placeholder="Portfólio"
                    />
                  </div>
                </div>

                <Button 
                  onClick={handleSaveContentSettings} 
                  disabled={saving}
                  className="w-full"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar Configurações de Conteúdo
                    </>
                  )}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Dicas de uso */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">💡 Dicas de Uso</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p><strong>Vídeo:</strong> Use arquivos MP4 com resolução mínima de 1920x1080 e máximo 10MB</p>
          <p><strong>Poster:</strong> Imagem JPG/PNG que aparece antes do vídeo carregar</p>
          <p><strong>Fallback:</strong> Imagem de backup caso o vídeo não funcione</p>
          <p><strong>Hospedagem:</strong> Recomendamos usar CDN ou Supabase Storage para melhor performance</p>
        </CardContent>
      </Card>
    </div>
  )
}