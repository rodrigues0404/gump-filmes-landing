# Facebook Pixel Integration - Sistema Completo

## Visão Geral

Sistema completo de integração do Facebook Pixel para tracking de conversões, remarketing e otimização de campanhas publicitárias. Implementado com configuração dinâmica via painel admin e eventos customizados para produtora audiovisual.

## Configuração

### 1. Painel Administrativo
**Localização**: `/admin/settings` → aba "SEO Pro" → aba "Tracking"

**Campo**: Facebook Pixel ID
- **Formato**: 16 dígitos numéricos
- **Exemplo**: `1234567890123456`
- **Carregamento**: Automático quando ID é salvo

### 2. Implementação Técnica

#### Arquivos Criados/Modificados:
- `src/hooks/useFacebookPixel.ts` - Hook principal para eventos
- `src/hooks/useSEOSettings.ts` - Configuração dinâmica
- `src/components/SEOHead.tsx` - Carregamento automático do pixel
- `src/components/admin/SEOManager.tsx` - Interface de configuração
- `src/services/settingsService.ts` - Configuração padrão

#### Carregamento Automático:
```typescript
// Pixel carregado apenas quando ID está configurado
if (seoSettings.facebook_pixel_id && !document.querySelector('#fb-pixel-script')) {
  // Código padrão do Facebook Pixel
  // + fallback noscript para compatibilidade
}
```

## Eventos Implementados

### 1. Eventos Automáticos
- **PageView**: Todas as páginas (automático)
- **Load**: Carregamento do pixel quando configurado

### 2. Eventos de Conversão

#### Solicitação de Orçamento (`trackBudgetRequest`)
**Localização**: `src/components/modals/OrcamentoModal.tsx`
**Trigger**: Envio bem-sucedido do formulário

```typescript
trackBudgetRequest({
  service_type: 'comercial',           // Tipo do projeto
  estimated_budget: 10000,             // Valor estimado em BRL
  project_timeline: '2024-12-31',      // Prazo desejado
  client_type: 'business',             // 'business' | 'individual'
  contact_method: 'email',             // Preferência de contato
  content_name: 'Budget Request - comercial',
  value: 10000,                        // Para otimização de campanhas
  currency: 'BRL'
})
```

#### Lead Genérico (`trackLead`)
**Complemento**: Enviado junto com o orçamento
```typescript
trackLead({
  content_name: 'Budget Request Form',
  content_category: 'Lead Generation',
  value: 10000,
  currency: 'BRL'
})
```

### 3. Eventos de Engajamento

#### Visualização de Projeto (`trackProjectView`)
**Localização**: `src/components/modals/ProjectDetailModal.tsx`
**Trigger**: Abertura do modal de detalhes

```typescript
trackProjectView({
  project_id: '123',
  project_title: 'Comercial Marca X',
  project_category: 'comercial',
  project_type: 'commercial'
})
```

#### Reprodução de Vídeo (`trackVideoPlay`)
**Localizações**:
- Hero: `src/components/sections/HeroSection.tsx`
- Projetos: `src/components/modals/ProjectDetailModal.tsx`

```typescript
// Vídeo Hero
trackVideoPlay({
  video_title: 'Hero Video',
  content_type: 'hero_video',
  video_source: 'homepage_hero'
})

// Vídeo de Projeto
trackVideoPlay({
  video_id: '123',
  video_title: 'Comercial Marca X',
  project_category: 'comercial',
  content_type: 'project_video'
})
```

## Mapeamento de Valores

### Faixas de Orçamento → Valores Numéricos
```typescript
const budgetValues = {
  'ate_5k': 2500,      // Até R$ 5.000
  '5k_15k': 10000,     // R$ 5.000 - R$ 15.000
  '15k_30k': 22500,    // R$ 15.000 - R$ 30.000
  '30k_50k': 40000,    // R$ 30.000 - R$ 50.000
  'acima_50k': 75000,  // Acima de R$ 50.000
  'a_definir': 0       // A definir
}
```

