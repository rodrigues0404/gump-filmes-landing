import React, { createContext, useContext, useEffect, useRef, useCallback, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { UserService } from '@/services/userService'
import type { User, AuthChangeEvent, Session } from '@supabase/supabase-js'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  isAdmin: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ data: any; error: any }>
  signUp: (email: string, password: string, fullName?: string) => Promise<{ data: any; error: any }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ data: any; error: any }>
  updatePassword: (newPassword: string) => Promise<{ data: any; error: any }>
  clearError: () => void
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

// Hook exportado separadamente para compatibilidade com Fast Refresh
function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: React.ReactNode
}

const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const mounted = useRef(true)
  const initialized = useRef(false)
  const adminCache = useRef<Map<string, { isAdmin: boolean; timestamp: number }>>(new Map())

  // Função para verificar admin role com cache inteligente
  const checkAdminRole = useCallback(async (user: User): Promise<boolean> => {
    const email = user.email || ''
    const now = Date.now()
    const CACHE_DURATION = 5 * 60 * 1000 // 5 minutos
    
    // Verificar cache primeiro
    const cached = adminCache.current.get(email)
    if (cached && (now - cached.timestamp) < CACHE_DURATION) {
      console.log('✅ Admin status recuperado do cache:', cached.isAdmin)
      return cached.isAdmin
    }
    
    try {
      console.log('🔍 Verificando permissões admin para:', email)
      
      // Emails hardcoded têm prioridade (instantâneo)
      const adminEmails = [
        'admin@gumpfilmes.com.br',
        'luiz@gumpfilmes.com.br',
      ]
      
      if (adminEmails.includes(email)) {
        console.log('✅ Admin confirmado via emails hardcoded')
        adminCache.current.set(email, { isAdmin: true, timestamp: now })
        return true
      }
      
      // Verificação rápida no banco (timeout de 2s)
      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(() => reject(new Error('Timeout')), 2000)
      })
      
      const adminCheckPromise = UserService.isUserAdmin(email)
      const isAdmin = await Promise.race([adminCheckPromise, timeoutPromise])
      
      console.log('✅ Admin status do banco:', isAdmin)
      adminCache.current.set(email, { isAdmin, timestamp: now })
      return isAdmin
    } catch (error) {
      console.warn('⚠️ Fallback para emails hardcoded:', error)
      
      // Fallback instantâneo para emails conhecidos
      const adminEmails = ['admin@gumpfilmes.com.br', 'luiz@gumpfilmes.com.br']
      const fallbackResult = adminEmails.includes(email)
      
      // Cache result negativo por menos tempo (1 minuto)
      adminCache.current.set(email, { isAdmin: fallbackResult, timestamp: now - (CACHE_DURATION - 60000) })
      return fallbackResult
    }
  }, [])

  // Função para processar sessão de forma segura
  const processSession = useCallback(async (session: Session | null) => {
    if (!mounted.current) return

    try {
      if (session?.user) {
        console.log('👤 Processando sessão para:', session.user.email)
        const adminStatus = await checkAdminRole(session.user)
        
        setUser(session.user)
        setSession(session)
        setIsAdmin(adminStatus)
        setError(null)
      } else {
        console.log('🚫 Nenhuma sessão ativa')
        setUser(null)
        setSession(null)
        setIsAdmin(false)
        setError(null)
      }
    } catch (error) {
      console.error('❌ Erro processando sessão:', error)
      setUser(null)
      setSession(null)
      setIsAdmin(false)
      setError(error instanceof Error ? error.message : 'Erro na verificação de autenticação')
    } finally {
      setLoading(false)
    }
  }, [checkAdminRole])

  // Handler para mudanças de autenticação seguindo melhores práticas do Supabase
  const handleAuthChange = useCallback(async (event: AuthChangeEvent, session: Session | null) => {
    if (!mounted.current) return

    console.log('🔄 Auth state change:', event, session?.user?.email)

    switch (event) {
      case 'SIGNED_IN':
      case 'TOKEN_REFRESHED':
        await processSession(session)
        break
      case 'SIGNED_OUT':
        setUser(null)
        setSession(null)
        setIsAdmin(false)
        setError(null)
        setLoading(false)
        break
      case 'PASSWORD_RECOVERY':
        console.log('Password recovery initiated')
        break
      case 'USER_UPDATED':
        if (session?.user) {
          setUser(session.user)
        }
        break
      default:
        console.log('Unhandled auth event:', event)
    }
  }, [processSession])

  // Função de login
  const signIn = useCallback(async (email: string, password: string) => {
    try {
      console.log('🔐 Tentando login para:', email)
      setError(null)
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        console.error('❌ Erro no login:', error)
        throw error
      }

      if (data.user) {
        const adminStatus = await checkAdminRole(data.user)
        if (!adminStatus) {
          console.warn('🚫 Usuário não tem permissões de admin')
          await supabase.auth.signOut()
          throw new Error('Acesso negado. Você não tem permissões de administrador.')
        }
        
        // Atualizar último login
        try {
          await UserService.updateLastSignIn(data.user.id)
          console.log('✅ Último login atualizado')
        } catch (updateError) {
          console.warn('⚠️ Erro atualizando último login:', updateError)
        }
        
        console.log('✅ Login realizado com sucesso')
      }

      return { data, error: null }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro no login'
      setError(errorMessage)
      return { data: null, error }
    }
  }, [checkAdminRole])

  // Função de cadastro
  const signUp = useCallback(async (email: string, password: string, fullName?: string) => {
    try {
      setLoading(true)
      setError(null)
      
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
      const errorMessage = error instanceof Error ? error.message : 'Erro no cadastro'
      setError(errorMessage)
      setLoading(false)
      return { data: null, error }
    }
  }, [])

  // Função de logout
  const signOut = useCallback(async () => {
    try {
      console.log('👋 Fazendo logout')
      setLoading(true)
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      // O state será atualizado automaticamente pelo listener
    } catch (error) {
      console.error('❌ Erro no logout:', error)
      setError('Erro ao fazer logout')
      setLoading(false)
    }
  }, [])

  // Função de reset de senha
  const resetPassword = useCallback(async (email: string) => {
    try {
      console.log('🔑 Enviando reset de senha para:', email)
      
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/reset-password`
      })

      if (error) {
        console.error('❌ Erro enviando reset:', error)
        return { data: null, error }
      }

      console.log('✅ Email de reset enviado')
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }, [])

  // Função de atualização de senha
  const updatePassword = useCallback(async (newPassword: string) => {
    try {
      setLoading(true)
      setError(null)
      
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro atualizando senha'
      setError(errorMessage)
      return { data: null, error }
    } finally {
      setLoading(false)
    }
  }, [])

  // Função para limpar erro
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Função para refreshar sessão manualmente
  const refreshSession = useCallback(async () => {
    try {
      const { data: { session }, error } = await supabase.auth.refreshSession()
      if (error) throw error
      await processSession(session)
    } catch (error) {
      console.error('Erro refreshing session:', error)
      setError('Erro ao atualizar sessão')
    }
  }, [processSession])

  // Inicialização otimizada seguindo melhores práticas do Supabase v2
  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    mounted.current = true

    let subscription: any = null

    const initializeAuth = () => {
      try {
        console.log('🚀 Inicializando contexto de autenticação (otimizado)...')
        
        // 1. Setup listener primeiro para capturar todas as mudanças
        const { data } = supabase.auth.onAuthStateChange(handleAuthChange)
        subscription = data.subscription

        // 2. Obter sessão IMEDIATAMENTE sem await (v2 best practice)
        // getSession() retorna instantaneamente a sessão do localStorage
        supabase.auth.getSession().then(({ data: { session }, error }) => {
          if (!mounted.current) return
          
          if (error) {
            console.error('❌ Erro obtendo sessão:', error)
            setUser(null)
            setSession(null)
            setIsAdmin(false)
            setError(null)
            setLoading(false)
            return
          }

          // 3. Processar sessão de forma não-bloqueante
          if (session) {
            processSession(session)
          } else {
            // Não há sessão - parar loading imediatamente
            setUser(null)
            setSession(null)
            setIsAdmin(false)
            setError(null)
            setLoading(false)
          }
        })
      } catch (error) {
        console.error('❌ Erro na inicialização do auth context:', error)
        setUser(null)
        setSession(null)
        setIsAdmin(false)
        setError(null)
        setLoading(false)
      }
    }

    // Inicializar sincronamente (sem await)
    initializeAuth()

    // Cleanup
    return () => {
      mounted.current = false
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [handleAuthChange, processSession])

  const value: AuthContextType = {
    user,
    session,
    loading,
    isAdmin,
    error,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    clearError,
    refreshSession
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Exportações nomeadas para compatibilidade com Fast Refresh
export { useAuth, AuthProvider }