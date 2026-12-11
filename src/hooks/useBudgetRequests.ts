import { useState, useEffect } from 'react'
import { BudgetService } from '@/services/budgetService'
import type { BudgetRequest } from '@/types/database'

// Hook para buscar solicitações de orçamento (admin)
export const useBudgetRequests = (options?: {
  page?: number
  limit?: number
  status?: string
  search?: string
  autoRefresh?: boolean
}) => {
  const [budgetRequests, setBudgetRequests] = useState<BudgetRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  })

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const result = await BudgetService.getBudgetRequests(options)
      setBudgetRequests(result.requests)
      setPagination({
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar solicitações')
    } finally {
      setLoading(false)
    }
  }

  const updateBudgetRequest = async (id: string, updates: Partial<BudgetRequest>) => {
    try {
      await BudgetService.updateBudgetRequest(id, updates)
      await fetchRequests() // Recarrega a lista
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar solicitação')
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [options?.page, options?.limit, options?.status, options?.search])

  // Auto refresh a cada 30 segundos se habilitado
  useEffect(() => {
    if (options?.autoRefresh) {
      const interval = setInterval(fetchRequests, 30000)
      return () => clearInterval(interval)
    }
  }, [options?.autoRefresh])

  return {
    budgetRequests,
    loading,
    error,
    pagination,
    refetch: fetchRequests,
    updateBudgetRequest,
  }
}

// Hook para buscar uma solicitação específica
export const useBudgetRequest = (id: string) => {
  const [request, setRequest] = useState<BudgetRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRequest = async () => {
      if (!id) return

      try {
        setLoading(true)
        const data = await BudgetService.getBudgetRequest(id)
        setRequest(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar solicitação')
      } finally {
        setLoading(false)
      }
    }

    fetchRequest()
  }, [id])

  return { request, loading, error }
}

// Hook para estatísticas de orçamentos
export const useBudgetStats = () => {
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true)
        const data = await BudgetService.getBudgetStats()
        setStats(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar estatísticas')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  return { stats, loading, error }
}

// Hook para submeter formulário de orçamento
export const useSubmitBudgetRequest = () => {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const submitRequest = async (
    data: Parameters<typeof BudgetService.createBudgetRequest>[0]
  ): Promise<boolean> => {
    try {
      setSubmitting(true)
      setError(null)
      setSuccess(false)

      await BudgetService.createBudgetRequest(data)
      setSuccess(true)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar solicitação')
      return false
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setError(null)
    setSuccess(false)
    setSubmitting(false)
  }

  return {
    submitRequest,
    submitting,
    error,
    success,
    reset,
  }
}