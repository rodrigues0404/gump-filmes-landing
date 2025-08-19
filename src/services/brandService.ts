import { supabase, uploadBrandFile, deleteBrandFile, getBrandsPath, getBrandAssetUrl } from '@/lib/supabase'
import type { Brand, BrandInsert, BrandUpdate } from '@/types/database'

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

// Serviço para gerenciar marcas/empresas
export class BrandService {
  // Criar nova marca
  static async createBrand(data: BrandInsert): Promise<Brand> {
    const { data: brand, error } = await supabase
      .from('brands')
      .insert(data)
      .select()
      .single()

    if (error) throw error
    return brand
  }

  // Atualizar marca
  static async updateBrand(id: string, data: BrandUpdate): Promise<Brand> {
    const { data: brand, error } = await supabase
      .from('brands')
      .update(data)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return brand
  }

  // Deletar marca e logo
  static async deleteBrand(id: string): Promise<void> {
    // Buscar marca para obter o path do logo
    const { data: brand, error: brandError } = await supabase
      .from('brands')
      .select('logo_path')
      .eq('id', id)
      .single()

    if (brandError) throw brandError

    // Deletar logo do storage
    try {
      await deleteBrandFile(brand.logo_path)
    } catch (error) {
      console.warn('Erro ao deletar logo do storage:', error)
    }

    // Deletar marca do banco
    const { error } = await supabase
      .from('brands')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  // Upload de logo para marca
  static async uploadLogo(
    brandName: string,
    file: File,
    metadata?: any
  ): Promise<{ url: string; path: string }> {
    const paths = getBrandsPath()
    const sanitizedName = sanitizeFileName(file.name)
    const sanitizedBrandName = sanitizeFileName(brandName)
    const fileName = `${sanitizedBrandName}-${Date.now()}-${sanitizedName}`
    const filePath = `${paths.logos}${fileName}`

    // Upload do arquivo
    const data = await uploadBrandFile(file, filePath, { upsert: true })
    
    // Retornar URL pública
    const url = getBrandAssetUrl(filePath)
    
    return {
      url,
      path: filePath
    }
  }

  // Criar marca com logo
  static async createBrandWithLogo(
    brandData: Omit<BrandInsert, 'logo_path'>,
    logoFile: File
  ): Promise<Brand> {
    // Upload do logo
    const { path: logoPath } = await this.uploadLogo(brandData.name, logoFile)
    
    // Criar marca com path do logo
    const brand = await this.createBrand({
      ...brandData,
      logo_path: logoPath
    })

    return brand
  }

  // Atualizar logo da marca
  static async updateBrandLogo(
    brandId: string,
    logoFile: File
  ): Promise<Brand> {
    // Buscar marca atual
    const { data: currentBrand, error: brandError } = await supabase
      .from('brands')
      .select('*')
      .eq('id', brandId)
      .single()

    if (brandError) throw brandError

    // Deletar logo antigo
    try {
      await deleteBrandFile(currentBrand.logo_path)
    } catch (error) {
      console.warn('Erro ao deletar logo antigo:', error)
    }

    // Upload do novo logo
    const { path: newLogoPath } = await this.uploadLogo(currentBrand.name, logoFile)
    
    // Atualizar marca com novo path
    const brand = await this.updateBrand(brandId, {
      logo_path: newLogoPath
    })

    return brand
  }

  // Buscar todas as marcas visíveis
  static async getVisibleBrands(): Promise<Brand[]> {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .eq('visible', true)
      .order('order_index', { ascending: true })

    if (error) throw error
    return data || []
  }

  // Buscar todas as marcas (para admin)
  static async getAllBrands(): Promise<Brand[]> {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .order('order_index', { ascending: true })

    if (error) throw error
    return data || []
  }

  // Buscar marca por ID
  static async getBrandById(id: string): Promise<Brand | null> {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  }

  // Reordenar marcas
  static async reorderBrands(brandIds: string[]): Promise<void> {
    const updates = brandIds.map((id, index) => ({
      id,
      order_index: index,
    }))

    for (const update of updates) {
      await supabase
        .from('brands')
        .update({ order_index: update.order_index })
        .eq('id', update.id)
    }
  }

  // Alternar visibilidade
  static async toggleVisibility(id: string): Promise<Brand> {
    // Buscar estado atual
    const currentBrand = await this.getBrandById(id)
    if (!currentBrand) throw new Error('Marca não encontrada')

    // Alternar visibilidade
    const brand = await this.updateBrand(id, {
      visible: !currentBrand.visible
    })

    return brand
  }

  // Listar logos no storage (para debug/cleanup)
  static async listLogosInStorage(): Promise<Array<{ name: string; url: string; path: string; size?: number; updated_at?: string }>> {
    const { data, error } = await supabase.storage
      .from('brands')
      .list('brands/logos', {
        limit: 100,
        offset: 0,
      })

    if (error) throw error

    return (data || []).map(file => ({
      name: file.name,
      path: `brands/logos/${file.name}`,
      url: getBrandAssetUrl(`brands/logos/${file.name}`),
      size: file.metadata?.size,
      updated_at: file.updated_at
    }))
  }

  // Buscar marcas com paginação (para admin)
  static async getBrandsWithPagination(options?: {
    page?: number
    limit?: number
    search?: string
    visible?: boolean
  }) {
    const page = options?.page || 1
    const limit = options?.limit || 10
    const offset = (page - 1) * limit

    let query = supabase
      .from('brands')
      .select('*', { count: 'exact' })
      .order('order_index', { ascending: true })
      .range(offset, offset + limit - 1)

    if (options?.visible !== undefined) {
      query = query.eq('visible', options.visible)
    }
    if (options?.search) {
      query = query.ilike('name', `%${options.search}%`)
    }

    const { data, error, count } = await query

    if (error) throw error

    return {
      brands: data || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    }
  }

  // Converter marca do DB para formato de exibição (compatível com dados mock)
  static convertToDisplayFormat(brand: Brand): {
    id: string
    name: string
    logo_url: string
    website_url?: string
    description?: string
  } {
    return {
      id: brand.id,
      name: brand.name,
      logo_url: getBrandAssetUrl(brand.logo_path),
      website_url: brand.website_url || undefined,
      description: brand.description || undefined
    }
  }

  // Converter múltiplas marcas para formato de exibição
  static convertMultipleToDisplayFormat(brands: Brand[]): Array<{
    id: string
    name: string
    logo_url: string
    website_url?: string
    description?: string
  }> {
    return brands.map(brand => this.convertToDisplayFormat(brand))
  }
}