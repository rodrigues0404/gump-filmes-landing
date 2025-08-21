import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, clearCorruptedSession, isTokenCorrupted } from '@/lib/supabase'
import { UserService } from '@/services/userService'
import type { User, AuthChangeEvent, Session } from '@supabase/supabase-js'

interface AdminAuthState {
  user: User | null
  loading: boolean
  isAdmin: boolean
  error: string | null
}

export const useAdminAuth = (options?: { enableTimeout?: boolean }) => {
  const [authState, setAuthState] = useState<AdminAuthState>({
    user: null,
    loading: true,
    isAdmin: false,
    error: null
  })
  const navigate = useNavigate()
  const enableTimeout = options?.enableTimeout ?? true
  const mounted = useRef(true)
  const initializingRef = useRef(false)

  // Função para atualizar estado de forma segura
  const safeSetAuthState = useCallback((newState: Partial<AdminAuthState>) => {
    if (mounted.current) {
      setAuthState(prev => ({ ...prev, ...newState }))
    }
  }, [])

  // Função para verificar admin role
  const checkAdminRole = useCallback(async (user: User): Promise<boolean> => {
    try {
      const isAdmin = await UserService.isUserAdmin(user.email || '')
      
      if (!isAdmin) {
        const adminEmails = ['admin@gumpfilmes.com.br', 'luiz@gumpfilmes.com.br']
        return adminEmails.includes(user.email || '')
      }
      
      return isAdmin
    } catch (error) {
      console.error('❌ Erro verificando admin role:', error)
      return false
    }
  }, [])

  // Função para processar sessão
  const processSession = useCallback(async (session: Session | null) => {
    if (!mounted.current) return

    try {
      if (session?.user) {
        const isAdmin = await checkAdminRole(session.user)
        
        safeSetAuthState({
          user: session.user,
          loading: false,
          isAdmin,
          error: null
        })
      } else {
        safeSetAuthState({
          user: null,
          loading: false,
          isAdmin: false,
          error: null
        })
      }
    } catch (error) {
      console.error('❌ Erro processando sessão:', error)
      safeSetAuthState({
        user: null,
        loading: false,
        isAdmin: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      })
    }
  }, [checkAdminRole, safeSetAuthState])

  // Handler para mudanças de autenticação
  const handleAuthChange = useCallback(async (event: AuthChangeEvent, session: Session | null) => {
    if (!mounted.current) return
    
    // Processar todos os eventos, incluindo TOKEN_REFRESHED para manter o estado
    await processSession(session)
  }, [processSession])

  useEffect(() => {
    // Prevenir múltiplas inicializações
    if (initializingRef.current) {
      return
    }

    initializingRef.current = true
    mounted.current = true

    let subscription: any = null

    // Inicialização otimizada sem bloqueio
    const initializeAuth = () => {
      try {
        // Setup listener primeiro
        const { data } = supabase.auth.onAuthStateChange(handleAuthChange)
        subscription = data.subscription

        // Obter sessão de forma não-bloqueante
        supabase.auth.getSession().then(({ data: { session }, error }) => {
          if (!mounted.current) return

          if (error && isTokenCorrupted(error)) {
            clearCorruptedSession()
            safeSetAuthState({ user: null, loading: false, isAdmin: false, error: null })
            return
          }

          // Processar sessão sem await
          if (session) {
            processSession(session)
          } else {
            safeSetAuthState({ user: null, loading: false, isAdmin: false, error: null })
          }
        }).finally(() => {
          initializingRef.current = false
        })
      } catch (error) {
        console.error('Erro na inicialização auth:', error)
        safeSetAuthState({
          user: null,
          loading: false,
          isAdmin: false,
          error: 'Erro na verificação de autenticação'
        })
        initializingRef.current = false
      }
    }

    // Inicializar sincronamente
    initializeAuth()

    // Cleanup
    return () => {
      mounted.current = false
      initializingRef.current = false
      if (subscription) subscription.unsubscribe()
    }
  }, [])

  // Funções de autenticação
  const signIn = async (email: string, password: string) => {
    try {
      safeSetAuthState({ loading: true, error: null })
      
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
      safeSetAuthState({ loading: false, error: error instanceof Error ? error.message : 'Erro no login' })
      return { data: null, error }
    }
  }

  const signUp = async (email: string, password: string, fullName?: string) => {
    try {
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

      if (data.user) {
        try {
          await UserService.createUserProfile(
            data.user.id,
            email,
            fullName || 'Usuário Admin',
            'admin'
          )
        } catch (profileError) {
          console.warn('Erro criando perfil do usuário:', profileError)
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

  const updatePassword = async (newPassword: string) => {
    try {
      safeSetAuthState({ loading: true, error: null })
      
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      safeSetAuthState({ loading: false, error: error instanceof Error ? error.message : 'Erro atualizando senha' })
      return { data: null, error }
    } finally {
      safeSetAuthState({ loading: false })
    }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      navigate('/')
    } catch (error) {
      console.error('Erro no logout:', error)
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