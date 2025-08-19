import { supabase } from '@/lib/supabase'

export interface DashboardStats {
  totalProjects: number
  totalVideos: number
  totalImages: number
  budgetRequests: number
  pendingBudgetRequests: number
  publishedProjects: number
  draftProjects: number
  storageUsed: number
  recentActivity: ActivityItem[]
}

export interface ActivityItem {
  id: string
  type: 'project' | 'upload' | 'budget' | 'settings'
  description: string
  timestamp: Date
  status: 'success' | 'pending' | 'error'
  metadata?: any
}

export class DashboardService {
  // Buscar estatísticas do dashboard
  static async getDashboardStats(): Promise<DashboardStats> {
    try {
      // Buscar contagem de projetos
      const { count: totalProjects } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })

      // Buscar contagem de projetos publicados
      const { count: publishedProjects } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'published')

      // Buscar contagem de projetos em rascunho
      const { count: draftProjects } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'draft')

      // Buscar contagem de vídeos
      const { count: totalVideos } = await supabase
        .from('project_assets')
        .select('*', { count: 'exact', head: true })
        .eq('type', 'video')

      // Buscar contagem de imagens (frames + thumbnails)
      const { count: totalImages } = await supabase
        .from('project_assets')
        .select('*', { count: 'exact', head: true })
        .in('type', ['frame', 'thumbnail'])

      // Buscar contagem de solicitações de orçamento
      const { count: budgetRequests } = await supabase
        .from('budget_requests')
        .select('*', { count: 'exact', head: true })

      // Buscar contagem de solicitações pendentes
      const { count: pendingBudgetRequests } = await supabase
        .from('budget_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending')

      // Buscar atividade recente
      const recentActivity = await this.getRecentActivity()

      // Calcular uso de storage (simulado por enquanto)
      const storageUsed = await this.calculateStorageUsage()

      return {
        totalProjects: totalProjects || 0,
        totalVideos: totalVideos || 0,
        totalImages: totalImages || 0,
        budgetRequests: budgetRequests || 0,
        pendingBudgetRequests: pendingBudgetRequests || 0,
        publishedProjects: publishedProjects || 0,
        draftProjects: draftProjects || 0,
        storageUsed,
        recentActivity,
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
      throw error
    }
  }

  // Buscar atividade recente
  static async getRecentActivity(): Promise<ActivityItem[]> {
    try {
      const activities: ActivityItem[] = []

      // Buscar projetos recentes
      const { data: recentProjects } = await supabase
        .from('projects')
        .select('id, title, status, created_at, updated_at')
        .order('updated_at', { ascending: false })
        .limit(5)

      if (recentProjects) {
        recentProjects.forEach(project => {
          activities.push({
            id: `project-${project.id}`,
            type: 'project',
            description: `Projeto "${project.title}" foi ${project.status === 'published' ? 'publicado' : 'atualizado'}`,
            timestamp: new Date(project.updated_at),
            status: project.status === 'published' ? 'success' : 'pending',
            metadata: { projectId: project.id, projectTitle: project.title }
          })
        })
      }

      // Buscar uploads recentes
      const { data: recentUploads } = await supabase
        .from('project_assets')
        .select('id, file_name, type, created_at, project_id, projects(title)')
        .order('created_at', { ascending: false })
        .limit(5)

      if (recentUploads) {
        recentUploads.forEach(upload => {
          const projectTitle = (upload as any).projects?.title || 'Projeto'
          activities.push({
            id: `upload-${upload.id}`,
            type: 'upload',
            description: `Novo ${upload.type === 'video' ? 'vídeo' : 'arquivo'} "${upload.file_name}" adicionado ao projeto "${projectTitle}"`,
            timestamp: new Date(upload.created_at),
            status: 'success',
            metadata: { assetId: upload.id, projectId: upload.project_id, assetType: upload.type }
          })
        })
      }

      // Buscar solicitações de orçamento recentes
      const { data: recentBudgets } = await supabase
        .from('budget_requests')
        .select('id, name, email, status, created_at')
        .order('created_at', { ascending: false })
        .limit(5)

      if (recentBudgets) {
        recentBudgets.forEach(budget => {
          activities.push({
            id: `budget-${budget.id}`,
            type: 'budget',
            description: `Nova solicitação de orçamento de ${budget.name}`,
            timestamp: new Date(budget.created_at),
            status: budget.status === 'pending' ? 'pending' : 'success',
            metadata: { budgetId: budget.id, clientName: budget.name }
          })
        })
      }

      // Ordenar por timestamp mais recente
      return activities
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 10)

    } catch (error) {
      console.error('Error fetching recent activity:', error)
      return []
    }
  }

  // Calcular uso de storage
  static async calculateStorageUsage(): Promise<number> {
    try {
      // Por enquanto, vamos simular o cálculo
      // Em uma implementação real, você poderia somar o file_size de todos os assets
      const { data: assets } = await supabase
        .from('project_assets')
        .select('file_size')

      if (!assets) return 0

      const totalBytes = assets.reduce((sum, asset) => sum + (asset.file_size || 0), 0)
      // Retornar em MB
      return Math.round(totalBytes / (1024 * 1024))
    } catch (error) {
      console.error('Error calculating storage usage:', error)
      return 0
    }
  }

  // Buscar estatísticas de crescimento (comparação com período anterior)
  static async getGrowthStats(): Promise<{
    projectsGrowth: number
    videosGrowth: number
    imagesGrowth: number
    budgetGrowth: number
  }> {
    try {
      const now = new Date()
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())

      // Projetos criados no último mês
      const { count: newProjects } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', lastMonth.toISOString())

      // Vídeos adicionados no último mês
      const { count: newVideos } = await supabase
        .from('project_assets')
        .select('*', { count: 'exact', head: true })
        .eq('type', 'video')
        .gte('created_at', lastMonth.toISOString())

      // Imagens adicionadas no último mês
      const { count: newImages } = await supabase
        .from('project_assets')
        .select('*', { count: 'exact', head: true })
        .in('type', ['frame', 'thumbnail'])
        .gte('created_at', lastMonth.toISOString())

      // Solicitações no último mês
      const { count: newBudgets } = await supabase
        .from('budget_requests')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', lastMonth.toISOString())

      return {
        projectsGrowth: newProjects || 0,
        videosGrowth: newVideos || 0,
        imagesGrowth: newImages || 0,
        budgetGrowth: newBudgets || 0,
      }
    } catch (error) {
      console.error('Error fetching growth stats:', error)
      return {
        projectsGrowth: 0,
        videosGrowth: 0,
        imagesGrowth: 0,
        budgetGrowth: 0,
      }
    }
  }

  // Verificar status do sistema
  static async getSystemStatus(): Promise<{
    supabase: 'online' | 'offline' | 'degraded'
    storage: 'available' | 'full' | 'error'
    uploads: 'working' | 'disabled' | 'error'
    lastUpdate: Date
  }> {
    try {
      // Testar conexão com Supabase
      const { error: supabaseError } = await supabase
        .from('projects')
        .select('id')
        .limit(1)

      // Testar storage
      const { data: buckets, error: storageError } = await supabase
        .storage
        .listBuckets()

      return {
        supabase: supabaseError ? 'offline' : 'online',
        storage: storageError ? 'error' : 'available',
        uploads: (supabaseError || storageError) ? 'error' : 'working',
        lastUpdate: new Date(),
      }
    } catch (error) {
      console.error('Error checking system status:', error)
      return {
        supabase: 'offline',
        storage: 'error',
        uploads: 'error',
        lastUpdate: new Date(),
      }
    }
  }
}