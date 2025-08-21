import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { clearCorruptedSession } from '@/lib/supabase'
import { Loader2, AlertCircle } from 'lucide-react'

interface ProtectedAdminRouteProps {
  children: React.ReactNode
}

const ProtectedAdminRoute: React.FC<ProtectedAdminRouteProps> = ({ children }) => {
  const { user, loading, isAdmin, error, clearError } = useAuth()
  const location = useLocation()

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center space-y-4 max-w-md mx-auto p-6">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
          <p className="text-gray-600">Verificando autenticação...</p>
          <div className="text-xs text-gray-400">
            Se esta tela não desaparecer em alguns segundos, 
            <button 
              onClick={() => clearCorruptedSession()}
              className="text-blue-600 hover:underline ml-1 transition-colors"
            >
              clique aqui para limpar sessão
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Show error state if there's an authentication error
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center space-y-4 max-w-md mx-auto p-6">
          <AlertCircle className="h-8 w-8 mx-auto text-red-500" />
          <div>
            <p className="text-gray-800 font-medium">Erro na autenticação</p>
            <p className="text-gray-600 text-sm mt-1">{error}</p>
          </div>
          <div className="space-x-2">
            <button 
              onClick={() => {
                clearError()
                window.location.href = '/admin/login'
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Tentar novamente
            </button>
            <button 
              onClick={async () => {
                await clearCorruptedSession()
                clearError()
                window.location.href = '/admin/login'
              }}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              Limpar sessão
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