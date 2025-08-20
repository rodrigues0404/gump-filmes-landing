import { supabase, uploadFile, deleteFile, getProjectPath } from '@/lib/supabase'
import type { 
  Project, 
  ProjectInsert, 
  ProjectUpdate, 
  ProjectAsset, 
  ProjectAssetInsert 
} from '@/types/database'

// Função para sanitizar nomes de arquivos
const sanitizeFileName = (fileName: string): string => {
  // Extrair extensão
  const lastDotIndex = fileName.lastIndexOf('.')
  const name = lastDotIndex > -1 ? fileName.slice(0, lastDotIndex) : fileName
  const extension = lastDotIndex > -1 ? fileName.slice(lastDotIndex) : ''
  
  // Sanitizar o nome
  const sanitizedName = name
    .normalize('NFD') // Decompor caracteres acentuados
    .replace(/[\u0300-\u036f]/g, '') // Remover diacríticos (acentos)
    .replace(/[^a-zA-Z0-9\-_]/g, '-') // Substituir caracteres especiais por hífen
    .replace(/-+/g, '-') // Substituir múltiplos hífens por um só
    .replace(/^-|-$/g, '') // Remover hífens do início e fim
    .toLowerCase()
  
  return sanitizedName + extension.toLowerCase()
}

// Serviço para gerenciar projetos
export class ProjectService {
  // Criar novo projeto
  static async createProject(data: ProjectInsert): Promise<Project> {
    const { data: project, error } = await supabase
      .from('projects')
      .insert(data)
      .select()
      .single()

    if (error) throw error
    return project
  }

  // Atualizar projeto
  static async updateProject(id: string, data: ProjectUpdate): Promise<Project> {
    const { data: project, error } = await supabase
      .from('projects')
      .update(data)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return project
  }

