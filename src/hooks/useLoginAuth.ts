import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { UserService } from '@/services/userService'
import type { User } from '@supabase/supabase-js'

// Hook simples para login sem timeout nem verificações complexas
export const useLoginAuth = () => {
  const checkAdminRole = async (user: User): Promise<boolean> => {
    try {
      // Verificar na tabela admin_users se o usuário é admin
      const isAdmin = await UserService.isUserAdmin(user.email || '')
      
      // Se não encontrou na tabela, verificar emails padrão (fallback)
      if (!isAdmin) {
        const adminEmails = [
          'admin@gumpfilmes.com',
          'luiz@gumpfilmes.com',
        ]
        return adminEmails.includes(user.email || '')
      }
      
      return isAdmin
    } catch (error) {
      console.error('Error checking admin role:', error)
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
        
        // Atualizar último login
        await UserService.updateLastSignIn(data.user.id)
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