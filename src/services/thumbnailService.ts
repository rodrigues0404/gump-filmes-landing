import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'

interface ThumbnailResult {
  thumbnailUrl: string
  width?: number
  height?: number
  source: 'youtube' | 'vimeo' | 'wistia' | 'ffmpeg' | 'manual'
}

interface VideoInfo {
  platform: 'youtube' | 'vimeo' | 'wistia' | 'unknown'
  videoId: string | null
  originalUrl: string
}

export class ThumbnailService {
  private static ffmpeg: FFmpeg | null = null
  private static ffmpegLoaded = false

  /**
   * Detecta a plataforma e extrai ID do vídeo de uma URL
   */
  static detectVideoInfo(url: string): VideoInfo {
    try {
      const urlObj = new URL(url)
      
      // YouTube
      if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
        let videoId = null
        
        if (urlObj.hostname.includes('youtu.be')) {
          // https://youtu.be/VIDEO_ID
          videoId = urlObj.pathname.slice(1)
        } else if (urlObj.searchParams.has('v')) {
          // https://www.youtube.com/watch?v=VIDEO_ID
          videoId = urlObj.searchParams.get('v')
        }
        
        return {
          platform: 'youtube',
          videoId,
          originalUrl: url
        }
      }
      
      // Vimeo
      if (urlObj.hostname.includes('vimeo.com')) {
        // https://vimeo.com/VIDEO_ID ou https://player.vimeo.com/video/VIDEO_ID
        const pathMatch = urlObj.pathname.match(/\/(?:video\/)?(\d+)/)
        const videoId = pathMatch ? pathMatch[1] : null
        
        return {
          platform: 'vimeo',
          videoId,
          originalUrl: url
        }
      }
      
      // Wistia
      if (urlObj.hostname.includes('wistia.com') || urlObj.hostname.includes('wi.st')) {
        // Wistia tem vários formatos, tentamos extrair o ID
        const pathMatch = urlObj.pathname.match(/\/medias\/([a-zA-Z0-9]+)/)
        const videoId = pathMatch ? pathMatch[1] : null
        
        return {
          platform: 'wistia',
          videoId,
          originalUrl: url
        }
      }
      
      return {
        platform: 'unknown',
        videoId: null,
        originalUrl: url
      }
    } catch (error) {
      console.error('Erro ao detectar plataforma de vídeo:', error)
      return {
        platform: 'unknown',
        videoId: null,
        originalUrl: url
      }
    }
  }

  /**
   * Gera thumbnail do YouTube
   */
  static async getYouTubeThumbnail(videoId: string): Promise<ThumbnailResult> {
    // YouTube oferece vários tamanhos de thumbnail
    const qualities = [
      'maxresdefault.jpg', // 1280x720
      'hqdefault.jpg',     // 480x360
      'mqdefault.jpg',     // 320x180
      'default.jpg'        // 120x90
    ]
    
    for (const quality of qualities) {
      const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/${quality}`
      
      try {
        // Verificar se a imagem existe
        const response = await fetch(thumbnailUrl, { method: 'HEAD' })
        if (response.ok) {
          return {
            thumbnailUrl,
            source: 'youtube'
          }
        }
      } catch (error) {
        console.warn(`Falha ao verificar thumbnail YouTube ${quality}:`, error)
      }
    }
    
    // Fallback para thumbnail padrão
    return {
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      source: 'youtube'
    }
  }

  /**
   * Gera thumbnail do Vimeo usando métodos que funcionam sem CORS
   */
  static async getVimeoThumbnail(videoId: string): Promise<ThumbnailResult> {
    try {
      console.log('🎭 Gerando thumbnail do Vimeo para ID:', videoId)
      
      // Lista de URLs de thumbnail do Vimeo em ordem de prioridade
      const thumbnailUrls = [
        // Padrões conhecidos do CDN do Vimeo
        `https://i.vimeocdn.com/video/${videoId}_1280x720.jpg`,
        `https://i.vimeocdn.com/video/${videoId}_960x540.jpg`, 
        `https://i.vimeocdn.com/video/${videoId}_640x360.jpg`,
        `https://i.vimeocdn.com/video/${videoId}_295x166.jpg`,
        // URLs alternativas
        `https://vumbnail.com/${videoId}.jpg`,
        `https://f.vimeocdn.com/images_v6/video/${videoId}_960x540.jpg`
      ]
      
      // Retornar o primeiro URL (mais provável de funcionar)
      // Em caso de erro, a imagem simplesmente não carregará, mas não quebra o sistema
      console.log('✅ Usando URL padrão do Vimeo CDN')
      return {
        thumbnailUrl: thumbnailUrls[0], // URL mais provável de funcionar
        width: 1280,
        height: 720,
        source: 'vimeo'
      }
      
    } catch (error) {
      console.error('Erro ao gerar thumbnail do Vimeo:', error)
      
      // Fallback final simples
      return {
        thumbnailUrl: `https://i.vimeocdn.com/video/${videoId}_640x360.jpg`,
        width: 640,
        height: 360,
        source: 'vimeo'
      }
    }
  }

  /**
   * Inicializa FFmpeg.wasm
   */
  static async initFFmpeg(): Promise<void> {
    if (this.ffmpegLoaded && this.ffmpeg) {
      return
    }

    try {
      this.ffmpeg = new FFmpeg()
      
      // Configurar logs apenas em desenvolvimento
      if (import.meta.env.DEV) {
        this.ffmpeg.on('log', ({ message }) => {
          console.log('[FFmpeg]', message)
        })
      }

      // Carregar FFmpeg core
      const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd'
      
      await this.ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      })
      
      this.ffmpegLoaded = true
      console.log('✅ FFmpeg.wasm carregado com sucesso')
    } catch (error) {
      console.error('❌ Erro ao carregar FFmpeg.wasm:', error)
      throw new Error('Falha ao inicializar FFmpeg')
    }
  }

  /**
   * Gera thumbnail usando FFmpeg.wasm para vídeos de URL arbitrária
   */
  static async generateThumbnailWithFFmpeg(
    videoUrl: string, 
    timeInSeconds: number = 2
  ): Promise<ThumbnailResult> {
    if (!this.ffmpeg || !this.ffmpegLoaded) {
      await this.initFFmpeg()
    }

    if (!this.ffmpeg) {
      throw new Error('FFmpeg não foi inicializado corretamente')
    }

    try {
      console.log('🎬 Gerando thumbnail para:', videoUrl)
      
      // Baixar o vídeo
      console.log('⬇️ Baixando vídeo...')
      await this.ffmpeg.writeFile('input.mp4', await fetchFile(videoUrl))
      
      // Extrair frame específico como thumbnail
      console.log(`📸 Extraindo frame aos ${timeInSeconds} segundos...`)
      await this.ffmpeg.exec([
        '-i', 'input.mp4',
        '-ss', timeInSeconds.toString(), // Tempo específico
        '-frames:v', '1', // Apenas um frame
        '-q:v', '2', // Alta qualidade
        '-f', 'image2',
        'thumbnail.jpg'
      ])
      
      // Ler o arquivo de thumbnail gerado
      const thumbnailData = await this.ffmpeg.readFile('thumbnail.jpg')
      
      // Criar Blob URL para exibição
      const thumbnailBlob = new Blob([thumbnailData], { type: 'image/jpeg' })
      const thumbnailUrl = URL.createObjectURL(thumbnailBlob)
      
      // Limpar arquivos temporários
      try {
        await this.ffmpeg.deleteFile('input.mp4')
        await this.ffmpeg.deleteFile('thumbnail.jpg')
      } catch (cleanupError) {
        console.warn('Aviso: falha na limpeza de arquivos temporários:', cleanupError)
      }
      
      console.log('✅ Thumbnail gerado com sucesso via FFmpeg')
      
      return {
        thumbnailUrl,
        source: 'ffmpeg'
      }
    } catch (error) {
      console.error('❌ Erro ao gerar thumbnail com FFmpeg:', error)
      throw new Error('Falha ao gerar thumbnail do vídeo')
    }
  }

  /**
   * Função principal para gerar thumbnail de qualquer URL de vídeo
   */
  static async generateThumbnail(
    videoUrl: string, 
    timeInSeconds: number = 2
  ): Promise<ThumbnailResult> {
    const videoInfo = this.detectVideoInfo(videoUrl)
    
    console.log('🔍 Detectado:', videoInfo)
    
    try {
      // Tentar métodos específicos da plataforma primeiro
      switch (videoInfo.platform) {
        case 'youtube':
          if (videoInfo.videoId) {
            try {
              console.log('📺 Gerando thumbnail do YouTube...')
              return await this.getYouTubeThumbnail(videoInfo.videoId)
            } catch (error) {
              console.warn('⚠️ Falha no YouTube, tentando FFmpeg...', error)
              break // Vai para o fallback
            }
          }
          break
          
        case 'vimeo':
          if (videoInfo.videoId) {
            try {
              console.log('🎭 Gerando thumbnail do Vimeo...')
              return await this.getVimeoThumbnail(videoInfo.videoId)
            } catch (error) {
              console.warn('⚠️ Falha no Vimeo, tentando FFmpeg...', error)
              break // Vai para o fallback
            }
          }
          break
          
        case 'wistia':
          // Wistia requer API key, implementar se necessário
          console.log('🎪 Wistia detectado, usando FFmpeg como fallback...')
          break
      }
      
      // Fallback para FFmpeg.wasm para URLs arbitrárias
      console.log('🔧 Usando FFmpeg como fallback...')
      return await this.generateThumbnailWithFFmpeg(videoUrl, timeInSeconds)
      
    } catch (error) {
      console.error('❌ Erro na geração de thumbnail:', error)
      throw error
    }
  }

  /**
   * Gera múltiplos thumbnails de um vídeo (em diferentes momentos)
   */
  static async generateMultipleThumbnails(
    videoUrl: string,
    timePoints: number[] = [1, 5, 10]
  ): Promise<ThumbnailResult[]> {
    const results: ThumbnailResult[] = []
    
    for (const timePoint of timePoints) {
      try {
        const result = await this.generateThumbnail(videoUrl, timePoint)
        results.push(result)
      } catch (error) {
        console.error(`Erro ao gerar thumbnail em ${timePoint}s:`, error)
      }
    }
    
    return results
  }

  /**
   * Limpa recursos FFmpeg
   */
  static cleanup(): void {
    if (this.ffmpeg) {
      // FFmpeg.wasm não tem método específico de cleanup,
      // mas podemos resetar nossa referência
      this.ffmpeg = null
      this.ffmpegLoaded = false
    }
  }
}