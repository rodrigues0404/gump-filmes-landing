import { supabase } from '@/lib/supabase'
import { SiteSetting, SiteSettingInsert, SiteSettingUpdate } from '@/types/database'

export interface SettingsGroup {
  general: {
    site_title: string
    site_description: string
    site_keywords: string
    site_url: string
  }
  hero: {
    hero_content: {
      title: string
      subtitle: string
      logo: string
      buttons: {
        primary: string
        secondary: string
      }
    }
    hero_video: {
      src: string
      poster: string
      fallbackImage: string
      enabled: boolean
    }
  }
  contact: {
    contact_email: string
    contact_phone: string
    contact_whatsapp: string
    social_links: {
      instagram: string
      linkedin: string
      behance: string
      youtube: string
      vimeo: string
    }
  }
  appearance: {
    primary_color: string
    secondary_color: string
    accent_color: string
    dark_mode_enabled: boolean
  }
  seo: {
    google_analytics_id: string
    google_tag_manager_id: string
    meta_image: string
    robots_txt: string
  }
}

export class SettingsService {
  // Buscar todas as configurações
  static async getAllSettings(): Promise<SiteSetting[]> {
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .order('setting_key')

    if (error) throw error
    return data || []
  }

  // Buscar configuração específica
  static async getSetting(key: string): Promise<any> {
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', key)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // Setting não encontrada, retornar null
        return null
      }
      throw error
    }

    return data?.setting_value
  }

  // Buscar múltiplas configurações
  static async getSettings(keys: string[]): Promise<Record<string, any>> {
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', keys)

    if (error) throw error

    return data?.reduce((acc, item) => {
      acc[item.setting_key] = item.setting_value
      return acc
    }, {} as Record<string, any>) || {}
  }

  // Atualizar ou criar configuração
  static async updateSetting(key: string, value: any, description?: string): Promise<SiteSetting> {
    try {
      // Tentar fazer upsert diretamente (mais eficiente e evita o erro 406)
      const { data, error } = await supabase
        .from('site_settings')
        .upsert({
          setting_key: key,
          setting_value: value,
          description: description || null,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'setting_key'
        })
        .select()
        .single()

      if (error) {
        // Se upsert falhar, tentar o método original como fallback
        console.warn('Upsert failed, trying manual check:', error)
        
        // Buscar se existe sem usar .single() que pode causar 406
        const { data: existing, error: checkError } = await supabase
          .from('site_settings')
          .select('id')
          .eq('setting_key', key)
          .limit(1)

        if (checkError) throw checkError

        if (existing && existing.length > 0) {
          // Se existe, fazer update
          const { data: updateData, error: updateError } = await supabase
            .from('site_settings')
            .update({
              setting_value: value,
              description: description || null,
              updated_at: new Date().toISOString()
            })
            .eq('setting_key', key)
            .select()
            .single()

          if (updateError) throw updateError
          return updateData
        } else {
          // Se não existe, fazer insert
          const { data: insertData, error: insertError } = await supabase
            .from('site_settings')
            .insert({
              setting_key: key,
              setting_value: value,
              description: description || null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .select()
            .single()

          if (insertError) throw insertError
          return insertData
        }
      }

      return data
    } catch (error) {
      console.error(`Erro ao atualizar configuração ${key}:`, error)
      throw error
    }
  }

  // Atualizar múltiplas configurações
  static async updateSettings(settings: Record<string, any>): Promise<SiteSetting[]> {
    const results: SiteSetting[] = []
    
    // Processar cada configuração individualmente para evitar conflitos
    for (const [key, value] of Object.entries(settings)) {
      try {
        const result = await this.updateSetting(key, value)
        results.push(result)
      } catch (error) {
        console.error(`Erro ao atualizar configuração ${key}:`, error)
        throw error
      }
    }

    return results
  }

  // Deletar configuração
  static async deleteSetting(key: string): Promise<void> {
    const { error } = await supabase
      .from('site_settings')
      .delete()
      .eq('setting_key', key)

    if (error) throw error
  }

  // Buscar configurações por grupo
  static async getSettingsByGroup(groupPrefix: string): Promise<Record<string, any>> {
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .like('setting_key', `${groupPrefix}_%`)

    if (error) throw error

    return data?.reduce((acc, item) => {
      acc[item.setting_key] = item.setting_value
      return acc
    }, {} as Record<string, any>) || {}
  }

  // Inicializar configurações padrão
  static async initializeDefaultSettings(): Promise<void> {
    const defaultSettings = [
      {
        setting_key: 'site_title',
        setting_value: 'Meu Portfólio',
        description: 'Título principal do site'
      },
      {
        setting_key: 'site_description',
        setting_value: 'Portfólio de design e motion graphics',
        description: 'Descrição do site para SEO'
      },
      {
        setting_key: 'hero_content',
        setting_value: {
          title: 'Bem-vindo ao meu portfólio',
          subtitle: 'Design e motion graphics',
          logo: '',
          buttons: {
            primary: 'Ver Projetos',
            secondary: 'Contato'
          }
        },
        description: 'Conteúdo da seção hero'
      },
      {
        setting_key: 'hero_video',
        setting_value: {
          src: '',
          poster: '',
          fallbackImage: '',
          enabled: false
        },
        description: 'Configurações do vídeo da hero'
      },
      {
        setting_key: 'contact_email',
        setting_value: 'contato@meusite.com',
        description: 'E-mail principal para contato'
      },
      {
        setting_key: 'social_links',
        setting_value: {
          instagram: '',
          linkedin: '',
          behance: '',
          youtube: '',
          vimeo: ''
        },
        description: 'Links das redes sociais'
      },
      {
        setting_key: 'primary_color',
        setting_value: '#000000',
        description: 'Cor primária do tema'
      },
      {
        setting_key: 'dark_mode_enabled',
        setting_value: false,
        description: 'Habilitar modo escuro'
      },
      // Configurações SEO
      {
        setting_key: 'seo_title',
        setting_value: 'Gump Filmes - Produtora Audiovisual | Vídeos Comerciais & Institucionais',
        description: 'Título otimizado para SEO'
      },
      {
        setting_key: 'seo_description',
        setting_value: 'Produtora audiovisual especializada em vídeos comerciais, institucionais e criativos. Criatividade potencializada por IA encontra storytelling premiado. Orçamento gratuito!',
        description: 'Meta description para SEO'
      },
      {
        setting_key: 'seo_keywords',
        setting_value: 'produtora audiovisual, vídeos comerciais, vídeos institucionais, storytelling, produção de vídeo, IA, criatividade, marketing digital, São Paulo',
        description: 'Palavras-chave para SEO'
      },
      {
        setting_key: 'seo_og_image',
        setting_value: '/og-image.png',
        description: 'Imagem para compartilhamento social'
      },
      {
        setting_key: 'google_analytics_id',
        setting_value: '',
        description: 'ID do Google Analytics (G-XXXXXXXXXX)'
      },
      {
        setting_key: 'google_tag_manager_id',
        setting_value: '',
        description: 'ID do Google Tag Manager (GTM-XXXXXXX)'
      },
      {
        setting_key: 'facebook_pixel_id',
        setting_value: '',
        description: 'ID do Facebook Pixel para tracking e remarketing'
      }
    ]

    // Verificar quais configurações já existem
    const existingKeys = await this.getAllSettings()
    const existingKeySet = new Set(existingKeys.map(s => s.setting_key))

    // Inserir apenas as configurações que não existem, uma por vez
    for (const setting of defaultSettings) {
      if (!existingKeySet.has(setting.setting_key)) {
        try {
          await this.updateSetting(
            setting.setting_key,
            setting.setting_value,
            setting.description
          )
        } catch (error) {
          console.error(`Erro ao criar configuração ${setting.setting_key}:`, error)
          throw error
        }
      }
    }
  }

  // Exportar configurações
  static async exportSettings(): Promise<Record<string, any>> {
    const settings = await this.getAllSettings()
    return settings.reduce((acc, setting) => {
      acc[setting.setting_key] = setting.setting_value
      return acc
    }, {} as Record<string, any>)
  }

  // Importar configurações
  static async importSettings(settings: Record<string, any>): Promise<void> {
    await this.updateSettings(settings)
  }

  // Resetar configurações para padrão
  static async resetToDefaults(): Promise<void> {
    // Deletar todas as configurações existentes
    const { error: deleteError } = await supabase
      .from('site_settings')
      .delete()
      .neq('id', '')

    if (deleteError) throw deleteError

    // Reinicializar com padrões
    await this.initializeDefaultSettings()
  }
}

export default SettingsService