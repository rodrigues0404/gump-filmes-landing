# Changelog

Todas as mudanças notáveis do projeto GUMP FILMES Landing Page serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

### 🐛 Fixed
- **IDs de tracking não carregavam no site**: `updateSEOSetting` em `src/hooks/useSEOSettings.ts` prefixava toda chave com `seo_`, gravando os IDs como `seo_google_analytics_id`, `seo_google_tag_manager_id` e `seo_facebook_pixel_id`. A leitura (`SettingsService.getSettings`) e o injetor (`SEOHead.tsx`) buscavam as chaves sem prefixo, então GA4, GTM e Pixel da Meta nunca eram injetados (console exibia "Facebook Pixel não configurado"). Agora apenas `title`, `description`, `keywords` e `og_image` usam o prefixo `seo_`; os IDs de tracking são gravados sem prefixo. Ver `docs/troubleshooting/tracking-ids-seo-prefix.md`.

### ✨ Added
- **Evento de Lead no formulário de orçamento**: novo helper `src/lib/tracking.ts` (`trackLeadConversion`) dispara a conversão de Lead quando o envio do formulário é confirmado. Ver `docs/features/lead-tracking-formulario.md`.
- **Notificação de leads por WhatsApp (n8n + Z-API)**: ao confirmar o envio de um orçamento, `src/lib/leadNotify.ts` (`notifyFormLead`) dispara o webhook `gump-form-lead` (n8n Dinastia, workflow "GUMP - Notificação de Leads"), que avisa Rafael, Joelson, Vanessa e o WhatsApp da Gump via Z-API. Enviado como `application/x-www-form-urlencoded` de propósito (simple request, sem preflight CORS) e `keepalive`, fire-and-forget (nunca bloqueia nem quebra o envio). O mesmo workflow cobre leads que chegam pelo WhatsApp do anúncio (Click-to-WhatsApp), com filtro `fromMe` anti-loop. Ver `docs/features/notificacao-leads-whatsapp.md`.
- Sistema de documentação estruturado
- Templates para documentação de features e troubleshooting

### 🔧 Changed
- **Rastreamento centralizado no GTM/CAPI (fonte única, sem evento duplicado)**: o contêiner `GTM-NCWPRJ2H` já tinha um setup automático da API de Conversões da Meta (tags de GA4, Meta Pixel e GA4-event com acionador de evento personalizado) que carrega o Pixel e espelha eventos para o Pixel/CAPI. Como o site também injetava o Pixel direto, cada Lead era contado em dobro. Agora o **Pixel é carregado apenas pelo GTM** (campo Facebook Pixel vazio em Admin > SEO Pro > Tracking; só GA4 e GTM preenchidos) e o helper `trackLeadConversion` dispara **apenas o evento `generate_lead` do GA4**; a CAPI espelha para o Pixel como `Lead`, e navegador + servidor são deduplicados pelo mesmo `eid`. Validado ao vivo: 1 `page_view`, 1 `PageView`, 1 `Lead` (dedup por `eid`). Removidos do helper o disparo direto de `fbq` e o push no `dataLayer` (eram as fontes das cópias).

### 🐛 Fixed (tracking do formulário)
- **Lead disparava mesmo quando o envio falhava**: `useSubmitBudgetRequest().submitRequest` engole o erro internamente (nunca lança), então o `try/catch` do `OrcamentoModal` sempre seguia para o tracking. Agora `submitRequest` retorna `Promise<boolean>` e o evento de Lead só dispara quando o envio é confirmado.
- **Lead do Pixel contado em dobro**: `OrcamentoModal` chamava `trackBudgetRequest` e `trackLead`, e ambos disparavam `fbq('track', 'Lead')`. Unificado em uma única chamada a `trackLeadConversion`.

## [v1.2.0] - 2025-08-15

### ✨ Added
- **DatePicker moderno**: Substituído input nativo por componente shadcn/ui
- **Localização PT-BR**: Calendário completamente em português
- **Tela de sucesso animada**: Modal com feedback visual completo após envio
- **Animações GSAP**: Transições suaves entre formulário e tela de sucesso
- **Validação de telefone**: Formatação automática e validação brasileira

### 🔧 Improved
- **Modal responsivo**: Largura aumentada (600px/700px) para melhor aproveitamento
- **Layout otimizado**: Campo de data com espaço adequado para texto em português
- **Sem scroll interno**: Modal usa altura completa da tela (90vh)
- **Calendário espaçoso**: Células maiores (2.5rem) e padding adequado
- **Tipografia melhorada**: Mês do calendário 30% maior com capitalização
- **Focus ring**: Corrigido para não ser cortado nas bordas dos campos

### 🐛 Fixed
- **Estado success assíncrono**: useEffect para detectar mudanças de estado
- **Refs null com GSAP**: setTimeout para aguardar renderização do React
- **CSS hidden vs style**: Correção para animações GSAP funcionarem
- **Timing de renderização**: Sincronização correta entre estado e DOM

### 🧹 Cleaned
- **Logs de debug removidos**: Código limpo para produção
- **Performance otimizada**: Bundle size reduzido
- **Código profissional**: Sem console.log desnecessários

### 📚 Documentation
- **Guias técnicos**: Documentação completa das melhorias
- **Troubleshooting**: Guia detalhado para debug de problemas similares
- **Estratégia de documentação**: Framework para futuras atualizações

## [v1.1.0] - 2025-08-14

### ✨ Added
- Sistema Hero dinâmico com Supabase
- Painel administrativo para gerenciamento
- Sistema de upload de projetos
- Portfolio com modal de detalhes

### 🔧 Improved
- Interface responsiva otimizada
- Performance de carregamento
- UX do sistema de navegação

### 🐛 Fixed
- Problemas de carregamento de vídeos
- Validação de formulários
- Responsividade em mobile

## [v1.0.0] - 2025-08-10

### ✨ Added
- **Projeto inicial**: Landing page base da GUMP FILMES
- **Stack técnico**: React 19 + Vite + TypeScript + TailwindCSS
- **Design system**: shadcn/ui components
- **Backend**: Integração com Supabase
- **Formulários**: Sistema de solicitação de orçamentos
- **Animações**: GSAP para transições suaves

---

## Tipos de Mudanças

- **✨ Added**: para novas funcionalidades
- **🔧 Improved**: para mudanças em funcionalidades existentes  
- **🐛 Fixed**: para correção de bugs
- **🧹 Cleaned**: para refatoração/limpeza de código
- **📚 Documentation**: para mudanças na documentação
- **🔒 Security**: para correções de segurança
- **⚡ Performance**: para melhorias de performance
- **💥 Breaking**: para mudanças que quebram compatibilidade