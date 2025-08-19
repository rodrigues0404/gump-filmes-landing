import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

interface AdminAuthState {
  user: User | null
  loading: boolean
  isAdmin: boolean
}

export const useAdminAuth = () => {
  const [authState, setAuthState] = useState<AdminAuthState>({
    user: null,
    loading: true,
    isAdmin: false
  })
  const navigate = useNavigate()

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('Error getting session:', error)
          setAuthState({ user: null, loading: false, isAdmin: false })
          return
        }

        if (session?.user) {
          const isAdmin = await checkAdminRole(session.user)
          setAuthState({
            user: session.user,
            loading: false,
            isAdmin
          })
        } else {
          setAuthState({ user: null, loading: false, isAdmin: false })
        }
      } catch (error) {
        console.error('Error in getInitialSession:', error)
        setAuthState({ user: null, loading: false, isAdmin: false })
      }
    }

    getInitialSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          const isAdmin = await checkAdminRole(session.user)
          setAuthState({
            user: session.user,
            loading: false,
            isAdmin
          })
        } else {
          setAuthState({ user: null, loading: false, isAdmin: false })
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const checkAdminRole = async (user: User): Promise<boolean> => {
    try {
      // For now, we'll check if the user email is in a list of admin emails
      // In a production app, you'd want to check a user_roles table or similar
      const adminEmails = [
        'admin@gumpfilmes.com',
        'luiz@gumpfilmes.com',
        // Add more admin emails as needed
      ]

      return adminEmails.includes(user.email || '')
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
      }

      return { data, error: null }
    } catch (error) {
      setAuthState(prev => ({ ...prev, loading: false }))
      return { data: null, error }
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
    signOut,
    requireAdmin
  }
}