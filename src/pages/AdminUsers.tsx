import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { UserService, type AdminUserProfile } from '@/services/userService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PasswordResetModal } from '@/components/admin/PasswordResetModal'
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { 
  UserPlus, 
  Search, 
  Mail, 
  Calendar,
  Shield,
  Loader2,
  AlertCircle,
  MoreHorizontal,
  Key
} from 'lucide-react'
// Usar AdminUserProfile do serviço
type AdminUser = AdminUserProfile

const AdminUsers = () => {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [filteredUsers, setFilteredUsers] = useState<AdminUser[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  
  const { isAdmin } = useAdminAuth()

  useEffect(() => {
    if (isAdmin) {
      fetchUsers()
    }
  }, [isAdmin])

  useEffect(() => {
    // Filtrar usuários baseado no termo de busca
    const filtered = users.filter(user => 
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.full_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredUsers(filtered)
  }, [users, searchTerm])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError('')

      // Buscar usuários da tabela admin_users
      const { data, error } = await UserService.getUsers()
      
      if (error) {
        console.error('Erro ao buscar usuários:', error)
        setError('Erro ao carregar usuários.')
      } else {
        setUsers(data)
      }
    } catch (err) {
      console.error('Erro ao buscar usuários:', err)
      setError('Erro ao carregar usuários.')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = (user: AdminUser) => {
    setSelectedUser(user)
    setResetModalOpen(true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (user: AdminUser) => {
    if (user.email_confirmed_at) {
      return <Badge variant="default">Confirmado</Badge>
    } else {
      return <Badge variant="secondary">Pendente</Badge>
    }
  }

  const getActiveBadge = (user: AdminUser) => {
    if (user.is_active) {
      return <Badge variant="default">Ativo</Badge>
    } else {
      return <Badge variant="destructive">Inativo</Badge>
    }
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Acesso Negado</h3>
              <p className="mt-1 text-sm text-gray-500">
                Você não tem permissão para acessar esta página.
              </p>
              <Link to="/admin" className="mt-4 inline-block">
                <Button variant="outline">Voltar ao Admin</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Gerenciar Usuários
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Gerencie usuários administradores do sistema
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <Link to="/admin/users/register">
                <Button>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Cadastrar Usuário
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Busca */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Buscar por email ou nome..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Lista de Usuários */}
        <Card>
          <CardHeader>
            <CardTitle>Usuários ({filteredUsers.length})</CardTitle>
            <CardDescription>
              Lista de todos os usuários administradores
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="ml-2">Carregando usuários...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8">
                <UserPlus className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  {searchTerm ? 'Nenhum usuário encontrado' : 'Nenhum usuário cadastrado'}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchTerm 
                    ? 'Tente alterar os termos da busca.' 
                    : 'Comece cadastrando o primeiro usuário administrador.'
                  }
                </p>
                {!searchTerm && (
                  <Link to="/admin/users/register" className="mt-4 inline-block">
                    <Button>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Cadastrar Primeiro Usuário
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Permissão</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Último Login</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                              <span className="text-orange-600 font-medium text-sm">
                                {user.full_name?.[0]?.toUpperCase() || 
                                 user.email?.[0]?.toUpperCase() || '?'}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">
                                {user.full_name || 'Nome não informado'}
                              </div>
                              <div className="text-sm text-gray-500 flex items-center">
                                <Mail className="mr-1 h-3 w-3" />
                                {user.email}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(user)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {user.role === 'admin' ? (
                              <Badge variant="outline" className="text-orange-600 border-orange-200">
                                <Shield className="mr-1 h-3 w-3" />
                                Admin
                              </Badge>
                            ) : (
                              <Badge variant="secondary">Usuário</Badge>
                            )}
                            {getActiveBadge(user)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-gray-500 flex items-center">
                            <Calendar className="mr-1 h-3 w-3" />
                            {formatDate(user.created_at)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-gray-500">
                            {user.last_sign_in_at 
                              ? formatDate(user.last_sign_in_at)
                              : 'Nunca fez login'
                            }
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem 
                                  onClick={() => handleResetPassword(user)}
                                  className="text-orange-600"
                                >
                                  <Key className="mr-2 h-4 w-4" />
                                  Redefinir Senha
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-6 text-center">
          <Link to="/admin" className="text-sm text-gray-600 hover:text-gray-900">
            ← Voltar ao Painel Admin
          </Link>
        </div>
      </div>

      {/* Modal de Reset de Senha */}
      <PasswordResetModal
        open={resetModalOpen}
        onClose={() => {
          setResetModalOpen(false)
          setSelectedUser(null)
        }}
        userEmail={selectedUser?.email || ''}
        userName={selectedUser?.full_name || selectedUser?.email || ''}
      />
    </div>
  )
}

export default AdminUsers