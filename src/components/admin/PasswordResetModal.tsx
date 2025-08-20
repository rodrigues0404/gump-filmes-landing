import { useState } from 'react'
import { useLoginAuth } from '@/hooks/useLoginAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Loader2, Mail, CheckCircle, AlertCircle } from 'lucide-react'

interface PasswordResetModalProps {
  open: boolean
  onClose: () => void
  userEmail?: string
  userName?: string
}

export const PasswordResetModal = ({ 
  open, 
  onClose, 
  userEmail = '', 
  userName = '' 
}: PasswordResetModalProps) => {
  const [email, setEmail] = useState(userEmail)
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  
  const { resetPassword } = useLoginAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!email.trim()) {
      setError('Email é obrigatório')
      return
    }

    if (!email.includes('@')) {
      setError('Email deve ter um formato válido')
      return
    }

    setError('')
    setSuccess('')
    setIsLoading(true)

    try {
      const { error } = await resetPassword(email.trim())
      
      if (error) {
        setError(error.message || 'Erro ao enviar email de reset')
      } else {
        setSuccess(`Email de redefinição de senha enviado para ${email}`)
        setEmail('')
        
        // Fechar modal após 2 segundos
        setTimeout(() => {
          onClose()
          setSuccess('')
        }, 2000)
      }
    } catch (err) {
      setError('Erro inesperado ao enviar email de reset')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setEmail(userEmail)
    setError('')
    setSuccess('')
    setIsLoading(false)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-orange-600" />
            Redefinir Senha
          </DialogTitle>
          <DialogDescription>
            {userName ? (
              <>Enviar email de redefinição de senha para <strong>{userName}</strong></>
            ) : (
              'Digite o email para enviar as instruções de redefinição de senha'
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="reset-email">Email do usuário</Label>
            <Input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
                setSuccess('')
              }}
              placeholder="usuario@gumpfilmes.com"
              required
              disabled={isLoading || !!success}
            />
            <p className="text-xs text-gray-500">
              Um email com instruções para redefinir a senha será enviado para este endereço
            </p>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !!success}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enviando...
                </>
              ) : success ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Enviado!
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Enviar Email
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}