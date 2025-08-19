import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useBudgetRequests } from '@/hooks/useBudgetRequests'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Eye, MessageSquare, DollarSign, Calendar, User, Building, Phone, Mail } from 'lucide-react'
import type { BudgetRequest } from '@/types/database'

const AdminBudgets = () => {
  const { budgetRequests, loading, updateBudgetRequest } = useBudgetRequests()
  const [selectedRequest, setSelectedRequest] = useState<BudgetRequest | null>(null)
  const [responseNotes, setResponseNotes] = useState('')
  const [estimatedValue, setEstimatedValue] = useState('')
  const [newStatus, setNewStatus] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'in_progress': return 'bg-blue-100 text-blue-800'
      case 'sent': return 'bg-purple-100 text-purple-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Pendente'
      case 'in_progress': return 'Em Andamento'
      case 'sent': return 'Enviado'
      case 'approved': return 'Aprovado'
      case 'rejected': return 'Rejeitado'
      default: return status
    }
  }

  const filteredRequests = budgetRequests.filter(request => 
    filterStatus === 'all' || request.status === filterStatus
  )

  const handleUpdateRequest = async () => {
    if (!selectedRequest) return

    const updates: Partial<BudgetRequest> = {}
    
    if (newStatus && newStatus !== selectedRequest.status) {
      updates.status = newStatus
    }
    
    if (responseNotes && responseNotes !== selectedRequest.response_notes) {
      updates.response_notes = responseNotes
    }
    
    if (estimatedValue && parseFloat(estimatedValue) !== selectedRequest.estimated_value) {
      updates.estimated_value = parseFloat(estimatedValue)
    }

    if (Object.keys(updates).length > 0) {
      updates.responded_at = new Date().toISOString()
      updates.responded_by = 'Admin' // Aqui você pode pegar o usuário logado
      
      await updateBudgetRequest(selectedRequest.id, updates)
      setSelectedRequest(null)
      setResponseNotes('')
      setEstimatedValue('')
      setNewStatus('')
    }
  }

  const openRequestDetails = (request: BudgetRequest) => {
    setSelectedRequest(request)
    setResponseNotes(request.response_notes || '')
    setEstimatedValue(request.estimated_value?.toString() || '')
    setNewStatus(request.status)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Solicitações de Orçamento</h1>
          <p className="text-muted-foreground">
            Gerencie e responda às solicitações de orçamento dos clientes
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrar por status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="pending">Pendente</SelectItem>
              <SelectItem value="in_progress">Em Andamento</SelectItem>
              <SelectItem value="sent">Enviado</SelectItem>
              <SelectItem value="approved">Aprovado</SelectItem>
              <SelectItem value="rejected">Rejeitado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4">
        {filteredRequests.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center h-32">
              <p className="text-muted-foreground">
                {filterStatus === 'all' 
                  ? 'Nenhuma solicitação de orçamento encontrada'
                  : `Nenhuma solicitação com status "${getStatusLabel(filterStatus)}" encontrada`
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredRequests.map((request) => (
            <Card key={request.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      {request.name}
                      {request.company && (
                        <>
                          <span className="text-muted-foreground">-</span>
                          <Building className="h-4 w-4" />
                          {request.company}
                        </>
                      )}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {request.email}
                      </span>
                      {request.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {request.phone}
                        </span>
                      )}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(request.status)}>
                      {getStatusLabel(request.status)}
                    </Badge>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => openRequestDetails(request)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Ver Detalhes
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>Detalhes da Solicitação</DialogTitle>
                          <DialogDescription>
                            Solicitação recebida {formatDistanceToNow(new Date(request.created_at), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </DialogDescription>
                        </DialogHeader>
                        
                        {selectedRequest && (
                          <div className="space-y-6">
                            {/* Informações do Cliente */}
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Label className="text-sm font-medium">Nome</Label>
                                <p className="text-sm text-muted-foreground">{selectedRequest.name}</p>
                              </div>
                              <div>
                                <Label className="text-sm font-medium">Email</Label>
                                <p className="text-sm text-muted-foreground">{selectedRequest.email}</p>
                              </div>
                              {selectedRequest.phone && (
                                <div>
                                  <Label className="text-sm font-medium">Telefone</Label>
                                  <p className="text-sm text-muted-foreground">{selectedRequest.phone}</p>
                                </div>
                              )}
                              {selectedRequest.company && (
                                <div>
                                  <Label className="text-sm font-medium">Empresa</Label>
                                  <p className="text-sm text-muted-foreground">{selectedRequest.company}</p>
                                </div>
                              )}
                            </div>

                            {/* Detalhes do Projeto */}
                            <div className="space-y-4">
                              <div>
                                <Label className="text-sm font-medium">Tipo de Projeto</Label>
                                <p className="text-sm text-muted-foreground">{selectedRequest.project_type}</p>
                              </div>
                              <div>
                                <Label className="text-sm font-medium">Descrição do Projeto</Label>
                                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                  {selectedRequest.project_description}
                                </p>
                              </div>
                              {selectedRequest.budget_range && (
                                <div>
                                  <Label className="text-sm font-medium">Faixa de Orçamento</Label>
                                  <p className="text-sm text-muted-foreground">{selectedRequest.budget_range}</p>
                                </div>
                              )}
                              {selectedRequest.deadline && (
                                <div>
                                  <Label className="text-sm font-medium">Prazo Desejado</Label>
                                  <p className="text-sm text-muted-foreground">
                                    {new Date(selectedRequest.deadline).toLocaleDateString('pt-BR')}
                                  </p>
                                </div>
                              )}
                              {selectedRequest.additional_info && (
                                <div>
                                  <Label className="text-sm font-medium">Informações Adicionais</Label>
                                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                    {selectedRequest.additional_info}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Resposta do Admin */}
                            <div className="space-y-4 border-t pt-4">
                              <h3 className="font-medium">Resposta da Equipe</h3>
                              
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label htmlFor="status">Status</Label>
                                  <Select value={newStatus} onValueChange={setNewStatus}>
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
                                  <Label htmlFor="estimated_value">Valor Estimado (R$)</Label>
                                  <Input
                                    id="estimated_value"
                                    type="number"
                                    step="0.01"
                                    value={estimatedValue}
                                    onChange={(e) => setEstimatedValue(e.target.value)}
                                    placeholder="0.00"
                                  />
                                </div>
                              </div>
                              
                              <div>
                                <Label htmlFor="response_notes">Notas da Resposta</Label>
                                <Textarea
                                  id="response_notes"
                                  value={responseNotes}
                                  onChange={(e) => setResponseNotes(e.target.value)}
                                  placeholder="Adicione notas sobre a resposta, detalhes do orçamento, próximos passos..."
                                  rows={4}
                                />
                              </div>
                              
                              <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={() => setSelectedRequest(null)}>
                                  Cancelar
                                </Button>
                                <Button onClick={handleUpdateRequest}>
                                  <MessageSquare className="h-4 w-4 mr-1" />
                                  Atualizar Solicitação
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium">Tipo de Projeto:</p>
                    <p className="text-sm text-muted-foreground">{request.project_type}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium">Descrição:</p>
                    <p className="text-sm text-muted-foreground overflow-hidden text-ellipsis" style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical'
                    }}>
                      {request.project_description}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-4">
                      {request.budget_range && (
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {request.budget_range}
                        </span>
                      )}
                      {request.deadline && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(request.deadline).toLocaleDateString('pt-BR')}
                        </span>
                      )}
                    </div>
                    <span>
                      {formatDistanceToNow(new Date(request.created_at), { 
                        addSuffix: true, 
                        locale: ptBR 
                      })}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default AdminBudgets