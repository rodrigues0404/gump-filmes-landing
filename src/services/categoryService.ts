import { supabase } from '@/lib/supabase'
import type { 
  Category, 
  CategoryInsert, 
  CategoryUpdate 
} from '@/types/database'

export class CategoryService {
  // Criar nova categoria
  static async createCategory(data: CategoryInsert): Promise<Category> {
    const { data: category, error } = await supabase
      .from('categories')
      .insert(data)
      .select()
      .single()

    if (error) throw error
    return category
  }

  // Atualizar categoria
  static async updateCategory(id: string, data: CategoryUpdate): Promise<Category> {
    const { data: category, error } = await supabase
      .from('categories')
      .update(data)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return category
  }

  // Deletar categoria
  static async deleteCategory(id: string): Promise<void> {
    // Verificar se há projetos usando esta categoria
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select('id')
      .eq('category', id)
      .limit(1)

    if (projectsError) throw projectsError

    if (projects && projects.length > 0) {
      throw new Error('Não é possível deletar categoria que possui projetos associados')
    }

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  // Buscar todas as categorias
  static async getCategories(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('order_index', { ascending: true })

    if (error) throw error
    return data || []
  }

  // Buscar categoria por slug
  static async getCategoryBySlug(slug: string): Promise<Category | null> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return null // Not found
      throw error
    }
    return data
  }

  // Reordenar categorias
  static async reorderCategories(categoryIds: string[]): Promise<void> {
    const updates = categoryIds.map((id, index) => ({
      id,
      order_index: index,
    }))

    for (const update of updates) {
      await supabase
        .from('categories')
        .update({ order_index: update.order_index })
        .eq('id', update.id)
    }
  }

  // Buscar categorias com contagem de projetos
  static async getCategoriesWithProjectCount(): Promise<(Category & { project_count: number })[]> {
    // Buscar categorias
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .select('*')
      .order('order_index', { ascending: true })

    if (categoriesError) throw categoriesError

    // Para cada categoria, contar projetos
    const categoriesWithCount = await Promise.all(
      (categories || []).map(async (category) => {
        const { count, error: countError } = await supabase
          .from('projects')
          .select('*', { count: 'exact', head: true })
          .eq('category', category.slug)

        if (countError) {
          console.warn('Erro ao contar projetos para categoria:', category.slug, countError)
          return { ...category, project_count: 0 }
        }

        return { ...category, project_count: count || 0 }
      })
    )

    return categoriesWithCount
  }

  // Gerar slug único a partir do nome
  static generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove accents
      .replace(/[^a-z0-9\s-]/g, '') // Remove special chars
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .trim()
  }

  // Verificar se slug já existe
  static async isSlugAvailable(slug: string, excludeId?: string): Promise<boolean> {
    let query = supabase
      .from('categories')
      .select('id')
      .eq('slug', slug)

    if (excludeId) {
      query = query.neq('id', excludeId)
    }

    const { data, error } = await query.limit(1)

    if (error) throw error
    return !data || data.length === 0
  }
}