import { useState, useEffect } from 'react'
import { supabase, getAssetUrl } from '@/lib/supabase'
import { CategoryService } from '@/services/categoryService'
import type { Project as DBProject, ProjectAsset } from '@/types/database'
import type { Project } from '@/types'

// Função para converter projeto do DB para o formato esperado pelos componentes
const convertDBProjectToProject = async (dbProject: DBProject): Promise<Project> => {
  // Buscar assets do projeto
  const { data: assets } = await supabase
    .from('project_assets')
    .select('*')
    .eq('project_id', dbProject.id)
    .order('order_index', { ascending: true })

  const videoAssets = assets?.filter(asset => asset.type === 'video') || []
  const frameAssets = assets?.filter(asset => asset.type === 'frame') || []
  const thumbnailAssets = assets?.filter(asset => asset.type === 'thumbnail') || []

  // Buscar dados da categoria para obter as tags
  const { data: category } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', dbProject.category)
    .single()

  // Obter tags do metadata do projeto
  const tags = dbProject.metadata?.tags || []
  const formattedTags = tags.map(tag => ({ name: tag }))

  // Se tiver categoria, adicionar como tag principal
  if (category) {
    formattedTags.unshift({ name: category.name, color: category.color || undefined })
  }

  return {
    id: dbProject.id,
    title: dbProject.title,
    client_company: dbProject.client || 'Cliente Confidencial',
    description: dbProject.description || '',
    tags: formattedTags,
    video_file_url: videoAssets[0] ? getAssetUrl(videoAssets[0].file_path) : '',
    thumbnail_url: thumbnailAssets[0] ? getAssetUrl(thumbnailAssets[0].file_path) : '',
    frames: frameAssets.map(asset => getAssetUrl(asset.file_path))
  }
}

// Hook para buscar projetos
export const useProjects = (options?: {
  featured?: boolean
  category?: string
  status?: 'draft' | 'published' | 'archived'
  limit?: number
}) => {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true)
        let query = supabase
          .from('projects')
          .select('*')
          .order('order_index', { ascending: true })

        // Aplicar filtros
        if (options?.featured !== undefined) {
          query = query.eq('featured', options.featured)
        }
        if (options?.category) {
          query = query.eq('category', options.category)
        }
        if (options?.status) {
          query = query.eq('status', options.status)
        }
        if (options?.limit) {
          query = query.limit(options.limit)
        }

        const { data, error } = await query

        if (error) throw error

        // Converter projetos do DB para o formato esperado
        const convertedProjects = await Promise.all(
          (data || []).map(dbProject => convertDBProjectToProject(dbProject))
        )

        setProjects(convertedProjects)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar projetos')
      } finally {
        setLoading(false)
      }
    }

    fetchProjects()
  }, [options?.featured, options?.category, options?.status, options?.limit])

  return { projects, loading, error, refetch: () => setLoading(true) }
}

// Hook para buscar um projeto específico com assets
export const useProject = (slug: string) => {
  const [project, setProject] = useState<Project | null>(null)
  const [assets, setAssets] = useState<ProjectAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProject = async () => {
      try {
        setLoading(true)

        // Buscar projeto
        const { data: projectData, error: projectError } = await supabase
          .from('projects')
          .select('*')
          .eq('slug', slug)
          .single()

        if (projectError) throw projectError

        // Converter para o formato esperado
        const convertedProject = await convertDBProjectToProject(projectData)
        setProject(convertedProject)

        // Buscar assets do projeto
        const { data: assetsData, error: assetsError } = await supabase
          .from('project_assets')
          .select('*')
          .eq('project_id', projectData.id)
          .order('order_index', { ascending: true })

        if (assetsError) throw assetsError
        setAssets(assetsData || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar projeto')
      } finally {
        setLoading(false)
      }
    }

    if (slug) {
      fetchProject()
    }
  }, [slug])

  // Helper para obter URLs dos assets
  const getProjectAssets = () => {
    const videos = assets
      .filter(asset => asset.type === 'video')
      .map(asset => ({
        ...asset,
        url: getAssetUrl(asset.file_path)
      }))

    const frames = assets
      .filter(asset => asset.type === 'frame')
      .map(asset => ({
        ...asset,
        url: getAssetUrl(asset.file_path)
      }))

    const thumbnails = assets
      .filter(asset => asset.type === 'thumbnail')
      .map(asset => ({
        ...asset,
        url: getAssetUrl(asset.file_path)
      }))

    return { videos, frames, thumbnails }
  }

  return { 
    project, 
    assets: getProjectAssets(), 
    loading, 
    error, 
    refetch: () => setLoading(true) 
  }
}

// Hook para buscar categorias
export const useCategories = () => {
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true)
        // Usar o método do CategoryService que já está funcionando
        const data = await CategoryService.getCategories()
        setCategories(data || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar categorias')
      } finally {
        setLoading(false)
      }
    }

    fetchCategories()
  }, [])

  return { categories, loading, error }
}