### Tipos de Projeto
- `comercial` → Comercial/Publicitário
- `institucional` → Institucional/Corporativo
- `evento` → Cobertura de Evento
- `documentario` → Documentário
- `musical` → Videoclipe/Musical
- `animacao` → Motion Graphics/Animação
- `social_media` → Conteúdo para Redes Sociais
- `outro` → Outro

## Utilização em Campanhas

### 1. Configuração no Facebook Events Manager

#### Eventos de Conversão Principais:
- **Lead**: Solicitações de orçamento
- **ViewContent**: Engajamento com portfólio

#### Parâmetros Customizados:
- `service_type`: Segmentar por tipo de projeto
- `estimated_budget`/`value`: Otimizar por valor
- `client_type`: Separar B2B de B2C

### 2. Criação de Audiências

#### Audiências de Remarketing:
```
1. Visitantes do Site (30 dias)
2. Visualizaram Projetos (específicos)
3. Solicitaram Orçamento (não converteram)
4. Assistiram Vídeos (engajamento alto)
```

#### Audiências Lookalike:
```
1. Base: Quem solicitou orçamento
2. Base: Engajamento alto (vídeos + projetos)
3. Base: Conversões por faixa de valor
```

### 3. Otimização de Campanhas

#### Por Evento:
- **Lead**: Maximizar solicitações de orçamento
- **ViewContent**: Aumentar engajamento com portfólio
- **Value**: Focar em leads de maior valor

#### Por Segmento:
- **Tipo de Projeto**: Campanhas específicas por serviço
- **Valor do Projeto**: Budget caps baseados em ROI
- **Tipo de Cliente**: Mensagens B2B vs B2C

## Debugging e Monitoramento

### 1. Console do Navegador
```javascript
// Verificar se pixel está carregado
console.log(window.fbq)

// Eventos aparecem no console em desenvolvimento
// "Facebook Pixel: Lead tracked", dados...
```

### 2. Facebook Pixel Helper (Extensão Chrome)
- Verifica implementação correta
- Mostra eventos em tempo real
- Identifica problemas comuns

### 3. Events Manager - Test Events
- Eventos aparecem em tempo real
- Validar parâmetros customizados
- Testar antes do go-live

## Segurança e Privacy

### 1. Carregamento Condicional
- Pixel só carrega quando ID está configurado
- Fallback para usuários sem JavaScript
- Não interfere na performance sem configuração

### 2. Dados Sensíveis
- Não coletamos informações pessoais identificáveis
- Valores estimados, não reais
- Compliance com LGPD/GDPR

### 3. Controle Administrativo
- Configuração apenas via painel admin
- Pode ser ativado/desativado facilmente
- Logs de console para debugging

## Extensibilidade

### 1. Novos Eventos
Adicionar no `useFacebookPixel.ts`:
```typescript
trackCustomEvent: (eventName: string, data?: any) => {
  window.fbq('trackCustom', eventName, data)
}
```

### 2. Eventos Condicionais
```typescript
// Exemplo: tracking baseado em valor
if (budgetValue > 30000) {
  trackCustomEvent('HighValueLead', { value: budgetValue })
}
```

### 3. Integração com Outras Ferramentas
- Google Analytics 4 (enhanced e-commerce)
- Google Tag Manager (event forwarding)
- CRM integrations via webhooks

## Resultados Esperados

### 1. Métricas de Sucesso
- **Taxa de Conversão**: % visitantes → leads
- **CPA (Cost Per Acquisition)**: Custo por lead
- **ROAS (Return on Ad Spend)**: ROI das campanhas
- **LTV (Lifetime Value)**: Valor médio por cliente

### 2. Insights de Audiência
- Perfil demográfico dos interessados
- Comportamento de navegação
- Preferências por tipo de projeto
- Sazonalidade de demanda

### 3. Otimizações Possíveis
- Mensagens por tipo de projeto
- Horários de maior conversão
- Dispositivos com melhor performance
- Regiões geográficas prioritárias

---

**Data de Implementação**: Agosto 2025  
**Versão**: 1.0  
**Status**: ✅ Produção  
**Próximas Atualizações**: Enhanced e-commerce tracking, Server-side events