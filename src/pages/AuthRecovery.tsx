import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { clearCorruptedSession } from '@/lib/supabase'
import { AlertTriangle, RefreshCw, LogIn, Settings } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export const AuthRecovery = () => {
  const [isClearing, setIsClearing] = useState(false)
  const navigate = useNavigate()

  const handleClearSession = async () => {
    setIsClearing(true)
    try {
      await clearCorruptedSession()
    } catch (error) {
      console.error('Erro ao limpar sessão:', error)
      // Fallback: limpeza manual
      localStorage.clear()
      sessionStorage.clear()
      window.location.href = '/admin/login'
    }
  }

  const handleGoToLogin = () => {
    navigate('/admin/login')
  }

  const handleClearBrowserData = () => {
    const confirmed = window.confirm(
      'Isso vai limpar TODOS os dados do browser para este site. Continuar?'
    )
    
    if (confirmed) {
      // Limpeza agressiva
      localStorage.clear()
      sessionStorage.clear()
      
      // Tentar limpar IndexedDB também
      if ('indexedDB' in window) {
        indexedDB.deleteDatabase('firebaseLocalStorageDb')
        indexedDB.deleteDatabase('supabase-js')
      }
      
      window.location.href = '/admin/login'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6 text-orange-600" />
          </div>
          <CardTitle>Problema de Autenticação</CardTitle>
          <p className="text-sm text-gray-600">
            Detectamos um problema com sua sessão. Vamos ajudar você a resolver.
          </p>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Button 
              onClick={handleClearSession}
              disabled={isClearing}
              className="w-full"
              variant="default"
            >
              {isClearing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Limpando...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Limpar Sessão e Tentar Novamente
                </>
              )}
            </Button>

            <Button 
              onClick={handleGoToLogin}
              variant="outline"
              className="w-full"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Ir para Login
            </Button>

            <Button 
              onClick={handleClearBrowserData}
              variant="destructive"
              className="w-full"
              size="sm"
            >
              <Settings className="w-4 h-4 mr-2" />
              Limpeza Completa (Último Recurso)
            </Button>
          </div>

          <div className="text-xs text-gray-500 text-center space-y-2">
            <p>
              <strong>Opção 1:</strong> Limpa apenas dados da sessão atual
            </p>
            <p>
              <strong>Opção 2:</strong> Volta para tela de login manual
            </p>
            <p>
              <strong>Opção 3:</strong> Remove todos os dados armazenados (mais agressivo)
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}