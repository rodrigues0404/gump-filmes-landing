import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

// Configuração do Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Cliente do Supabase com tipagem
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  db: {
    schema: 'public',
  },
  global: {
    headers: {
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
    },
  },
})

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