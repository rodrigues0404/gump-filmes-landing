# Debug Logs - Sistema de Orçamento

## 📋 Logs Implementados

### 🎯 Modal de Orçamento (`OrcamentoModal.tsx`)
```
🎯 [MODAL] Iniciando onSubmit com dados: {...}
❌ [MODAL] Validação de telefone falhou: {phone}
🔄 [MODAL] Dados formatados: {...}
📋 [MODAL] Chamando submitRequest...
📊 [MODAL] submitRequest concluído. Estados atuais: {success, error, submitting}
🎉 [MODAL] Success detectado! Mostrando toast e fechando modal
```

### 🔗 Hook de Submit (`useBudgetRequests.ts`)
```
🚀 [SUBMIT] Iniciando envio de orçamento: {...}
📤 [SUBMIT] Chamando BudgetService.createBudgetRequest...
✅ [SUBMIT] Orçamento criado com sucesso: {...}
🎉 [SUBMIT] Estado success definido como true
❌ [SUBMIT] Erro no envio: {error}
🏁 [SUBMIT] Processo finalizado, submitting = false
```

### 💾 Service Layer (`budgetService.ts`)
```
💾 [SERVICE] BudgetService.createBudgetRequest chamado com: {...}
🔧 [SERVICE] Dados com metadados adicionados: {...}
🗄️ [SERVICE] Inserindo no Supabase...
✅ [SERVICE] Orçamento inserido com sucesso: {...}
❌ [SERVICE] Erro no Supabase: {error}
```

## 🔍 Como Usar os Logs

### 1. Abrir DevTools
- Pressione `F12` ou `Ctrl+Shift+I`
- Vá para a aba **Console**

### 2. Testar Fluxo Completo
1. Preencher formulário de orçamento
2. Clicar em "Enviar Solicitação"
3. Acompanhar logs no console seguindo os emojis

### 3. Identificar Problemas
- **🎯 [MODAL]**: Problemas no formulário ou validação
- **🚀 [SUBMIT]**: Problemas no hook de estado
- **💾 [SERVICE]**: Problemas na comunicação com Supabase

## 📊 Fluxo Esperado (Success)
```
🎯 [MODAL] Iniciando onSubmit...
🔄 [MODAL] Dados formatados...
📋 [MODAL] Chamando submitRequest...
🚀 [SUBMIT] Iniciando envio de orçamento...
📤 [SUBMIT] Chamando BudgetService...
💾 [SERVICE] BudgetService.createBudgetRequest chamado...
🔧 [SERVICE] Dados com metadados adicionados...
🗄️ [SERVICE] Inserindo no Supabase...
✅ [SERVICE] Orçamento inserido com sucesso...
✅ [SUBMIT] Orçamento criado com sucesso...
🎉 [SUBMIT] Estado success definido como true
🏁 [SUBMIT] Processo finalizado...
📊 [MODAL] submitRequest concluído...
🎉 [MODAL] Success detectado! Mostrando toast...
```

## 🚨 Cenários de Erro

### Erro de Validação
```
🎯 [MODAL] Iniciando onSubmit...
❌ [MODAL] Validação de telefone falhou...
// Processo interrompido
```

### Erro no Supabase
```
🎯 [MODAL] → 🚀 [SUBMIT] → 💾 [SERVICE] → 🗄️ [SERVICE]
❌ [SERVICE] Erro no Supabase: {detalhes}
❌ [SUBMIT] Erro no envio...
🏁 [SUBMIT] Processo finalizado...
📊 [MODAL] Estados atuais: {error: "mensagem"}
```

## 🧹 Remover Logs (Produção)

Quando não precisar mais dos logs, procurar e remover todas as linhas que começam com `console.log` ou `console.error` nos arquivos:

- `src/components/modals/OrcamentoModal.tsx`
- `src/hooks/useBudgetRequests.ts`
- `src/services/budgetService.ts`

## 🎯 Objetivos dos Logs

1. **Verificar fluxo**: Confirmar que todas as etapas são executadas
2. **Debug dados**: Ver se dados estão sendo formatados corretamente
3. **Identificar falhas**: Localizar exatamente onde o processo falha
4. **Monitorar estado**: Acompanhar mudanças de estado do React
5. **Supabase debug**: Ver requisições e respostas do banco