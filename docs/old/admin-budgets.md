# Página de Orçamentos - Admin

## Visão Geral

A página de orçamentos permite que os administradores visualizem, gerenciem e respondam às solicitações de orçamento enviadas pelos clientes através do site.

## Funcionalidades

### 1. Visualização de Solicitações
- Lista todas as solicitações de orçamento ordenadas por data (mais recentes primeiro)
- Mostra informações básicas: nome, empresa, tipo de projeto, status
- Filtro por status: Todos, Pendente, Em Andamento, Enviado, Aprovado, Rejeitado

### 2. Detalhes da Solicitação
- Informações completas do cliente (nome, email, telefone, empresa)
- Detalhes do projeto (tipo, descrição, faixa de orçamento, prazo)
- Informações adicionais fornecidas pelo cliente
- Histórico de respostas e atualizações

### 3. Gerenciamento de Status
- **Pendente**: Solicitação recém-recebida, aguardando análise
- **Em Andamento**: Solicitação sendo analisada pela equipe
- **Enviado**: Orçamento foi enviado para o cliente
- **Aprovado**: Cliente aprovou o orçamento
- **Rejeitado**: Cliente rejeitou o orçamento ou projeto cancelado

### 4. Resposta às Solicitações
- Adicionar notas internas sobre a solicitação
- Definir valor estimado do projeto
- Atualizar status da solicitação
- Registrar quem respondeu e quando

## Como Usar

### Acessar a Página
1. Faça login no painel administrativo
2. Clique em "Orçamentos" no menu lateral
3. Ou acesse diretamente: `/admin/budgets`

### Filtrar Solicitações
1. Use o dropdown "Filtrar por status" no canto superior direito
2. Selecione o status desejado para filtrar a lista

### Responder a uma Solicitação
1. Clique em "Ver Detalhes" na solicitação desejada
2. No modal que abrir:
   - Altere o status conforme necessário
   - Adicione um valor estimado (opcional)
   - Escreva notas sobre a resposta
3. Clique em "Atualizar Solicitação" para salvar

### Indicadores Visuais
- **Badges coloridos** indicam o status atual:
  - Amarelo: Pendente
  - Azul: Em Andamento
  - Roxo: Enviado
  - Verde: Aprovado
  - Vermelho: Rejeitado

## Estrutura dos Dados

### Campos da Solicitação
- **Informações do Cliente**: nome, email, telefone, empresa
- **Projeto**: tipo, descrição, faixa de orçamento, prazo
- **Preferência de Contato**: email, telefone ou WhatsApp
- **Metadados**: IP, user agent, fonte da solicitação
- **Resposta**: notas, valor estimado, status, responsável

### Status Disponíveis
```typescript
type Status = 'pending' | 'in_progress' | 'sent' | 'approved' | 'rejected'
```

## Integração com Supabase

A página utiliza o serviço `BudgetService` que se conecta diretamente com a tabela `budget_requests` no Supabase:

```sql
-- Estrutura da tabela
CREATE TABLE budget_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  company TEXT,
  project_type TEXT NOT NULL,
  project_description TEXT NOT NULL,
  budget_range TEXT,
  deadline DATE,
  additional_info TEXT,
  preferred_contact TEXT DEFAULT 'email',
  status TEXT DEFAULT 'pending',
  source TEXT DEFAULT 'website',
  ip_address INET,
  user_agent TEXT,
  response_notes TEXT,
  estimated_value NUMERIC,
  responded_at TIMESTAMPTZ,
  responded_by TEXT
);
```

## Hooks Utilizados

### `useBudgetRequests`
```typescript
const { budgetRequests, loading, error, updateBudgetRequest } = useBudgetRequests()
```

Fornece:
- `budgetRequests`: Array com todas as solicitações
- `loading`: Estado de carregamento
- `error`: Mensagem de erro (se houver)
- `updateBudgetRequest`: Função para atualizar uma solicitação

## Componentes UI

A página utiliza componentes do shadcn/ui:
- `Card`: Para exibir cada solicitação
- `Badge`: Para mostrar status
- `Dialog`: Para modal de detalhes
- `Select`: Para filtros e dropdowns
- `Button`: Para ações
- `Input/Textarea`: Para formulários

## Próximas Melhorias

1. **Notificações**: Alertas quando novas solicitações chegam
2. **Exportação**: Exportar dados para Excel/PDF
3. **Templates**: Templates de resposta pré-definidos
4. **Integração Email**: Enviar respostas diretamente por email
5. **Dashboard**: Estatísticas e métricas de orçamentos
6. **Busca**: Buscar por nome, empresa ou tipo de projeto
7. **Paginação**: Para listas muito grandes
8. **Histórico**: Log completo de mudanças de status

## Troubleshooting

### Erro ao carregar solicitações
- Verifique a conexão com o Supabase
- Confirme se as variáveis de ambiente estão corretas
- Verifique se a tabela `budget_requests` existe

### Erro ao atualizar solicitação
- Verifique as permissões RLS no Supabase
- Confirme se todos os campos obrigatórios estão preenchidos
- Verifique se o ID da solicitação é válido

### Página não carrega
- Verifique se a rota `/admin/budgets` está configurada no `App.tsx`
- Confirme se o componente `AdminBudgets` está sendo importado corretamente
- Verifique se há erros no console do navegador