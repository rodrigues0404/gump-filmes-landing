import { Button } from '@/components/ui/button'
import { clearCorruptedSession } from '@/lib/supabase'

export const ClearAuthTokens = () => {
  const handleClearTokens = async () => {
    const confirm = window.confirm(
      'Isso vai limpar todos os tokens de autenticação e recarregar a página. Continuar?'
    )
    
    if (confirm) {
      await clearCorruptedSession()
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Button 
        onClick={handleClearTokens}
        variant="destructive"
        size="sm"
        className="opacity-50 hover:opacity-100"
      >
        Limpar Auth Tokens
      </Button>
    </div>
  )
}