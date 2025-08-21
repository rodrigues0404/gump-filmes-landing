import { useState, useCallback, useRef } from 'react'
import type { User } from '@supabase/supabase-js'

interface AuthState {
  user: User | null
  loading: boolean
  isAdmin: boolean
  error: string | null
}

export const useAuthState = (initialState?: Partial<AuthState>) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    isAdmin: false,
    error: null,
    ...initialState
  })
  
  const mounted = useRef(true)

  // Função para atualizar estado de forma segura
  const updateState = useCallback((newState: Partial<AuthState>) => {
    if (mounted.current) {
      setState(prev => ({ ...prev, ...newState }))
    }
  }, [])

  // Função para resetar estado
  const resetState = useCallback(() => {
    updateState({
      user: null,
      loading: false,
      isAdmin: false,
      error: null
    })
  }, [updateState])

  // Função para marcar como loading
  const setLoading = useCallback((loading: boolean) => {
    updateState({ loading })
  }, [updateState])

  // Função para definir erro
  const setError = useCallback((error: string | null) => {
    updateState({ error, loading: false })
  }, [updateState])

  // Função para definir usuário autenticado
  const setAuthenticated = useCallback((user: User, isAdmin: boolean) => {
    updateState({
      user,
      isAdmin,
      loading: false,
      error: null
    })
  }, [updateState])

  return {
    ...state,
    updateState,
    resetState,
    setLoading,
    setError,
    setAuthenticated,
    mounted
  }
}