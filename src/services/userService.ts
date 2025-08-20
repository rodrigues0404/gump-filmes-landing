import { supabase } from '@/lib/supabase'

// Interface para usuários administrativos
export interface AdminUserProfile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'user'
  is_active: boolean
  created_at: string
  updated_at: string
  last_sign_in_at?: string
  email_confirmed_at?: string
}

export class UserService {
  // Criar perfil de usuário após signup
  static async createUserProfile(userId: string, email: string, fullName: string, role: 'admin' | 'user' = 'admin') {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .insert({
          id: userId,
          email,
          full_name: fullName,
          role,
          is_active: true
        })
        .select()
        .single()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Buscar todos os usuários administrativos
  static async getUsers() {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      return { data: data || [], error: null }
    } catch (error) {
      return { data: [], error }
    }
  }

  // Atualizar perfil de usuário
  static async updateUserProfile(userId: string, updates: Partial<AdminUserProfile>) {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Marcar último login
  static async updateLastSignIn(userId: string) {
    try {
      const { error } = await supabase
        .from('admin_users')
        .update({
          last_sign_in_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)

      return { error }
    } catch (error) {
      return { error }
    }
  }

  // Verificar se é admin
  static async isUserAdmin(email: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('role, is_active')
        .eq('email', email)
        .eq('is_active', true)
        .single()

      if (error || !data) return false
      return data.role === 'admin'
    } catch {
      return false
    }
  }

  // Buscar usuário por email
  static async getUserByEmail(email: string) {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('*')
        .eq('email', email)
        .single()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }
}