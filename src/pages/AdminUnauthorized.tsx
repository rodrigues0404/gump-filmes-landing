import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldX, ArrowLeft, Home } from 'lucide-react'

const AdminUnauthorized = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <ShieldX className="h-8 w-8 text-red-600" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900">
          Acesso Negado
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Você não tem permissões para acessar esta área
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-red-600">Área Restrita</CardTitle>
            <CardDescription>
              Esta área é restrita apenas para administradores autorizados.
              Se você acredita que deveria ter acesso, entre em contato com o administrador do sistema.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col space-y-2">
              <Button asChild variant="default">
                <Link to="/">
                  <Home className="mr-2 h-4 w-4" />
                  Ir para o site
                </Link>
              </Button>
              
              <Button asChild variant="outline">
                <Link to="/admin/login">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Tentar fazer login novamente
                </Link>
              </Button>
            </div>

            <div className="pt-4 border-t">
              <p className="text-xs text-gray-500 text-center">
                Para solicitar acesso administrativo, entre em contato através do email:{' '}
                <a 
                  href="mailto:admin@gumpfilmes.com.br" 
                  className="text-blue-600 hover:underline"
                >
                  admin@gumpfilmes.com.br
                </a>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default AdminUnauthorized