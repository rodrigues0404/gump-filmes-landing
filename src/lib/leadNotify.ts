/**
 * Notificação de lead do formulário de orçamento.
 *
 * Ao enviar um orçamento com sucesso, dispara um webhook no n8n (Dinastia),
 * que avisa Rafael, Joelson e o WhatsApp da Gump via Z-API.
 *
 * Detalhes importantes:
 * - É "fire-and-forget": nunca bloqueia nem quebra o envio do formulário.
 *   Qualquer falha é engolida silenciosamente (o lead já foi gravado no Supabase).
 * - Envia como application/x-www-form-urlencoded (URLSearchParams) de propósito:
 *   é uma "simple request", então o navegador NÃO faz preflight CORS, e o POST
 *   chega ao n8n mesmo sem cabeçalhos CORS no webhook.
 * - keepalive: true garante que o POST sobreviva se a página navegar logo após.
 *
 * O n8n lê os campos em $json.body.<campo>.
 */

const WEBHOOK_URL =
  'https://dinastia-n8n-editor.lm1f5i.easypanel.host/webhook/gump-form-lead'

const PROJECT_TYPE_LABELS: Record<string, string> = {
  comercial: 'Comercial/Publicitário',
  institucional: 'Institucional/Corporativo',
  evento: 'Cobertura de Evento',
  documentario: 'Documentário',
  musical: 'Videoclipe/Musical',
  animacao: 'Motion Graphics/Animação',
  social_media: 'Conteúdo para Redes Sociais',
  outro: 'Outro',
}

const BUDGET_LABELS: Record<string, string> = {
  ate_5k: 'Até R$ 5.000',
  '5k_15k': 'R$ 5.000 - R$ 15.000',
  '15k_30k': 'R$ 15.000 - R$ 30.000',
  '30k_50k': 'R$ 30.000 - R$ 50.000',
  acima_50k: 'Acima de R$ 50.000',
  a_definir: 'A definir',
}

export interface FormLeadData {
  name?: string
  email?: string
  phone?: string
  company?: string
  project_type?: string
  project_description?: string
  budget_range?: string
  additional_info?: string
  preferred_contact?: string
  deadline?: string
}

/**
 * Dispara a notificação do lead do formulário. Não lança erros.
 */
export function notifyFormLead(data: FormLeadData): void {
  try {
    const params = new URLSearchParams()
    params.set('name', data.name || '')
    params.set('company', data.company || '')
    params.set('email', data.email || '')
    params.set('phone', data.phone || '')
    params.set(
      'project_type',
      (data.project_type && PROJECT_TYPE_LABELS[data.project_type]) ||
        data.project_type ||
        ''
    )
    params.set(
      'budget_range',
      (data.budget_range && BUDGET_LABELS[data.budget_range]) ||
        data.budget_range ||
        ''
    )
    params.set(
      'message',
      [data.project_description, data.additional_info]
        .filter(Boolean)
        .join(' | ') || ''
    )
    params.set('preferred_contact', data.preferred_contact || '')
    params.set('deadline', data.deadline || '')

    void fetch(WEBHOOK_URL, {
      method: 'POST',
      body: params,
      keepalive: true,
    }).catch(() => {
      /* silencioso: o lead já está salvo no Supabase */
    })
  } catch {
    /* noop */
  }
}
