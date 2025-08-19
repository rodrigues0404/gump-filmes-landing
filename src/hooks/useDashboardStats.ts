import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { DashboardService, type DashboardStats, type ActivityItem } from '@/services/dashboardService'

// Hook principal para estatísticas do dashboard
export const useDashboardStats = (options?: {
  autoRefresh?: boolean
  refreshInterval?: number
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  const fetchStats = useCallback(async () => {
    try {
      setError(null)
      const data = await DashboardService.getDashboardStats()
      setStats(data)
      setLastUpdate(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar estatísticas')
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch inicial
  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  // Auto refresh
  useEffect(() => {
    if (options?.autoRefresh) {
      const interval = setInterval(fetchStats, options.refreshInterval || 30000) // 30s default
      return () => clearInterval(interval)
    }
  }, [options?.autoRefresh, options?.refreshInterval, fetchStats])

  // Real-time subscriptions para atualizações automáticas
  useEffect(() => {
    const subscriptions: any[] = []

    // Subscription para projetos
    const projectsSubscription = supabase
      .channel('dashboard-projects')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'projects' },
        () => {
          fetchStats()
        }
      )
      .subscribe()

    // Subscription para assets
    const assetsSubscription = supabase
      .channel('dashboard-assets')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'project_assets' },
        () => {
          fetchStats()
        }
      )
      .subscribe()

    // Subscription para budget requests
    const budgetSubscription = supabase
      .channel('dashboard-budget')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'budget_requests' },
        () => {
          fetchStats()
        }
      )
      .subscribe()

    subscriptions.push(projectsSubscription, assetsSubscription, budgetSubscription)

    return () => {
      subscriptions.forEach(sub => sub.unsubscribe())
    }
  }, [fetchStats])

  return {
    stats,
    loading,
    error,
    lastUpdate,
    refetch: fetchStats,
  }
}

// Hook para estatísticas de crescimento
export const useGrowthStats = () => {
  const [growthStats, setGrowthStats] = useState<{
    projectsGrowth: number
    videosGrowth: number
    imagesGrowth: number
    budgetGrowth: number
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchGrowthStats = async () => {
      try {
        setLoading(true)
        const data = await DashboardService.getGrowthStats()
        setGrowthStats(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar estatísticas de crescimento')
      } finally {
        setLoading(false)
      }
    }

    fetchGrowthStats()
  }, [])

  return { growthStats, loading, error }
}

// Hook para status do sistema
export const useSystemStatus = (options?: {
  autoRefresh?: boolean
  refreshInterval?: number
}) => {
  const [systemStatus, setSystemStatus] = useState<{
    supabase: 'online' | 'offline' | 'degraded'
    storage: 'available' | 'full' | 'error'
    uploads: 'working' | 'disabled' | 'error'
    lastUpdate: Date
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSystemStatus = useCallback(async () => {
    try {
      setError(null)
      const data = await DashboardService.getSystemStatus()
      setSystemStatus(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao verificar status do sistema')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSystemStatus()
  }, [fetchSystemStatus])

  // Auto refresh para status do sistema
  useEffect(() => {
    if (options?.autoRefresh) {
      const interval = setInterval(fetchSystemStatus, options.refreshInterval || 60000) // 1min default
      return () => clearInterval(interval)
    }
  }, [options?.autoRefresh, options?.refreshInterval, fetchSystemStatus])

  return {
    systemStatus,
    loading,
    error,
    refetch: fetchSystemStatus,
  }
}

// Hook para atividade recente com atualizações em tempo real
export const useRecentActivity = (limit: number = 10) => {
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchActivities = useCallback(async () => {
    try {
      setError(null)
      const data = await DashboardService.getRecentActivity()
      setActivities(data.slice(0, limit))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar atividade recente')
    } finally {
      setLoading(false)
    }
  }, [limit])

  useEffect(() => {
    fetchActivities()
  }, [fetchActivities])

  // Real-time updates para atividade
  useEffect(() => {
    const subscriptions: any[] = []

    // Subscription para novos projetos
    const projectsSubscription = supabase
      .channel('activity-projects')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'projects' },
        (payload) => {
          const newActivity: ActivityItem = {
            id: `project-${payload.new.id}`,
            type: 'project',
            description: `Novo projeto "${payload.new.title}" foi criado`,
            timestamp: new Date(payload.new.created_at),
            status: 'success',
            metadata: { projectId: payload.new.id, projectTitle: payload.new.title }
          }
          setActivities(prev => [newActivity, ...prev].slice(0, limit))
        }
      )
      .subscribe()

    // Subscription para novos uploads
    const uploadsSubscription = supabase
      .channel('activity-uploads')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'project_assets' },
        (payload) => {
          const newActivity: ActivityItem = {
            id: `upload-${payload.new.id}`,
            type: 'upload',
            description: `Novo ${payload.new.type === 'video' ? 'vídeo' : 'arquivo'} "${payload.new.file_name}" foi enviado`,
            timestamp: new Date(payload.new.created_at),
            status: 'success',
            metadata: { assetId: payload.new.id, assetType: payload.new.type }
          }
          setActivities(prev => [newActivity, ...prev].slice(0, limit))
        }
      )
      .subscribe()

    // Subscription para novas solicitações de orçamento
    const budgetSubscription = supabase
      .channel('activity-budget')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'budget_requests' },
        (payload) => {
          const newActivity: ActivityItem = {
            id: `budget-${payload.new.id}`,
            type: 'budget',
            description: `Nova solicitação de orçamento de ${payload.new.name}`,
            timestamp: new Date(payload.new.created_at),
            status: 'pending',
            metadata: { budgetId: payload.new.id, clientName: payload.new.name }
          }
          setActivities(prev => [newActivity, ...prev].slice(0, limit))
        }
      )
      .subscribe()

    subscriptions.push(projectsSubscription, uploadsSubscription, budgetSubscription)

    return () => {
      subscriptions.forEach(sub => sub.unsubscribe())
    }
  }, [limit])

  return {
    activities,
    loading,
    error,
    refetch: fetchActivities,
  }
}