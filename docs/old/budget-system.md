# Sistema de Orçamentos - Documentação Completa

## Visão Geral

Sistema completo para gerenciar solicitações de orçamento, desde o formulário público até o painel administrativo. Integrado com Supabase para armazenamento e gerenciamento de dados.

## Estrutura do Banco de Dados

### Tabela `budget_requests`

```sql
CREATE TABLE budget_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Informações pessoais
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  company TEXT,
  
  -- Detalhes do projeto
  project_type TEXT NOT NULL,
  project_description TEXT NOT NULL,
  budget_range TEXT,
  deadline DATE,
  
  -- Informações adicionais
  additional_info TEXT,
  preferred_contact TEXT DEFAULT 'email' CHECK (preferred_contact IN ('email', 'phone', 'whatsapp')),
  
  -- Status do orçamento
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'sent', 'approved', 'rejected')),
  
  -- Metadados
  source TEXT DEFAULT 'website',
  ip_address INET,
  user_agent TEXT,
  
  -- Resposta do orçamento
  response_notes TEXT,
  estimated_value DECIMAL(10,2),
  responded_at TIMESTAMP WITH TIME ZONE,
  responded_by TEXT
);
```

### Campos Principais

#### Informações do Cliente
- **name**: Nome completo (obrigatório)
- **email**: Email de contato (obrigatório)
- **phone**: Telefone (opcional, formatado automaticamente)
- **company**: Nome da empresa (opcional)

#### Detalhes do Projeto
- **project_type**: Tipo de projeto (comercial, institucional, evento, etc.)
- **project_description**: Descrição detalhada do projeto (obrigatório)
- **budget_range**: Faixa de orçamento estimada
- **deadline**: Prazo desejado para entrega

#### Configurações de Contato
- **preferred_contact**: Forma preferida de contato (email, phone, whatsapp)
- **additional_info**: Informações adicionais, referências, etc.

#### Status e Resposta
- **status**: Status atual (pending, in_progress, sent, approved, rejected)
- **response_notes**: Notas internas da equipe
- **estimated_value**: Valor estimado do orçamento
- **responded_by**: Responsável pela resposta
- **responded_at**: Data/hora da resposta

## Componentes

### 1. Formulário Público (`OrcamentoModal.tsx`)

Formulário completo para solicitação de orçamento com:

#### Campos do Formulário
- **Informações Pessoais**: Nome, email, telefone, empresa
- **Tipo de Projeto**: Select com opções predefinidas
- **Descrição**: Textarea para detalhes do projeto
- **Orçamento**: Faixas de valor predefinidas
- **Prazo**: Seletor de data
- **Contato**: Preferência de contato
- **Informações Adicionais**: Campo livre para observações

#### Validações
- **Email**: Formato válido obrigatório
- **Telefone**: Validação e formatação automática para padrão brasileiro
- **Campos obrigatórios**: Nome, email, tipo de projeto, descrição
- **Tamanhos mínimos**: Nome (2 chars), descrição (10 chars)

#### Funcionalidades
- **Envio para Supabase**: Integração direta com banco de dados
- **Feedback visual**: Loading states e mensagens de sucesso/erro
- **Formatação automática**: Telefone formatado automaticamente
- **Metadados**: Captura user-agent e source automaticamente

### 2. Painel Administrativo (`BudgetRequestsManager.tsx`)

Interface completa para gerenciar solicitações com:

#### Dashboard de Estatísticas
- **Total de solicitações**
- **Pendentes, em andamento, enviados, aprovados**
- **Distribuição por tipo de projeto**
- **Solicitações recentes**

#### Lista de Solicitações
- **Tabela responsiva** com informações principais
- **Filtros por status** (todos, pendentes, em andamento, etc.)
- **Busca por texto** (nome, email, empresa)
- **Paginação** automática
- **Auto-refresh** a cada 30 segundos

#### Ações Disponíveis
- **Visualizar detalhes** completos da solicitação
- **Responder/Editar** status e informações
- **Deletar** solicitações (com confirmação)
- **Atualizar status** com notas e valor estimado

#### Modal de Detalhes
- **Informações completas** do cliente e projeto
- **Dados de contato** organizados
- **Histórico de alterações**
- **Metadados** (data, source, etc.)

#### Modal de Resposta
- **Atualização de status**
- **Valor estimado** do orçamento
- **Notas internas** da equipe
- **Responsável** pela resposta
- **Timestamp** automático

## Serviços e Hooks

### BudgetService (`src/services/budgetService.ts`)

Classe com métodos estáticos para:

#### CRUD Básico
```typescript
// Criar solicitação
BudgetService.createBudgetRequest(data)

// Buscar solicitações (com filtros e paginação)
BudgetService.getBudgetRequests({ page, limit, status, search })

// Buscar solicitação específica
BudgetService.getBudgetRequest(id)

// Atualizar status
BudgetService.updateBudgetRequestStatus(id, status, notes, value, respondedBy)

// Deletar solicitação
BudgetService.deleteBudgetRequest(id)
```

#### Estatísticas
```typescript
// Estatísticas para dashboard
BudgetService.getBudgetStats()
```

#### Validações e Formatação
```typescript
// Validar email
BudgetService.validateEmail(email)

// Validar telefone brasileiro
BudgetService.validatePhone(phone)

// Formatar telefone
BudgetService.formatPhone(phone)
```

