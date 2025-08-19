import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '@/components/ui/dialog'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { 
  Search, 
  Eye, 
  Edit, 
  Trash2, 
  Mail, 
  Phone, 
  MessageSquare,
  Calendar,
  Building,
  User,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw
} from 'lucide-react'
import { useBudgetRequests, useBudgetStats } from '@/hooks/useBudgetRequests'
import { BudgetService } from '@/services/budgetService'
import { useToast } from '@/hooks/use-toast'
import type { BudgetRequest } from '@/types/database'

export const BudgetRequestsManager = () => {
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRequest, setSelectedRequest] = useState<BudgetRequest | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isResponseModalOpen, setIsResponseModalOpen] = useState(false)
  const [responseData, setResponseData] = useState({
    status: '',
    notes: '',
    estimatedValue: '',
    respondedBy: ''
  })

  const { requests, loading, pagination, refetch } = useBudgetRequests({
    status: selectedStatus,
    search: searchTerm,
    autoRefresh: true
  })

  const { stats, loading: statsLoading } = useBudgetStats()
  const { toast } = useToast()

  // Função para obter cor do status
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500'
      case 'in_progress': return 'bg-blue-500'
      case 'sent': return 'bg-purple-500'
      case 'approved': return 'bg-green-500'
      case 'rejected': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  // Função para obter texto do status
  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pendente'
      case 'in_progress': return 'Em Andamento'
      case 'sent': return 'Enviado'
      case 'approved': return 'Aprovado'
      case 'rejected': return 'Rejeitado'
      default: return status
    }
  }

  // Função para formatar data
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Função para formatar valor
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  // Abrir modal de detalhes
  const openDetailModal = (request: BudgetRequest) => {
    setSelectedRequest(request)
    setIsDetailModalOpen(true)
  }

  // Abrir modal de resposta
  const openResponseModal = (request: BudgetRequest) => {
    setSelectedRequest(request)
    setResponseData({
      status: request.status,
      notes: request.response_notes || '',
      estimatedValue: request.estimated_value?.toString() || '',
      respondedBy: request.responded_by || ''
    })
    setIsResponseModalOpen(true)
  }

  // Salvar resposta
  const handleSaveResponse = async () => {
    if (!selectedRequest) return

    try {
      await BudgetService.updateBudgetRequestStatus(
        selectedRequest.id,
        responseData.status as any,
        responseData.notes,
        responseData.estimatedValue ? parseFloat(responseData.estimatedValue) : undefined,
        responseData.respondedBy
      )

      toast({
        title: 'Sucesso!',
        description: 'Resposta salva com sucesso',
      })

      setIsResponseModalOpen(false)
      refetch()
    } catch (error) {
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Erro ao salvar resposta',
        variant: 'destructive'
      })
    }
  }

  // Deletar solicitação
  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja deletar esta solicitação?')) return

    try {
      await BudgetService.deleteBudgetRequest(id)
      toast({
        title: 'Sucesso!',
        description: 'Solicitação deletada com sucesso',
      })
      refetch()
    } catch (error) {
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Erro ao deletar solicitação',
        variant: 'destructive'
      })
    }
  }

  if (loading || statsLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Carregando solicitações...</span>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Estatísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <MessageSquare className="h-4 w-4 text-blue-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-yellow-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Pendentes</p>
                  <p className="text-2xl font-bold">{stats.pending}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-4 w-4 text-blue-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Em Andamento</p>
                  <p className="text-2xl font-bold">{stats.inProgress}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Mail className="h-4 w-4 text-purple-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Enviados</p>
                  <p className="text-2xl font-bold">{stats.sent}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Aprovados</p>
                  <p className="text-2xl font-bold">{stats.approved}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle>Solicitações de Orçamento</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Label htmlFor="search">Buscar</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Buscar por nome, email ou empresa..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pending">Pendentes</SelectItem>
                  <SelectItem value="in_progress">Em Andamento</SelectItem>
                  <SelectItem value="sent">Enviados</SelectItem>
                  <SelectItem value="approved">Aprovados</SelectItem>
                  <SelectItem value="rejected">Rejeitados</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tabela */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Projeto</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Orçamento</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{request.name}</p>
                        <p className="text-sm text-muted-foreground">{request.email}</p>
                        {request.company && (
                          <p className="text-xs text-muted-foreground">{request.company}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium capitalize">{request.project_type.replace('_', ' ')}</p>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {request.project_description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getStatusColor(request.status)} text-white`}>
                        {getStatusText(request.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDate(request.created_at)}
                    </TableCell>
                    <TableCell>
                      {request.budget_range && (
                        <span className="text-sm">{request.budget_range.replace('_', ' ')}</span>
                      )}
                      {request.estimated_value && (
                        <p className="text-sm font-medium text-green-600">
                          {formatCurrency(request.estimated_value)}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openDetailModal(request)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openResponseModal(request)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(request.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Paginação */}
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-muted-foreground">
              Mostrando {requests.length} de {pagination.total} solicitações
            </p>
            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page === 1}
              >
                Anterior
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page === pagination.totalPages}
              >
                Próximo
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal de Detalhes */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes da Solicitação</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nome</Label>
                  <p className="font-medium">{selectedRequest.name}</p>
                </div>
                <div>
                  <Label>Email</Label>
                  <p className="font-medium">{selectedRequest.email}</p>
                </div>
                <div>
                  <Label>Telefone</Label>
                  <p className="font-medium">{selectedRequest.phone || 'Não informado'}</p>
                </div>
                <div>
                  <Label>Empresa</Label>
                  <p className="font-medium">{selectedRequest.company || 'Não informado'}</p>
                </div>
              </div>
              
              <div>
                <Label>Tipo de Projeto</Label>
                <p className="font-medium capitalize">{selectedRequest.project_type.replace('_', ' ')}</p>
              </div>
              
              <div>
                <Label>Descrição do Projeto</Label>
                <p className="text-sm">{selectedRequest.project_description}</p>
              </div>
              
              {selectedRequest.additional_info && (
                <div>
                  <Label>Informações Adicionais</Label>
                  <p className="text-sm">{selectedRequest.additional_info}</p>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Faixa de Orçamento</Label>
                  <p className="font-medium">{selectedRequest.budget_range || 'Não informado'}</p>
                </div>
                <div>
                  <Label>Prazo</Label>
                  <p className="font-medium">
                    {selectedRequest.deadline 
                      ? new Date(selectedRequest.deadline).toLocaleDateString('pt-BR')
                      : 'Não informado'
                    }
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Resposta */}
      <Dialog open={isResponseModalOpen} onOpenChange={setIsResponseModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Responder Solicitação</DialogTitle>
            <DialogDescription>
              Atualize o status e adicione informações sobre o orçamento
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Status</Label>
              <Select 
                value={responseData.status} 
                onValueChange={(value) => setResponseData(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="in_progress">Em Andamento</SelectItem>
                  <SelectItem value="sent">Enviado</SelectItem>
                  <SelectItem value="approved">Aprovado</SelectItem>
                  <SelectItem value="rejected">Rejeitado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Valor Estimado (R$)</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={responseData.estimatedValue}
                onChange={(e) => setResponseData(prev => ({ ...prev, estimatedValue: e.target.value }))}
              />
            </div>
            
            <div>
              <Label>Respondido por</Label>
              <Input
                placeholder="Nome do responsável"
                value={responseData.respondedBy}
                onChange={(e) => setResponseData(prev => ({ ...prev, respondedBy: e.target.value }))}
              />
            </div>
            
            <div>
              <Label>Observações</Label>
              <Textarea
                placeholder="Notas internas sobre o orçamento..."
                value={responseData.notes}
                onChange={(e) => setResponseData(prev => ({ ...prev, notes: e.target.value }))}
                rows={4}
              />
            </div>
            
            <Button onClick={handleSaveResponse} className="w-full">
              Salvar Resposta
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}