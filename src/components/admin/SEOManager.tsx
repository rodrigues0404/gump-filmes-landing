import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { useSEOSettings } from '@/hooks/useSEOSettings'
import { Search, Globe, BarChart3, Shield, AlertTriangle, CheckCircle } from 'lucide-react'

export const SEOManager = () => {
  const { seoSettings, staticConfig, loading, error, updateSEOSetting } = useSEOSettings()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    keywords: '',
    og_image: '',
    google_analytics_id: '',
    google_tag_manager_id: '',
    facebook_pixel_id: ''
  })
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  useEffect(() => {
    if (!loading && seoSettings) {
      setFormData({
        title: seoSettings.title || '',
        description: seoSettings.description || '',
        keywords: seoSettings.keywords || '',
        og_image: seoSettings.og_image || '',
        google_analytics_id: seoSettings.google_analytics_id || '',
        google_tag_manager_id: seoSettings.google_tag_manager_id || '',
        facebook_pixel_id: seoSettings.facebook_pixel_id || ''
      })
    }
  }, [
    loading,
    seoSettings.title,
    seoSettings.description, 
    seoSettings.keywords,
    seoSettings.og_image,
    seoSettings.google_analytics_id,
    seoSettings.google_tag_manager_id,
    seoSettings.facebook_pixel_id
  ])

  const handleInputChange = useCallback((field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }, [])

  const handleSave = useCallback(async (field: string) => {
    try {
      setIsSaving(true)
      await updateSEOSetting(field, formData[field as keyof typeof formData])
      setSaveMessage(`${field} atualizado com sucesso!`)
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (err) {
      setSaveMessage(`Erro ao salvar ${field}: ${err}`)
    } finally {
      setIsSaving(false)
    }
  }, [formData, updateSEOSetting])

  const handleSaveAll = useCallback(async () => {
    try {
      setIsSaving(true)
      const fields = ['title', 'description', 'keywords', 'og_image', 'google_analytics_id', 'google_tag_manager_id', 'facebook_pixel_id']
      
      for (const field of fields) {
        await updateSEOSetting(field, formData[field as keyof typeof formData])
      }
      
      setSaveMessage('Todas as configurações SEO atualizadas!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (err) {
      setSaveMessage(`Erro ao salvar: ${err}`)
    } finally {
      setIsSaving(false)
    }
  }, [formData, updateSEOSetting])

  if (loading) return (
    <div className="flex items-center justify-center p-8">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
        <p>Carregando configurações SEO...</p>
      </div>
    </div>
  )

  if (error) return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Erro ao carregar configurações SEO: {error}
        </AlertDescription>
      </Alert>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Gerenciamento SEO</h2>
          <p className="text-muted-foreground">Configure as meta tags e tracking do site</p>
        </div>
        <Badge variant="outline" className="gap-2">
          <Globe className="w-4 h-4" />
          SEO Ativo
        </Badge>
      </div>

      {saveMessage && (
        <Alert className={saveMessage.includes('Erro') ? 'border-red-500' : 'border-green-500'}>
          <AlertDescription>{saveMessage}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="basic" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic" className="gap-2">
            <Search className="w-4 h-4" />
            Básico
          </TabsTrigger>
          <TabsTrigger value="social" className="gap-2">
            <Globe className="w-4 h-4" />
            Social
          </TabsTrigger>
          <TabsTrigger value="tracking" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            Tracking
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="w-4 h-4" />
            Segurança
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Meta Tags Básicas</CardTitle>
              <CardDescription>Configurações fundamentais para SEO</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título da Página</Label>
                <Input
                  id="title"
                  value={formData.title || ''}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Gump Filmes - Produtora Audiovisual"
                  maxLength={60}
                />
                <p className="text-sm text-muted-foreground">
                  {formData.title?.length || 0}/60 caracteres (recomendado: 50-60)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description || ''}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Produtora audiovisual especializada em vídeos comerciais..."
                  maxLength={160}
                  rows={3}
                />
                <p className="text-sm text-muted-foreground">
                  {formData.description?.length || 0}/160 caracteres (recomendado: 150-160)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="keywords">Palavras-chave</Label>
                <Input
                  id="keywords"
                  value={formData.keywords || ''}
                  onChange={(e) => handleInputChange('keywords', e.target.value)}
                  placeholder="produtora audiovisual, vídeos comerciais, storytelling"
                />
                <p className="text-sm text-muted-foreground">
                  Separe por vírgulas. Foque em 5-10 palavras-chave principais.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="social" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Open Graph & Social Media</CardTitle>
              <CardDescription>Como o site aparece ao ser compartilhado</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="og_image">Imagem Open Graph</Label>
                <Input
                  id="og_image"
                  value={formData.og_image || ''}
                  onChange={(e) => handleInputChange('og_image', e.target.value)}
                  placeholder="/og-image.png"
                />
                <p className="text-sm text-muted-foreground">
                  Recomendado: 1200x630px (Facebook, LinkedIn, Twitter)
                </p>
              </div>

              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Preview Social:</strong> "{formData.title}" será exibido como título, 
                  com a descrição "{formData.description?.substring(0, 50)}..." 
                  e a imagem configurada acima.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tracking" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tracking & Analytics</CardTitle>
              <CardDescription>Configuração de ferramentas de rastreamento e análise</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="ga_id">Google Analytics ID</Label>
                <Input
                  id="ga_id"
                  value={formData.google_analytics_id || ''}
                  onChange={(e) => handleInputChange('google_analytics_id', e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                />
                <p className="text-sm text-muted-foreground">
                  Para análise de tráfego e comportamento dos usuários
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gtm_id">Google Tag Manager ID</Label>
                <Input
                  id="gtm_id"
                  value={formData.google_tag_manager_id || ''}
                  onChange={(e) => handleInputChange('google_tag_manager_id', e.target.value)}
                  placeholder="GTM-XXXXXXX"
                />
                <p className="text-sm text-muted-foreground">
                  Para gerenciamento avançado de tags e eventos
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fb_pixel_id">Facebook Pixel ID</Label>
                <Input
                  id="fb_pixel_id"
                  value={formData.facebook_pixel_id || ''}
                  onChange={(e) => handleInputChange('facebook_pixel_id', e.target.value)}
                  placeholder="1234567890123456"
                />
                <p className="text-sm text-muted-foreground">
                  Para tracking de conversões e remarketing no Facebook/Instagram
                </p>
              </div>

              <Alert>
                <BarChart3 className="h-4 w-4" />
                <AlertDescription>
                  <strong>Tracking Automático:</strong> Todos os códigos serão carregados automaticamente quando salvos.
                  <br />• Google Analytics: Teste em tempo real
                  <br />• Facebook Pixel: Verifique no Events Manager
                  <br />• Tag Manager: Configure eventos personalizados
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações de Segurança (Somente Leitura)</CardTitle>
              <CardDescription>Configurações críticas gerenciadas pelo sistema</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  <strong>Proteção:</strong> Configurações críticas como robots.txt, 
                  canonical URLs e estrutura do sitemap são gerenciadas automaticamente 
                  para prevenir problemas de SEO.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>URL Canônica</Label>
                  <p className="text-sm text-muted-foreground">{staticConfig.baseUrl}</p>
                </div>
                <div>
                  <Label>Idioma</Label>
                  <p className="text-sm text-muted-foreground">{staticConfig.language}</p>
                </div>
                <div>
                  <Label>País/Região</Label>
                  <p className="text-sm text-muted-foreground">{staticConfig.country} - {staticConfig.region}</p>
                </div>
                <div>
                  <Label>Sitemap</Label>
                  <p className="text-sm text-muted-foreground">{staticConfig.baseUrl}/sitemap.xml</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex gap-4">
        <Button onClick={handleSaveAll} disabled={isSaving} className="flex-1">
          {isSaving ? 'Salvando...' : 'Salvar Todas as Configurações'}
        </Button>
        <Button variant="outline" asChild>
          <a href="https://search.google.com/test/rich-results" target="_blank" rel="noopener">
            Testar Rich Snippets
          </a>
        </Button>
      </div>
    </div>
  )
}