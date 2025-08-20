import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, clearCorruptedSession } from '@/lib/supabase'
import { UserService } from '@/services/userService'
import type { User } from '@supabase/supabase-js'

interface AdminAuthState {
  user: User | null
  loading: boolean
  isAdmin: boolean
}

export const useAdminAuth = (options?: { enableTimeout?: boolean }) => {
  const [authState, setAuthState] = useState<AdminAuthState>({
    user: null,
    loading: true,
    isAdmin: false
  })
  const navigate = useNavigate()
  const enableTimeout = options?.enableTimeout ?? true

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('Error getting session:', error)
          
          // Se for erro de refresh token, limpar sessão corrompida
          if (error.message.includes('Invalid Refresh Token') || 
              error.message.includes('Refresh Token Not Found')) {
            console.log('Detectado token corrompido, limpando sessão...')
            await clearCorruptedSession()
            return
          }
          
          setAuthState({ user: null, loading: false, isAdmin: false })
          return
        }

        if (session?.user) {
          console.log('✅ Sessão encontrada, verificando admin:', session.user.email)
          const isAdmin = await checkAdminRole(session.user)
          console.log('🔑 Admin check result:', isAdmin)
          setAuthState({
            user: session.user,
            loading: false,
            isAdmin
          })
        } else {
          console.log('❌ Nenhuma sessão encontrada')
          setAuthState({ user: null, loading: false, isAdmin: false })
        }
      } catch (error) {
        console.error('Error in getInitialSession:', error)
        // Se der erro, forçar estado de não autenticado
        setAuthState({ user: null, loading: false, isAdmin: false })
        
        // Se for erro crítico, limpar sessão
        if (error.message?.includes('Invalid') || error.message?.includes('Token')) {
          console.log('Erro crítico de token detectado, limpando sessão...')
          await clearCorruptedSession()
        }
      }
    }

    getInitialSession()

    // Timeout de segurança - apenas se habilitado e ainda em loading
    let safetyTimeout = null
    
    if (enableTimeout) {
      safetyTimeout = setTimeout(() => {
        // Só fazer reset se ainda estiver em loading
        setAuthState(currentState => {
          if (currentState.loading) {
            console.warn('useAdminAuth: Timeout de segurança atingido, forçando reset...')
            return { user: null, loading: false, isAdmin: false }
          }
          return currentState
        })
      }, 8000) // Aumentei para 8 segundos
    }

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          console.log('✅ Sessão encontrada, verificando admin:', session.user.email)
          const isAdmin = await checkAdminRole(session.user)
          console.log('🔑 Admin check result:', isAdmin)
          setAuthState({
            user: session.user,
            loading: false,
            isAdmin
          })
        } else {
          console.log('❌ Nenhuma sessão encontrada')
          setAuthState({ user: null, loading: false, isAdmin: false })
        }
      }
    )

    return () => {
      subscription.unsubscribe()
      if (safetyTimeout) clearTimeout(safetyTimeout)
    }
  }, [enableTimeout])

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
      setAuthState(prev => ({ ...prev, loading: true }))
      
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
      setAuthState(prev => ({ ...prev, loading: false }))
      return { data: null, error }
    }
  }

  const signUp = async (email: string, password: string, fullName?: string) => {
    try {
      // Não alterar loading state aqui, pois não afeta a sessão atual
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: 'admin'
          }
        }
      })

      if (error) throw error

      // Se o usuário foi criado com sucesso, adicionar à tabela admin_users
      if (data.user) {
        await UserService.createUserProfile(
          data.user.id,
          email,
          fullName || 'Usuário Admin',
          'admin'
        )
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

  const updatePassword = async (newPassword: string) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true }))
      
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) throw error

      return { data, error: null }
    } catch (error) {
      setAuthState(prev => ({ ...prev, loading: false }))
      return { data: null, error }
    } finally {
      setAuthState(prev => ({ ...prev, loading: false }))
    }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      navigate('/')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const requireAdmin = () => {
    if (!authState.loading && !authState.isAdmin) {
      navigate('/admin/login')
      return false
    }
    return true
  }

  return {
    ...authState,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    requireAdmin
  }
}