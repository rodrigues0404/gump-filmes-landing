import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Save, RefreshCw, Settings, Palette, Video, Globe, Mail, Download, Upload, Play, Search } from 'lucide-react'
import { getAllSiteSettings, updateSiteSetting } from '@/hooks/useSiteSettings'
import { SettingsService } from '@/services/settingsService'
import JsonEditor from '@/components/admin/JsonEditor'
import SettingsTest from '@/components/admin/SettingsTest'
import { HeroVideoManager } from '@/components/admin/HeroVideoManager'
import { SEOManager } from '@/components/admin/SEOManager'
import { toast } from 'sonner'

interface SettingGroup {
  key: string
  title: string
  description: string
  icon: React.ReactNode
  settings: SettingItem[]
}

interface SettingItem {
  key: string
  label: string
  description?: string
  type: 'text' | 'textarea' | 'boolean' | 'number' | 'email' | 'url' | 'color' | 'json'
  value: any
  placeholder?: string
  required?: boolean
}

export default function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Definição dos grupos de configurações
  const settingGroups: SettingGroup[] = [
    {
      key: 'general',
      title: 'Configurações Gerais',
      description: 'Informações básicas do site',
      icon: <Globe className="h-4 w-4" />,
      settings: [
        {
          key: 'site_title',
          label: 'Título do Site',
          type: 'text',
          value: settings.site_title || '',
          placeholder: 'Meu Portfólio',
          required: true
        },
        {
          key: 'site_description',
          label: 'Descrição do Site',
          type: 'textarea',
          value: settings.site_description || '',
          placeholder: 'Descrição para SEO e redes sociais'
        },
        {
          key: 'site_keywords',
          label: 'Palavras-chave',
          type: 'text',
          value: settings.site_keywords || '',
          placeholder: 'design, vídeo, motion graphics'
        },
        {
          key: 'site_url',
          label: 'URL do Site',
          type: 'url',
          value: settings.site_url || '',
          placeholder: 'https://meusite.com'
        }
      ]
    },
    {
      key: 'hero',
      title: 'Seção Hero',
      description: 'Configurações da seção principal',
      icon: <Video className="h-4 w-4" />,
      settings: [
        {
          key: 'hero_content',
          label: 'Conteúdo da Hero',
          type: 'json',
          value: settings.hero_content || {
            title: '',
            subtitle: '',
            logo: '',
            buttons: { primary: '', secondary: '' }
          },
          description: 'Configurações de texto e botões da seção hero'
        },
        {
          key: 'hero_video',
          label: 'Configurações de Vídeo',
          type: 'json',
          value: settings.hero_video || {
            src: '',
            poster: '',
            fallbackImage: '',
            enabled: true
          },
          description: 'URLs e configurações do vídeo de fundo'
        }
      ]
    },
    {
      key: 'contact',
      title: 'Informações de Contato',
      description: 'Dados para contato e redes sociais',
      icon: <Mail className="h-4 w-4" />,
      settings: [
        {
          key: 'contact_email',
          label: 'E-mail Principal',
          type: 'email',
          value: settings.contact_email || '',
          placeholder: 'contato@meusite.com'
        },
        {
          key: 'contact_phone',
          label: 'Telefone',
          type: 'text',
          value: settings.contact_phone || '',
          placeholder: '+55 11 99999-9999'
        },
        {
          key: 'contact_whatsapp',
          label: 'WhatsApp',
          type: 'text',
          value: settings.contact_whatsapp || '',
          placeholder: '+5511999999999'
        },
        {
          key: 'social_links',
          label: 'Links das Redes Sociais',
          type: 'json',
          value: settings.social_links || {
            instagram: '',
            linkedin: '',
            behance: '',
            youtube: '',
            vimeo: ''
          },
          description: 'URLs completas das redes sociais'
        }
      ]
    },
    {
      key: 'appearance',
      title: 'Aparência',
      description: 'Cores e estilo visual',
      icon: <Palette className="h-4 w-4" />,
      settings: [
        {
          key: 'primary_color',
          label: 'Cor Primária',
          type: 'color',
          value: settings.primary_color || '#000000'
        },
        {
          key: 'secondary_color',
          label: 'Cor Secundária',
          type: 'color',
          value: settings.secondary_color || '#ffffff'
        },
        {
          key: 'accent_color',
          label: 'Cor de Destaque',
          type: 'color',
          value: settings.accent_color || '#ff0000'
        },
        {
          key: 'dark_mode_enabled',
          label: 'Modo Escuro Habilitado',
          type: 'boolean',
          value: settings.dark_mode_enabled || false
        }
      ]
    },
    {
      key: 'seo',
      title: 'SEO e Analytics',
      description: 'Otimização e rastreamento',
      icon: <Settings className="h-4 w-4" />,
      settings: [
        {
          key: 'google_analytics_id',
          label: 'Google Analytics ID',
          type: 'text',
          value: settings.google_analytics_id || '',
          placeholder: 'G-XXXXXXXXXX'
        },
        {
          key: 'google_tag_manager_id',
          label: 'Google Tag Manager ID',
          type: 'text',
          value: settings.google_tag_manager_id || '',
          placeholder: 'GTM-XXXXXXX'
        },
        {
          key: 'meta_image',
          label: 'Imagem para Redes Sociais',
          type: 'url',
          value: settings.meta_image || '',
          placeholder: 'https://meusite.com/og-image.jpg'
        },
        {
          key: 'robots_txt',
          label: 'Robots.txt',
          type: 'textarea',
          value: settings.robots_txt || 'User-agent: *\nAllow: /'
        }
      ]
    }
  ]

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getAllSiteSettings()
      
      const settingsMap = data?.reduce((acc, item) => {
        acc[item.setting_key] = item.setting_value
        return acc
      }, {} as Record<string, any>) || {}

      setSettings(settingsMap)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar configurações')
    } finally {
      setLoading(false)
    }
  }

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      
      // Salvar todas as configurações alteradas
      await SettingsService.updateSettings(settings)
      toast.success('Configurações salvas com sucesso!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar configurações')
    } finally {
      setSaving(false)
    }
  }

  const handleExport = async () => {
    try {
      const exportData = await SettingsService.exportSettings()
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `site-settings-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Configurações exportadas com sucesso!')
    } catch (err) {
      toast.error('Erro ao exportar configurações')
    }
  }

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const importData = JSON.parse(e.target?.result as string)
        await SettingsService.importSettings(importData)
        await loadSettings()
        toast.success('Configurações importadas com sucesso!')
      } catch (err) {
        toast.error('Erro ao importar configurações')
      }
    }
    reader.readAsText(file)
  }

  const handleInitializeDefaults = async () => {
    try {
      await SettingsService.initializeDefaultSettings()
      await loadSettings()
      toast.success('Configurações padrão inicializadas!')
    } catch (err) {
      toast.error('Erro ao inicializar configurações padrão')
    }
  }

  const renderSettingInput = (setting: SettingItem) => {
    const { key, label, type, value, placeholder, required } = setting

    switch (type) {
      case 'boolean':
        return (
          <div className="flex items-center space-x-2">
            <Switch
              id={key}
              checked={value || false}
              onCheckedChange={(checked) => handleSettingChange(key, checked)}
            />
            <Label htmlFor={key}>{label}</Label>
          </div>
        )

      case 'textarea':
        return (
          <div className="space-y-2">
            <Label htmlFor={key}>{label}</Label>
            <Textarea
              id={key}
              value={value || ''}
              onChange={(e) => handleSettingChange(key, e.target.value)}
              placeholder={placeholder}
              required={required}
              rows={3}
            />
          </div>
        )

      case 'color':
        return (
          <div className="space-y-2">
            <Label htmlFor={key}>{label}</Label>
            <div className="flex items-center space-x-2">
              <Input
                id={key}
                type="color"
                value={value || '#000000'}
                onChange={(e) => handleSettingChange(key, e.target.value)}
                className="w-16 h-10"
              />
              <Input
                value={value || '#000000'}
                onChange={(e) => handleSettingChange(key, e.target.value)}
                placeholder="#000000"
                className="flex-1"
              />
            </div>
          </div>
        )

      case 'json':
        return (
          <JsonEditor
            label={label}
            value={value}
            onChange={(newValue) => handleSettingChange(key, newValue)}
            description={setting.description}
            placeholder={placeholder}
          />
        )

      default:
        return (
          <div className="space-y-2">
            <Label htmlFor={key}>{label}</Label>
            <Input
              id={key}
              type={type}
              value={value || ''}
              onChange={(e) => handleSettingChange(key, e.target.value)}
              placeholder={placeholder}
              required={required}
            />
          </div>
        )
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        
        <Card>
          <CardHeader>
            <CardTitle>Inicializar Configurações</CardTitle>
            <CardDescription>
              Parece que as configurações ainda não foram criadas. Clique no botão abaixo para criar as configurações padrão.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleInitializeDefaults}>
              <Settings className="h-4 w-4 mr-2" />
              Criar Configurações Padrão
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Configurações do Site</h1>
          <p className="text-muted-foreground">
            Gerencie as configurações gerais do seu site
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={handleExport}
            size="sm"
          >
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          
          <div className="relative">
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Button variant="outline" size="sm">
              <Upload className="h-4 w-4 mr-2" />
              Importar
            </Button>
          </div>

          <Button
            variant="outline"
            onClick={loadSettings}
            disabled={loading}
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Recarregar
          </Button>
          
          <Button
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Salvar Alterações
          </Button>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-8">
          {settingGroups.filter(group => group.key !== 'seo').map((group) => (
            <TabsTrigger key={group.key} value={group.key} className="flex items-center space-x-2">
              {group.icon}
              <span className="hidden sm:inline">{group.title}</span>
            </TabsTrigger>
          ))}
          <TabsTrigger value="seo-advanced" className="flex items-center space-x-2">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">SEO Pro</span>
          </TabsTrigger>
          <TabsTrigger value="hero-videos" className="flex items-center space-x-2">
            <Play className="h-4 w-4" />
            <span className="hidden sm:inline">Hero Videos</span>
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Teste</span>
          </TabsTrigger>
        </TabsList>

        {settingGroups.map((group) => (
          <TabsContent key={group.key} value={group.key}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  {group.icon}
                  <span>{group.title}</span>
                </CardTitle>
                <CardDescription>{group.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {group.settings.map((setting, index) => (
                  <div key={setting.key}>
                    {renderSettingInput(setting)}
                    {setting.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {setting.description}
                      </p>
                    )}
                    {index < group.settings.length - 1 && <Separator />}
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        ))}

        <TabsContent value="seo-advanced">
          <SEOManager />
        </TabsContent>

        <TabsContent value="hero-videos">
          <HeroVideoManager />
        </TabsContent>

        <TabsContent value="test">
          <SettingsTest />
        </TabsContent>
      </Tabs>
    </div>
  )
}