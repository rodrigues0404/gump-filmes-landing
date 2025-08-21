import { supabase } from '@/lib/supabase'
import { UserService } from '@/services/userService'
import type { User } from '@supabase/supabase-js'

// Hook simplificado para login nas páginas de autenticação
export const useLoginAuth = () => {
  const checkAdminRole = async (user: User): Promise<boolean> => {
    try {
      const isAdmin = await UserService.isUserAdmin(user.email || '')
      
      if (!isAdmin) {
        const adminEmails = ['admin@gumpfilmes.com.br', 'luiz@gumpfilmes.com.br']
        return adminEmails.includes(user.email || '')
      }
      
      return isAdmin
    } catch (error) {
      console.error('Erro verificando admin role:', error)
      return false
    }
  }

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) throw error

      if (data.user) {
        const isAdmin = await checkAdminRole(data.user)
        if (!isAdmin) {
          await supabase.auth.signOut()
          throw new Error('Acesso negado. Você não tem permissões de administrador.')
        }
        
        try {
          await UserService.updateLastSignIn(data.user.id)
        } catch (updateError) {
          console.warn('Erro atualizando último login:', updateError)
        }
      }

      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const resetPassword = async (email: string) => {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/reset-password`
      })

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  return {
    signIn,
    resetPassword
  }
}