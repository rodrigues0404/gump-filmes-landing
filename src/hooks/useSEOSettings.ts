import { useState, useEffect, useMemo, useCallback } from 'react'
import { SettingsService } from '@/services/settingsService'

interface SEOSettings {
  // Dinâmico (Admin pode alterar)
  title: string
  description: string
  keywords: string
  og_image: string
  google_analytics_id: string
  google_tag_manager_id: string
  facebook_pixel_id: string
  
  // Estático (Hardcoded por segurança)
  canonical_url: string
  site_language: string
  site_country: string
  robots_content: string
}

interface StaticSEOConfig {
  baseUrl: string
  language: string
  country: string
  region: string
  robotsRules: {
    allow: string[]
    disallow: string[]
  }
}

// Configurações estáticas (não alterar via admin)
const STATIC_CONFIG: StaticSEOConfig = {
  baseUrl: 'https://gumpfilmes.com.br',
  language: 'pt-BR',
  country: 'BR',
  region: 'BR-RJ',
  robotsRules: {
    allow: ['/', '/portfolio/', '/orcamento/'],
    disallow: ['/admin/', '/test/', '/*?debug=*', '/*?utm_*']
  }
}

export const useSEOSettings = () => {
  const [dynamicSettings, setDynamicSettings] = useState<Partial<SEOSettings>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Configurações padrão dinâmicas
  const defaultDynamicSettings = {
    title: 'Gump Filmes - Produtora Audiovisual | Vídeos Comerciais & Institucionais',
    description: 'Produtora audiovisual especializada em vídeos comerciais, institucionais e criativos. Criatividade potencializada por IA encontra storytelling premiado. Orçamento gratuito!',
    keywords: 'produtora audiovisual, vídeos comerciais, vídeos institucionais, storytelling, produção de vídeo, IA, criatividade, marketing digital, São Paulo',
    og_image: '/og-image.png',
    google_analytics_id: '',
    google_tag_manager_id: '',
    facebook_pixel_id: ''
  }

  useEffect(() => {
    const fetchSEOSettings = async () => {
      try {
        setLoading(true)
        const settings = await SettingsService.getSettings([
          'seo_title',
          'seo_description', 
          'seo_keywords',
          'seo_og_image',
          'google_analytics_id',
          'google_tag_manager_id',
          'facebook_pixel_id'
        ])
        // Mapear os campos para o formato correto
        const mappedSettings = {
          seo_title: settings.seo_title,
          seo_description: settings.seo_description, 
          seo_keywords: settings.seo_keywords,
          seo_og_image: settings.seo_og_image,
          google_analytics_id: settings.google_analytics_id,
          google_tag_manager_id: settings.google_tag_manager_id,
          facebook_pixel_id: settings.facebook_pixel_id
        }
        setDynamicSettings(mappedSettings)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar configurações SEO')
        console.warn('Usando configurações SEO padrão:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchSEOSettings()
  }, [])

  // Combinar configurações dinâmicas + estáticas (memoized para evitar loops)
  const combinedSettings: SEOSettings = useMemo(() => ({
    // Dinâmico (do banco ou padrão)
    title: dynamicSettings.seo_title || defaultDynamicSettings.title,
    description: dynamicSettings.seo_description || defaultDynamicSettings.description,
    keywords: dynamicSettings.seo_keywords || defaultDynamicSettings.keywords,
    og_image: dynamicSettings.seo_og_image || defaultDynamicSettings.og_image,
    google_analytics_id: dynamicSettings.google_analytics_id || '',
    google_tag_manager_id: dynamicSettings.google_tag_manager_id || '',
    facebook_pixel_id: dynamicSettings.facebook_pixel_id || '',
    
    // Estático (nunca muda)
    canonical_url: STATIC_CONFIG.baseUrl,
    site_language: STATIC_CONFIG.language,
    site_country: STATIC_CONFIG.country,
    robots_content: `User-agent: *\nAllow: ${STATIC_CONFIG.robotsRules.allow.join('\nAllow: ')}\nDisallow: ${STATIC_CONFIG.robotsRules.disallow.join('\nDisallow: ')}\nSitemap: ${STATIC_CONFIG.baseUrl}/sitemap.xml`
  }), [dynamicSettings])

  const updateSEOSetting = useCallback(async (key: string, value: any) => {
    try {
      // Só os campos de SEO usam o prefixo seo_; os IDs de tracking (GA4, GTM, Pixel)
      // são gravados e lidos sem prefixo, igual ao que SettingsService.getSettings busca.
      const seoFields = ['title', 'description', 'keywords', 'og_image']
      const settingKey = seoFields.includes(key) ? `seo_${key}` : key
      await SettingsService.updateSetting(settingKey, value)
      setDynamicSettings(prev => ({ ...prev, [settingKey]: value }))
    } catch (err) {
      throw new Error(`Erro ao atualizar ${key}: ${err}`)
    }
  }, [])

  return {
    seoSettings: combinedSettings,
    staticConfig: STATIC_CONFIG,
    loading,
    error,
    updateSEOSetting
  }
}