/**
 * Disparo de eventos de conversao nos canais de rastreamento do site.
 *
 * Os tres canais (Meta Pixel, GA4 e dataLayer/GTM) sao injetados direto no site
 * por `SEOHead.tsx`, a partir dos IDs salvos em Admin > SEO Pro > Tracking.
 * Aqui apenas disparamos os eventos, cada canal de forma independente e
 * protegida: se um nao estiver carregado, os outros seguem normalmente.
 *
 * ATENCAO (contagem dupla): como GA4 e Pixel ja sao injetados pelo proprio site,
 * NAO configure, dentro do container do GTM, tags de GA4/Pixel ouvindo o evento
 * "lead" empurrado abaixo. Se fizer isso, cada lead sera contado duas vezes.
 * O push no dataLayer serve apenas para gatilhos proprios no GTM.
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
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
 * Dispara um evento de Lead nos tres canais instalados no site.
 * Chame uma unica vez, apenas apos o envio do formulario ter sido confirmado.
 */
export function trackLeadConversion(data: LeadTrackingData = {}): void {
  if (typeof window === 'undefined') return

  const value = typeof data.value === 'number' ? data.value : 0
  const currency = data.currency || 'BRL'

  // 1) Meta Pixel - evento padrao "Lead"
  try {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Lead', {
        content_name: data.content_name || 'Budget Request Form',
        content_category: data.content_category || 'Lead Generation',
        value,
        currency,
      })
    }
  } catch (e) {
    console.error('[tracking] Falha ao disparar Lead no Pixel:', e)
  }

  // 2) GA4 - evento recomendado "generate_lead"
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'generate_lead', {
        value,
        currency,
        project_type: data.project_type,
        contact_method: data.contact_method,
        client_type: data.client_type,
      })
    }
  } catch (e) {
    console.error('[tracking] Falha ao disparar generate_lead no GA4:', e)
  }

  // 3) GTM / dataLayer - evento generico "lead" para gatilhos proprios
  try {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({
      event: 'lead',
      lead_source: 'budget_form',
      value,
      currency,
      project_type: data.project_type,
      contact_method: data.contact_method,
      client_type: data.client_type,
    })
  } catch (e) {
    console.error('[tracking] Falha ao empurrar lead no dataLayer:', e)
  }
}