### Hooks React (`src/hooks/useBudgetRequests.ts`)

#### useBudgetRequests
Hook para listar solicitações com:
- **Filtros automáticos** (status, busca)
- **Paginação** integrada
- **Auto-refresh** opcional
- **Estados de loading** e erro

#### useBudgetRequest
Hook para solicitação específica:
- **Carregamento automático** por ID
- **Estados de loading** e erro

#### useBudgetStats
Hook para estatísticas:
- **Dashboard metrics**
- **Distribuição por tipo**
- **Contadores por status**

#### useSubmitBudgetRequest
Hook para envio de formulário:
- **Estados de submissão**
- **Tratamento de erros**
- **Feedback de sucesso**
- **Reset automático**

## Fluxo de Trabalho

### 1. Cliente Solicita Orçamento
1. **Acessa o site** e clica em "Orçamento"
2. **Preenche o formulário** com detalhes do projeto
3. **Submete a solicitação** que é salva no banco
4. **Recebe confirmação** de envio

### 2. Equipe Recebe Notificação
1. **Solicitação aparece** no painel admin como "Pendente"
2. **Estatísticas são atualizadas** automaticamente
3. **Auto-refresh** mantém dados atualizados

### 3. Processamento Interno
1. **Equipe analisa** a solicitação
2. **Atualiza status** para "Em Andamento"
3. **Adiciona notas internas** sobre o projeto
4. **Define valor estimado**

### 4. Resposta ao Cliente
1. **Status atualizado** para "Enviado"
2. **Valor final** registrado no sistema
3. **Responsável** pela resposta identificado
4. **Timestamp** de resposta salvo

### 5. Acompanhamento
1. **Cliente aprova/rejeita** (status atualizado)
2. **Histórico completo** mantido no sistema
3. **Estatísticas atualizadas** para relatórios

## Tipos de Projeto Disponíveis

- **Comercial/Publicitário**: Vídeos promocionais, anúncios
- **Institucional/Corporativo**: Apresentações empresariais
- **Cobertura de Evento**: Gravação de eventos, festivais
- **Documentário**: Documentários, reportagens
- **Videoclipe/Musical**: Conteúdo musical
- **Motion Graphics/Animação**: Animações, motion design
- **Conteúdo para Redes Sociais**: Posts, stories, reels
- **Outro**: Projetos personalizados

## Faixas de Orçamento

- **Até R$ 5.000**: Projetos pequenos
- **R$ 5.000 - R$ 15.000**: Projetos médios
- **R$ 15.000 - R$ 30.000**: Projetos grandes
- **R$ 30.000 - R$ 50.000**: Projetos premium
- **Acima de R$ 50.000**: Projetos enterprise
- **A definir**: Orçamento flexível

## Status do Orçamento

- **Pending**: Aguardando análise inicial
- **In Progress**: Em análise/desenvolvimento
- **Sent**: Orçamento enviado ao cliente
- **Approved**: Cliente aprovou o orçamento
- **Rejected**: Cliente rejeitou o orçamento

## Configuração e Deploy

### 1. Variáveis de Ambiente
```env
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anonima
```

### 2. Migrações do Banco
Execute os SQLs fornecidos no Supabase SQL Editor

### 3. Permissões
Configure RLS (Row Level Security) se necessário para acesso público ao formulário

### 4. Integração
```typescript
// Usar o formulário
import { OrcamentoModal } from '@/components/modals/OrcamentoModal'

// Usar o painel admin
import { BudgetRequestsManager } from '@/components/admin/BudgetRequestsManager'
```

## Melhorias Futuras

### Notificações
- **Email automático** para equipe quando nova solicitação chega
- **Email de confirmação** para cliente
- **Notificações push** no painel admin

### Integração
- **CRM integration** (HubSpot, Pipedrive)
- **Email marketing** (Mailchimp, SendGrid)
- **WhatsApp API** para contato direto

### Analytics
- **Métricas de conversão** (visualizações → solicitações)
- **Tempo médio de resposta**
- **Taxa de aprovação** por tipo de projeto
- **Relatórios mensais** automatizados

### Automação
- **Auto-resposta** com confirmação de recebimento
- **Lembretes automáticos** para follow-up
- **Classificação automática** por IA (tipo/urgência)

## Troubleshooting

### Problemas Comuns

#### Formulário não envia
- Verificar conexão com Supabase
- Conferir variáveis de ambiente
- Checar permissões da tabela

#### Dados não aparecem no admin
- Verificar filtros aplicados
- Conferir conexão com banco
- Checar console para erros

#### Validação de telefone falha
- Verificar formato brasileiro
- Testar com diferentes padrões
- Conferir regex de validação

### Logs e Debug
```typescript
// Habilitar logs detalhados
console.log('Budget request data:', data)
console.log('Supabase response:', response)
```

## Segurança

### Validação
- **Client-side**: Zod schema validation
- **Server-side**: Supabase constraints
- **Sanitização**: Automática pelo Supabase

### Proteção
- **Rate limiting**: Implementar se necessário
- **CAPTCHA**: Adicionar para prevenir spam
- **Input sanitization**: Validação rigorosa

### Privacidade
- **LGPD compliance**: Consentimento explícito
- **Data retention**: Política de retenção
- **Anonimização**: Para dados antigos

---

O sistema está completo e pronto para uso em produção! 🚀