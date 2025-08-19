import { supabase, uploadHeroFile, deleteHeroFile, getHeroPath, getHeroAssetUrl } from '@/lib/supabase'

// Função para sanitizar nomes de arquivos
const sanitizeFileName = (fileName: string): string => {
  const lastDotIndex = fileName.lastIndexOf('.')
  const name = lastDotIndex > -1 ? fileName.slice(0, lastDotIndex) : fileName
  const extension = lastDotIndex > -1 ? fileName.slice(lastDotIndex) : ''
  
  const sanitizedName = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
  
  return sanitizedName + extension.toLowerCase()
}

// Interface para configuração do vídeo do hero
interface HeroVideoConfig {
  src: string
  poster: string
  fallbackImage: string
  enabled: boolean
}

// Serviço para gerenciar vídeos do hero
export class HeroVideoService {
  // Upload de vídeo para o hero
  static async uploadVideo(file: File): Promise<{ url: string; path: string }> {
    const paths = getHeroPath()
    const sanitizedName = sanitizeFileName(file.name)
    const fileName = `${Date.now()}-${sanitizedName}`
    const filePath = `${paths.videos}${fileName}`

    // Upload do arquivo
    const data = await uploadHeroFile(file, filePath, { upsert: true })
    
    // Retornar URL pública
    const url = getHeroAssetUrl(filePath)
    
    return {
      url,
      path: filePath
    }
  }

  // Upload de imagem (poster/fallback) para o hero
  static async uploadImage(file: File, type: 'poster' | 'fallback'): Promise<{ url: string; path: string }> {
    const paths = getHeroPath()
    const sanitizedName = sanitizeFileName(file.name)
    const fileName = `${type}-${Date.now()}-${sanitizedName}`
    const filePath = `${paths.images}${fileName}`

    // Upload do arquivo
    const data = await uploadHeroFile(file, filePath, { upsert: true })
    
    // Retornar URL pública
    const url = getHeroAssetUrl(filePath)
    
    return {
      url,
      path: filePath
    }
  }

  // Atualizar configuração do vídeo do hero no banco
  static async updateHeroVideoConfig(config: HeroVideoConfig): Promise<void> {
    const { error } = await supabase
      .from('site_settings')
      .update({
        setting_value: config,
        updated_at: new Date().toISOString()
      })
      .eq('setting_key', 'hero_video')

    if (error) throw error
  }

  // Buscar configuração atual do vídeo do hero
  static async getHeroVideoConfig(): Promise<HeroVideoConfig | null> {
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', 'hero_video')
      .single()

    if (error) throw error
    return data?.setting_value as HeroVideoConfig || null
  }

  // Listar todos os vídeos disponíveis no hero bucket
  static async listHeroVideos(): Promise<Array<{ name: string; url: string; path: string; size?: number; updated_at?: string }>> {
    const { data, error } = await supabase.storage
      .from('hero')
      .list('hero/videos', {
        limit: 100,
        offset: 0,
      })

    if (error) throw error

    return (data || []).map(file => ({
      name: file.name,
      path: `hero/videos/${file.name}`,
      url: getHeroAssetUrl(`hero/videos/${file.name}`),
      size: file.metadata?.size,
      updated_at: file.updated_at
    }))
  }

  // Listar todas as imagens disponíveis no hero bucket
  static async listHeroImages(): Promise<Array<{ name: string; url: string; path: string; size?: number; updated_at?: string }>> {
    const { data, error } = await supabase.storage
      .from('hero')
      .list('hero/images', {
        limit: 100,
        offset: 0,
      })

    if (error) throw error

    return (data || []).map(file => ({
      name: file.name,
      path: `hero/images/${file.name}`,
      url: getHeroAssetUrl(`hero/images/${file.name}`),
      size: file.metadata?.size,
      updated_at: file.updated_at
    }))
  }

  // Deletar arquivo do hero
  static async deleteHeroAsset(path: string): Promise<void> {
    await deleteHeroFile(path)
  }

  // Ativar/desativar vídeo do hero
  static async toggleHeroVideo(enabled: boolean): Promise<void> {
    const currentConfig = await this.getHeroVideoConfig()
    if (!currentConfig) {
      throw new Error('Configuração do hero não encontrada')
    }

    await this.updateHeroVideoConfig({
      ...currentConfig,
      enabled
    })
  }

  // Método para facilitar upload completo (vídeo + poster + fallback)
  static async uploadCompleteHeroSet(
    videoFile: File,
    posterFile?: File,
    fallbackFile?: File
  ): Promise<HeroVideoConfig> {
    // Upload do vídeo
    const videoResult = await this.uploadVideo(videoFile)
    
    // Upload do poster (se fornecido)
    let posterUrl = ''
    if (posterFile) {
      const posterResult = await this.uploadImage(posterFile, 'poster')
      posterUrl = posterResult.url
    }
    
    // Upload do fallback (se fornecido, senão usa o poster)
    let fallbackUrl = posterUrl
    if (fallbackFile) {
      const fallbackResult = await this.uploadImage(fallbackFile, 'fallback')
      fallbackUrl = fallbackResult.url
    }

    // Criar configuração
    const config: HeroVideoConfig = {
      src: videoResult.url,
      poster: posterUrl,
      fallbackImage: fallbackUrl,
      enabled: true
    }

    // Salvar no banco
    await this.updateHeroVideoConfig(config)

    return config
  }
}