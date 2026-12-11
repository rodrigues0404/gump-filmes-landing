# Notificação de leads por WhatsApp (n8n + Z-API)

Avisa a equipe no WhatsApp sempre que chega um lead, por duas vias: o
**formulário de orçamento do site** e o **WhatsApp do anúncio** (Click-to-WhatsApp).

## Destinatários

As notificações vão para a equipe (Rafael, Joelson, Vanessa e o próprio WhatsApp
da Gump). Os números ficam **apenas no workflow do n8n** (um nó HTTP Request por
número), nunca no código nem neste repositório.

> Para adicionar/remover alguém, basta adicionar/remover um nó HTTP Request no
> workflow do n8n (um nó por número, ligado ao mesmo gatilho), no padrão Z-API
> (só dígitos, com DDI 55).

## Arquitetura

```
Formulário do site ──POST (form-urlencoded)──▶ n8n webhook /gump-form-lead ──▶ Z-API send-text ──▶ Rafael, Gump, Joelson, Vanessa
WhatsApp da Gump (inbound) ──Z-API webhook──▶ n8n webhook /gump-whatsapp-lead ──[fromMe=false]──▶ Z-API send-text ──▶ Rafael, Joelson, Vanessa
```

- **n8n:** instância Dinastia (`dinastia-n8n-editor.lm1f5i.easypanel.host`),
  workflow **"GUMP - Notificação de Leads"** (id `96Uq6jcsCITLGdG2`).
- **Z-API:** instância conectada ao WhatsApp da Gump. O envio usa
  `POST /instances/{id}/token/{token}/send-text` com header `Client-Token`.

### Via formulário

`src/lib/leadNotify.ts` → `notifyFormLead(data)` é chamado em
`src/components/modals/OrcamentoModal.tsx` **somente quando o envio é confirmado**
(logo após `trackLeadConversion`).

Decisões importantes:

- **Fire-and-forget:** nunca bloqueia nem quebra o envio. Qualquer falha é
  engolida em silêncio (o lead já está gravado no Supabase).
- **`application/x-www-form-urlencoded` (URLSearchParams):** é uma *simple request*,
  então o navegador **não faz preflight CORS**, e o POST chega ao n8n mesmo sem
  cabeçalhos CORS no webhook. Enviar como JSON dispararia preflight e o n8n
  (sem CORS) bloquearia o POST.
- **`keepalive: true`:** o POST sobrevive se a página navegar logo depois.
- Os códigos de `project_type` e `budget_range` são convertidos para rótulos
  legíveis antes de enviar (ex.: `institucional` → "Institucional/Corporativo").

### Via WhatsApp do anúncio (inbound)

O webhook "ao receber" do Z-API aponta para `/webhook/gump-whatsapp-lead`. Um nó
IF filtra `fromMe = false` (anti-loop: ignora mensagens enviadas pela própria
instância, inclusive as notificações). A Gump já recebe a mensagem no próprio
WhatsApp, então a notificação inbound vai para Rafael, Joelson e Vanessa.

## Payload do formulário (campos lidos pelo n8n em `$json.body`)

`name`, `company`, `email`, `phone`, `project_type` (rótulo), `budget_range`
(rótulo), `message` (descrição + informações adicionais), `preferred_contact`,
`deadline`.

## Como testar

- **Formulário:** enviar um orçamento no site (ou `curl` no webhook com corpo
  form-urlencoded). Os 4 números devem receber o aviso.
- **WhatsApp:** mandar uma mensagem para o WhatsApp da Gump **de outro número**. O
  fluxo dispara e Rafael/Joelson/Vanessa recebem o aviso.

## Manutenção

- Se o Z-API trocar o token, atualizar a URL e o `Client-Token` nos nós HTTP.
- Se o editor do n8n mudar de host, atualizar `WEBHOOK_URL` em `leadNotify.ts`.
- O webhook "ao receber" do Z-API precisa continuar apontando para o endpoint de
  produção do n8n (`/webhook/gump-whatsapp-lead`), que só funciona com o workflow
  **ativo**.
