import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

// Configuração do Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Cliente do Supabase com configuração robusta baseada nas melhores práticas
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Persistir sessão usando localStorage padrão
    persistSession: true,
    // Auto refresh tokens para manter sessão ativa
    autoRefreshToken: true,
    // Detectar sessão na URL para auth callbacks
    detectSessionInUrl: true,
    // Debug SEMPRE desabilitado para segurança (evita logs com tokens)
    debug: false,
    // Usar PKCE flow para máxima segurança
    flowType: 'pkce',
    // Storage customizado para melhor controle
    storage: {
      getItem: (key: string) => {
        try {
          return localStorage.getItem(key)
        } catch {
          return null
        }
      },
      setItem: (key: string, value: string) => {
        try {
          localStorage.setItem(key, value)
        } catch {
          // Silently fail if localStorage is not available
        }
      },
      removeItem: (key: string) => {
        try {
          localStorage.removeItem(key)
        } catch {
          // Silently fail if localStorage is not available
        }
      }
    },
    // Chave de storage customizada para evitar conflitos
    storageKey: 'gump-auth-session'
  },
  db: {
    schema: 'public',
  },
  global: {
    headers: {
      'Prefer': 'return=representation',
    },
  },
  // Configurações de rede para melhor performance
  realtime: {
    // Configurações conservadoras para estabilidade
    heartbeatIntervalMs: 30000,
    reconnectIntervalMs: 5000
  }
})

// Função para limpar sessão corrompida seguindo as melhores práticas do Supabase
export const clearCorruptedSession = async () => {
  try {
    console.debug('🧹 Limpando sessão corrompida...')
    
    // 1. Fazer signOut local primeiro (não notifica servidor)
    await supabase.auth.signOut({ scope: 'local' })
    
    // 2. Limpar storage keys específicos do Supabase de forma segura
    const storageKeys = [
      'gump-auth-session',
      `sb-${supabaseUrl.split('://')[1].split('.')[0]}-auth-token`,
      `sb-${supabaseUrl.split('://')[1].split('.')[0]}-auth-token-code-verifier`
    ]
    
    storageKeys.forEach(key => {
      try {
        localStorage.removeItem(key)
      } catch {
        // Ignore storage errors
      }
    })
    
    console.debug('✅ Sessão corrompida limpa com sucesso')
    return true
  } catch (error) {
    console.error('❌ Erro ao limpar sessão corrompida:', error)
    
    // Fallback mais agressivo apenas se necessário
    try {
      // Limpar apenas chaves relacionadas ao Supabase
      Object.keys(localStorage).forEach(key => {
        if (key.includes('supabase') || key.includes('sb-') || key.includes('gump-auth')) {
          try {
            localStorage.removeItem(key)
          } catch {
            // Ignore individual key errors
          }
        }
      })
      return true
    } catch {
      return false
    }
  }
}

// Função para detectar problemas de autenticação que requerem limpeza
export const isAuthError = (error: any): boolean => {
  if (!error?.message) return false
  
  const authErrorMessages = [
    'Invalid Refresh Token',
    'Refresh Token Not Found', 
    'JWT expired',
    'Invalid JWT',
    'refresh_token_not_found',
    'invalid_token',
    'token_not_found',
    'session_not_found',
    'invalid_grant',
    'unauthorized'
  ]
  
  const errorMessage = error.message.toLowerCase()
  return authErrorMessages.some(msg => errorMessage.includes(msg.toLowerCase()))
}

// Função específica para detectar token corrompido (backward compatibility)
export const isTokenCorrupted = isAuthError

// Função para validar sessão de forma segura
export const validateSession = async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser()
    
    if (error) {
      if (isAuthError(error)) {
        await clearCorruptedSession()
        return { user: null, error: null, cleared: true }
      }
      return { user: null, error, cleared: false }
    }
    
    return { user, error: null, cleared: false }
  } catch (error) {
    console.error('Erro na validação de sessão:', error)
    return { user: null, error, cleared: false }
  }
}

// Configuração do Storage (Buckets)
export const STORAGE_BUCKET = 'projects'
export const HERO_STORAGE_BUCKET = 'hero'
export const BRANDS_STORAGE_BUCKET = 'brands'

// Estrutura de pastas no bucket de projetos
export const getProjectPath = (projectSlug: string) => ({
  root: `${projectSlug}/`,
  videos: `${projectSlug}/videos/`,
  frames: `${projectSlug}/frames/`,
  thumbnails: `${projectSlug}/thumbnails/`,
})

// Estrutura de pastas no bucket hero
export const getHeroPath = () => ({
  root: 'hero/',
  videos: 'hero/videos/',
  images: 'hero/images/',
})

// Estrutura de pastas no bucket brands
export const getBrandsPath = () => ({
  root: 'brands/',
  logos: 'brands/logos/',
})

// Helper para URLs de assets (projetos)
export const getAssetUrl = (path: string) => {
  // Se já é uma URL externa (tem protocolo), retornar diretamente
  try {
    const url = new URL(path)
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return path
    }
  } catch {
    // Não é uma URL válida, tratar como path do Supabase
  }
  
  // Path local do Supabase
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

// Helper para URLs de assets do hero
export const getHeroAssetUrl = (path: string) => {
  const { data } = supabase.storage.from(HERO_STORAGE_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

// Helper para URLs de logos das marcas
export const getBrandAssetUrl = (path: string) => {
  const { data } = supabase.storage.from(BRANDS_STORAGE_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

// Helper para upload de arquivos
export const uploadFile = async (
  file: File,
  path: string,
  options?: { upsert?: boolean }
) => {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, {
      upsert: options?.upsert || false,
    })

  if (error) throw error
  return data
}

// Helper para deletar arquivos
export const deleteFile = async (path: string) => {
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path])
  if (error) throw error
}

// Helper para upload de arquivos no bucket hero
export const uploadHeroFile = async (
  file: File,
  path: string,
  options?: { upsert?: boolean }
) => {
  const { data, error } = await supabase.storage
    .from(HERO_STORAGE_BUCKET)
    .upload(path, file, {
      upsert: options?.upsert || false,
    })

  if (error) throw error
  return data
}

// Helper para deletar arquivos do hero
export const deleteHeroFile = async (path: string) => {
  const { error } = await supabase.storage.from(HERO_STORAGE_BUCKET).remove([path])
  if (error) throw error
}

// Helper para upload de arquivos no bucket brands
export const uploadBrandFile = async (
  file: File,
  path: string,
  options?: { upsert?: boolean }
) => {
  const { data, error } = await supabase.storage
    .from(BRANDS_STORAGE_BUCKET)
    .upload(path, file, {
      upsert: options?.upsert || false,
    })

  if (error) throw error
  return data
}

// Helper para deletar arquivos do brands
export const deleteBrandFile = async (path: string) => {
  const { error } = await supabase.storage.from(BRANDS_STORAGE_BUCKET).remove([path])
  if (error) throw error
}