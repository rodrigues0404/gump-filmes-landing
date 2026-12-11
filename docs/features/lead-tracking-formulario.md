# Evento de Lead no formulário de orçamento

## O que é

Quando um visitante envia o formulário de orçamento (`OrcamentoModal`) e o envio é
confirmado, o site dispara um evento de **conversão de Lead** nos três canais de
rastreamento instalados:

| Canal | Evento disparado |
|-------|------------------|
| Meta Pixel | `fbq('track', 'Lead', {...})` |
| Google Analytics 4 | `gtag('event', 'generate_lead', {...})` |
| Google Tag Manager | `dataLayer.push({ event: 'lead', ... })` |

Isso é o que transforma o rastreamento em otimização real: o Pixel e o GA passam a
contar cada orçamento como conversão, permitindo otimização de campanha e públicos
de remarketing.

## Onde está no código

- **`src/lib/tracking.ts`** — helper `trackLeadConversion(data)`. Dispara os três
  canais, cada um protegido de forma independente (`typeof window.fbq === 'function'`,
  etc.). Se um canal não estiver carregado, os outros seguem.
- **`src/components/modals/OrcamentoModal.tsx`** — chama `trackLeadConversion(...)`
  no `onSubmit`, **apenas quando** `submitRequest` retorna `true`.
- **`src/hooks/useBudgetRequests.ts`** — `submitRequest` agora retorna
  `Promise<boolean>` (`true` = gravado no Supabase, `false` = erro), para que o
  evento só dispare em envio confirmado.

Os IDs de GA4/GTM/Pixel vêm de Admin > SEO Pro > Tracking e são injetados por
`SEOHead.tsx`. Ver também `docs/troubleshooting/tracking-ids-seo-prefix.md`.

## Dados enviados no evento

`value` (valor estimado a partir da faixa de orçamento), `currency` (`BRL`),
`content_name`, `content_category`, `project_type`, `contact_method` e
`client_type` (`business`/`individual`).

## Atenção: contagem dupla

GA4 e Pixel **já são injetados direto pelo site**. Não configure, dentro do
container do GTM, tags de GA4 ou de Pixel de Lead ouvindo o evento `lead` do
`dataLayer`: isso faria cada lead ser contado duas vezes. O push no `dataLayer`
serve apenas para gatilhos próprios no GTM (ex.: uma tag de outra plataforma).

## Como validar

1. Abrir o site, abrir o modal "Solicite um Orçamento".
2. Preencher com dados de teste e enviar.
3. Na aba Network do navegador, confirmar:
   - chamada para `facebook.com/tr?...&ev=Lead`;
   - chamada para o endpoint do GA4 (`/g/collect`) com `en=generate_lead`;
   - no console, `window.dataLayer` com um item `{ event: 'lead', ... }`.
4. (Opcional) No Gerenciador de Eventos da Meta e no GA4 (Tempo real), ver o Lead chegar.

> Cada validação cria uma solicitação de teste no painel Admin > Orçamentos, que
> pode ser removida depois.