  // Deletar projeto e todos os assets
  static async deleteProject(id: string): Promise<void> {
    // Buscar projeto para obter o slug
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('slug')
      .eq('id', id)
      .single()

    if (projectError) throw projectError

    // Deletar todos os assets do storage
    const projectPaths = getProjectPath(project.slug)
    try {
      await supabase.storage
        .from('projects')
        .remove([projectPaths.root])
    } catch (error) {
      console.warn('Erro ao deletar assets do storage:', error)
    }

    // Deletar assets do banco
    await supabase
      .from('project_assets')
      .delete()
      .eq('project_id', id)

    // Deletar projeto
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  // Upload de vídeo para projeto
  static async uploadVideo(
    projectSlug: string,
    projectId: string,
    file: File,
    metadata?: any
  ): Promise<ProjectAsset> {
    const paths = getProjectPath(projectSlug)
    const sanitizedName = sanitizeFileName(file.name)
    const fileName = `${Date.now()}-${sanitizedName}`
    const filePath = `${paths.videos}${fileName}`

    // Upload do arquivo
    await uploadFile(file, filePath)

    // Salvar no banco
    const assetData: ProjectAssetInsert = {
      project_id: projectId,
      type: 'video',
      file_path: filePath,
      file_name: fileName,
      file_size: file.size,
      mime_type: file.type,
      metadata,
    }

    const { data: asset, error } = await supabase
      .from('project_assets')
      .insert(assetData)
      .select()
      .single()

    if (error) throw error
    return asset
  }

  // Adicionar vídeo via URL (Vimeo, YouTube, etc.)
  static async addVideoUrl(
    projectId: string,
    url: string,
    title?: string,
    metadata?: any
  ): Promise<ProjectAsset> {
    // Validar URL
    try {
      new URL(url)
    } catch {
      throw new Error('URL inválida')
    }

    const fileName = title || `video-${Date.now()}`
    
    // Salvar no banco
    const assetData: ProjectAssetInsert = {
      project_id: projectId,
      type: 'video',
      file_path: url, // Usar a URL como path
      file_name: fileName,
      file_size: 0, // Não sabemos o tamanho
      mime_type: 'video/external', // Tipo especial para URLs
      metadata: {
        ...metadata,
        is_external_url: true,
        original_url: url,
        title
      },
    }

    const { data: asset, error } = await supabase
      .from('project_assets')
      .insert(assetData)
      .select()
      .single()

    if (error) throw error
    return asset
  }

  // Upload de frame para projeto
  static async uploadFrame(
    projectSlug: string,
    projectId: string,
    file: File,
    metadata?: any
  ): Promise<ProjectAsset> {
    const paths = getProjectPath(projectSlug)
    const sanitizedName = sanitizeFileName(file.name)
    const fileName = `${Date.now()}-${sanitizedName}`
    const filePath = `${paths.frames}${fileName}`

    // Upload do arquivo
    await uploadFile(file, filePath)

    // Salvar no banco
    const assetData: ProjectAssetInsert = {
      project_id: projectId,
      type: 'frame',
      file_path: filePath,
      file_name: fileName,
      file_size: file.size,
      mime_type: file.type,
      metadata,
    }

    const { data: asset, error } = await supabase
      .from('project_assets')
      .insert(assetData)
      .select()
      .single()

    if (error) throw error
    return asset
  }

  // Adicionar frame via URL
  static async addFrameUrl(
    projectId: string,
    url: string,
    title?: string,
    metadata?: any
  ): Promise<ProjectAsset> {
    // Validar URL
    try {
      new URL(url)
    } catch {
      throw new Error('URL inválida')
    }

    const fileName = title || `frame-${Date.now()}`
    
    // Salvar no banco
    const assetData: ProjectAssetInsert = {
      project_id: projectId,
      type: 'frame',
      file_path: url,
      file_name: fileName,
      file_size: 0,
      mime_type: 'image/external',
      metadata: {
        ...metadata,
        is_external_url: true,
        original_url: url,
        title
      },
    }

    const { data: asset, error } = await supabase
      .from('project_assets')
      .insert(assetData)
      .select()
      .single()

    if (error) throw error
    return asset
  }

  // Upload de thumbnail para projeto
  static async uploadThumbnail(
    projectSlug: string,
    projectId: string,
    file: File,
    metadata?: any
  ): Promise<ProjectAsset> {
    const paths = getProjectPath(projectSlug)
    const sanitizedName = sanitizeFileName(file.name)
    const fileName = `${Date.now()}-${sanitizedName}`
    const filePath = `${paths.thumbnails}${fileName}`

    // Upload do arquivo
    await uploadFile(file, filePath)

    // Salvar no banco
    const assetData: ProjectAssetInsert = {
      project_id: projectId,
      type: 'thumbnail',
      file_path: filePath,
      file_name: fileName,
      file_size: file.size,
      mime_type: file.type,
      metadata,
    }

    const { data: asset, error } = await supabase
      .from('project_assets')
      .insert(assetData)
      .select()
      .single()

    if (error) throw error
    return asset
  }

  // Adicionar thumbnail via URL
  static async addThumbnailUrl(
    projectId: string,
    url: string,
    title?: string,
    metadata?: any
  ): Promise<ProjectAsset> {
    // Validar URL
    try {
      new URL(url)
    } catch {
      throw new Error('URL inválida')
    }

    const fileName = title || `thumbnail-${Date.now()}`
    
    // Salvar no banco
    const assetData: ProjectAssetInsert = {
      project_id: projectId,
      type: 'thumbnail',
      file_path: url,
      file_name: fileName,
      file_size: 0,
      mime_type: 'image/external',
      metadata: {
        ...metadata,
        is_external_url: true,
        original_url: url,
        title
      },
    }

    const { data: asset, error } = await supabase
      .from('project_assets')
      .insert(assetData)
      .select()
      .single()

    if (error) throw error
    return asset
  }

  // Deletar asset
  static async deleteAsset(assetId: string): Promise<void> {
    // Buscar asset para obter o path
    const { data: asset, error: assetError } = await supabase
      .from('project_assets')
      .select('file_path')
      .eq('id', assetId)
      .single()

    if (assetError) throw assetError

    // Deletar do storage
    await deleteFile(asset.file_path)

    // Deletar do banco
    const { error } = await supabase
      .from('project_assets')
      .delete()
      .eq('id', assetId)

    if (error) throw error
  }

  // Reordenar assets
  static async reorderAssets(assetIds: string[]): Promise<void> {
    const updates = assetIds.map((id, index) => ({
      id,
      order_index: index,
    }))

    for (const update of updates) {
      await supabase
        .from('project_assets')
        .update({ order_index: update.order_index })
        .eq('id', update.id)
    }
  }

  // Reordenar projetos
  static async reorderProjects(projectIds: string[]): Promise<void> {
    const updates = projectIds.map((id, index) => ({
      id,
      order_index: index,
    }))

    for (const update of updates) {
      await supabase
        .from('projects')
        .update({ order_index: update.order_index })
        .eq('id', update.id)
    }
  }

  // Buscar projetos com paginação
  static async getProjects(options?: {
    page?: number
    limit?: number
    category?: string
    status?: string
    search?: string
  }) {
    const page = options?.page || 1
    const limit = options?.limit || 10
    const offset = (page - 1) * limit

    let query = supabase
      .from('projects')
      .select('*, project_assets(id, type, file_path, metadata)', { count: 'exact' })
      .order('order_index', { ascending: true })
      .range(offset, offset + limit - 1)

    if (options?.category) {
      query = query.eq('category', options.category)
    }
    if (options?.status) {
      query = query.eq('status', options.status)
    }
    if (options?.search) {
      query = query.or(`title.ilike.%${options.search}%,description.ilike.%${options.search}%`)
    }

    const { data, error, count } = await query

    if (error) throw error

    return {
      projects: data || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    }
  }
}