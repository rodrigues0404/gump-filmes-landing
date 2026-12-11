/**
 * Disparo de eventos de conversao.
 *
 * ARQUITETURA (decidida em dez/2026): o GTM e a API de Conversoes da Meta (CAPI)
 * sao a FONTE UNICA de rastreamento. O contêiner GTM-NCWPRJ2H carrega o GA4 e o
 * Meta Pixel e espelha automaticamente os eventos do GA4 para o Pixel/CAPI
 * (ex.: o evento padrao do GA4 `generate_lead` vira o evento padrao `Lead` no
 * Pixel). Por isso, o site NAO injeta mais GA4/Pixel direto (campos vazios em
 * Admin > SEO Pro > Tracking, so o GTM fica preenchido) e aqui disparamos apenas
 * o evento do GA4. Quem encaminha para o Pixel/CAPI e o GTM.
 *
 * NAO voltar a disparar `fbq` direto nem a empurrar um evento proprio no
 * dataLayer: as duas coisas fazem o CAPI contar o Lead duas vezes.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export interface LeadTrackingData {
  /** Nome do conteudo/origem (ex.: "Budget Request - comercial"). */
  content_name?: string
  /** Categoria do conteudo (ex.: "Lead Generation"). */
  content_category?: string
  /** Valor estimado do lead, para otimizacao de campanha. */
  value?: number
  /** Moeda (padrao BRL). */
  currency?: string
  /** Tipo de projeto selecionado no formulario. */
  project_type?: string
  /** Forma de contato preferida. */
  contact_method?: string
  /** "business" ou "individual". */
  client_type?: string
}

/**
 * Dispara o evento de Lead. Chame uma unica vez, apenas apos o envio do
 * formulario ter sido confirmado.
 *
 * Envia o evento padrao do GA4 `generate_lead`; o GTM/CAPI cuida de espelhar
 * para o Meta Pixel (evento `Lead`) e para a API de Conversoes server-side.
 * O `gtag` fica disponivel porque o GTM carrega o GA4 no contêiner.
 */
export function trackLeadConversion(data: LeadTrackingData = {}): void {
  if (typeof window === 'undefined') return

  const value = typeof data.value === 'number' ? data.value : 0
  const currency = data.currency || 'BRL'

  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'generate_lead', {
        value,
        currency,
        content_name: data.content_name,
        content_category: data.content_category,
        project_type: data.project_type,
        contact_method: data.contact_method,
        client_type: data.client_type,
      })
    } else {
      console.warn('[tracking] gtag indisponivel: evento de Lead nao enviado.')
    }
  } catch (e) {
    console.error('[tracking] Falha ao disparar generate_lead no GA4:', e)
  }
}
