import { useState, useEffect } from 'react'
import { SettingsService } from '@/services/settingsService'

interface HeroVideoSettings {
  src: string
  poster: string
  fallbackImage: string
  enabled: boolean
}

interface HeroContentSettings {
  title: string
  subtitle: string
  logo: string
  buttons: {
    primary: string
    secondary: string
  }
}

interface SiteSettings {
  hero_video: HeroVideoSettings
  hero_content: HeroContentSettings
  [key: string]: any
}

// Hook para buscar configurações específicas
export const useSiteSetting = <T = any>(settingKey: string) => {
  const [setting, setSetting] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchSetting = async () => {
      try {
        setLoading(true)
        const data = await SettingsService.getSetting(settingKey)
        setSetting(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar configuração')
      } finally {
        setLoading(false)
      }
    }

    fetchSetting()
  }, [settingKey])

  return { setting, loading, error }
}

// Hook para buscar múltiplas configurações
export const useSiteSettings = (settingKeys: string[] = []) => {
  const [settings, setSettings] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true)
        const data = await SettingsService.getSettings(settingKeys)
        setSettings(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar configurações')
      } finally {
        setLoading(false)
      }
    }

    if (settingKeys && settingKeys.length > 0) {
      fetchSettings()
    } else {
      setLoading(false)
    }
  }, [settingKeys?.join(',') || ''])

  return { settings, loading, error }
}

// Hook específico para configurações da hero
export const useHeroSettings = () => {
  const { settings, loading, error } = useSiteSettings(['hero_video', 'hero_content'])

  return {
    videoSettings: settings.hero_video as HeroVideoSettings | undefined,
    contentSettings: settings.hero_content as HeroContentSettings | undefined,
    loading,
    error
  }
}

// Função para atualizar configurações (para uso no admin)
export const updateSiteSetting = async (settingKey: string, settingValue: any) => {
  return await SettingsService.updateSetting(settingKey, settingValue)
}

// Função para buscar todas as configurações (para admin)
export const getAllSiteSettings = async () => {
  return await SettingsService.getAllSettings()
}