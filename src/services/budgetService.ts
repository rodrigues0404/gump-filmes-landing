import { supabase } from '@/lib/supabase'
import type { BudgetRequest, BudgetRequestInsert, BudgetRequestUpdate } from '@/types/database'

// Serviço para gerenciar solicitações de orçamento
export class BudgetService {
  // Criar nova solicitação de orçamento
  static async createBudgetRequest(data: Omit<BudgetRequestInsert, 'ip_address' | 'user_agent' | 'source'>): Promise<BudgetRequest> {
    // Adicionar metadados automaticamente
    const requestData: BudgetRequestInsert = {
      ...data,
      source: 'website',
      user_agent: navigator.userAgent,
      // IP será capturado pelo servidor se necessário
    }

    const { data: budgetRequest, error } = await supabase
      .from('budget_requests')
      .insert(requestData)
      .select()
      .single()

    if (error) throw error

    /*
    // Enviar emails acionando a Edge Function de forma assíncrona
    try {
      supabase.functions.invoke('send-budget-emails', {
        body: { record: budgetRequest }
      }).catch(err => {
        console.error('Erro assíncrono ao acionar Edge Function para envio de emails:', err)
      })
    } catch (emailError) {
      console.error('Erro ao acionar Edge Function para envio de emails:', emailError)
    }
    */

    return budgetRequest
  }

  // Buscar solicitações de orçamento (para admin)
  static async getBudgetRequests(options?: {
    page?: number
    limit?: number
    status?: string
    search?: string
  }) {
    const page = options?.page || 1
    const limit = options?.limit || 10
    const offset = (page - 1) * limit

    let query = supabase
      .from('budget_requests')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (options?.status && options.status !== 'all') {
      query = query.eq('status', options.status)
    }

    if (options?.search) {
      query = query.or(`name.ilike.%${options.search}%,email.ilike.%${options.search}%,company.ilike.%${options.search}%`)
    }

    const { data, error, count } = await query

    if (error) throw error

    return {
      requests: data || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    }
  }

  // Buscar solicitação específica
  static async getBudgetRequest(id: string): Promise<BudgetRequest> {
    const { data, error } = await supabase
      .from('budget_requests')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  }

  // Atualizar status da solicitação
  static async updateBudgetRequestStatus(
    id: string, 
    status: BudgetRequest['status'],
    responseNotes?: string,
    estimatedValue?: number,
    respondedBy?: string
  ): Promise<BudgetRequest> {
    const updateData: BudgetRequestUpdate = {
      status,
      response_notes: responseNotes,
      estimated_value: estimatedValue,
      responded_by: respondedBy,
      responded_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('budget_requests')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  // Atualizar solicitação completa
  static async updateBudgetRequest(id: string, data: BudgetRequestUpdate): Promise<BudgetRequest> {
    const { data: budgetRequest, error } = await supabase
      .from('budget_requests')
      .update(data)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return budgetRequest
  }

  // Deletar solicitação
  static async deleteBudgetRequest(id: string): Promise<void> {
    const { error } = await supabase
      .from('budget_requests')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  // Estatísticas para dashboard
  static async getBudgetStats() {
    const { data: stats, error } = await supabase
      .from('budget_requests')
      .select('status, project_type, created_at')

    if (error) throw error

    const total = stats?.length || 0
    const pending = stats?.filter(s => s.status === 'pending').length || 0
    const inProgress = stats?.filter(s => s.status === 'in_progress').length || 0
    const sent = stats?.filter(s => s.status === 'sent').length || 0
    const approved = stats?.filter(s => s.status === 'approved').length || 0

    // Estatísticas por tipo de projeto
    const projectTypes = stats?.reduce((acc, item) => {
      acc[item.project_type] = (acc[item.project_type] || 0) + 1
      return acc
    }, {} as Record<string, number>) || {}

    // Solicitações por mês (últimos 6 meses)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    
    const recentRequests = stats?.filter(s => 
      new Date(s.created_at) >= sixMonthsAgo
    ) || []

    return {
      total,
      pending,
      inProgress,
      sent,
      approved,
      projectTypes,
      recentCount: recentRequests.length,
    }
  }

  // Validar email
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  // Validar telefone brasileiro
  static validatePhone(phone: string): boolean {
    const phoneRegex = /^(\+55\s?)?(\(?\d{2}\)?\s?)?\d{4,5}-?\d{4}$/
    return phoneRegex.test(phone.replace(/\s/g, ''))
  }

  // Formatar telefone
  static formatPhone(phone: string): string {
    const cleaned = phone.replace(/\D/g, '')
    
    if (cleaned.length === 11) {
      return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
    } else if (cleaned.length === 10) {
      return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
    }
    
    return phone
  }
}