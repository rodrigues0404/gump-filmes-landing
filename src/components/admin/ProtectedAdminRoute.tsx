import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { clearCorruptedSession } from '@/lib/supabase'
import { Loader2 } from 'lucide-react'

interface ProtectedAdminRouteProps {
  children: React.ReactNode
}

const ProtectedAdminRoute: React.FC<ProtectedAdminRouteProps> = ({ children }) => {
  const { user, loading, isAdmin } = useAdminAuth()
  const location = useLocation()
  const [timeoutReached, setTimeoutReached] = useState(false)

  // Timeout de segurança para evitar loading infinito
  useEffect(() => {
    let timer = null
    
    if (loading && !user) {
      timer = setTimeout(() => {
        console.warn('Auth timeout atingido, redirecionando para recuperação...')
        setTimeoutReached(true)
      }, 8000) // 8 segundos
    }

    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [loading, user])

  // Se usuário foi autenticado, limpar timeout
  useEffect(() => {
    if (user && !loading) {
      setTimeoutReached(false)
    }
  }, [user, loading])

  // Se timeout foi atingido, redirecionar para página de recuperação
  if (timeoutReached) {
    return <Navigate to="/admin/auth-recovery" replace />
  }

  // Show loading spinner while checking authentication
  if (loading && !timeoutReached) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Verificando autenticação...</p>
          <div className="text-xs text-gray-400">
            Se esta tela não desaparecer em alguns segundos, 
            <button 
              onClick={() => clearCorruptedSession()}
              className="text-blue-600 hover:underline ml-1"
            >
              clique aqui para reiniciar
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  // Redirect to unauthorized if not admin
  if (!isAdmin) {
    return <Navigate to="/admin/unauthorized" replace />
  }

  // Render children if authenticated and admin
  return <>{children}</>
}

export default ProtectedAdminRoute