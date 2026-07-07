import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface BudgetRecord {
  name: string
  email: string
  phone?: string
  company?: string
  project_type: string
  project_description: string
  budget_range?: string
  deadline?: string
  preferred_contact: string
  additional_info?: string
}

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { record } = await req.json() as { record: BudgetRecord }
    
    if (!record) {
      return new Response(JSON.stringify({ error: 'No record data provided' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    if (!resendApiKey) {
      console.error('RESEND_API_KEY environment variable is missing')
      return new Response(JSON.stringify({ error: 'Missing RESEND_API_KEY' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Configurações do Remetente (Usar onboarding@resend.dev se o domínio não estiver verificado)
    // Se o cliente já tiver domínio configurado no Resend, usa orcamentos@gumpfilmes.com.br
    const fromEmail = "Gump Filmes <orcamentos@gumpfilmes.com.br>"
    const adminEmail = "contato@gumpfilmes.com.br"

    // 1. Template de Confirmação para o Cliente (Dark Theme Gump Filmes)
    const clientHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #121212; color: #ffffff; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
          .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; background-color: #1c1c1c; border-radius: 8px; border: 1px solid #2d2d2d; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #ff8c00; letter-spacing: 2px; }
          .content { line-height: 1.6; font-size: 16px; color: #dddddd; }
          .highlight { color: #ff8c00; font-weight: bold; }
          .details { background-color: #262626; border-left: 4px solid #ff8c00; padding: 15px; margin: 20px 0; border-radius: 4px; }
          .details p { margin: 8px 0; font-size: 14px; }
          .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #666666; border-top: 1px solid #2d2d2d; padding-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">GUMP FILMES</div>
          </div>
          <div class="content">
            <p>Olá, <span class="highlight">${record.name}</span>!</p>
            <p>Tudo bem? Recebemos a sua solicitação de orçamento para a <strong>Gump Filmes</strong>. Nossa equipe já está analisando as informações para desenhar a melhor proposta para o seu projeto.</p>
            
            <p>Aqui está o resumo dos dados enviados:</p>
            <div class="details">
              <p><strong>Tipo de Projeto:</strong> ${record.project_type}</p>
              <p><strong>Descrição:</strong> ${record.project_description}</p>
              ${record.budget_range ? `<p><strong>Estimativa de Verba:</strong> ${record.budget_range}</p>` : ''}
              ${record.deadline ? `<p><strong>Prazo desejado:</strong> ${record.deadline}</p>` : ''}
              <p><strong>Contato Preferencial:</strong> ${record.preferred_contact.toUpperCase()}</p>
            </div>

            <p>Um dos nossos especialistas entrará em contato com você muito em breve através do canal preferencial informado.</p>
            
            <p>Atenciosamente,<br><span class="highlight">Equipe Gump Filmes</span></p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Gump Filmes LTDA. Todos os direitos reservados.</p>
            <p>Criatividade e tecnologia para o audiovisual.</p>
          </div>
        </div>
      </body>
      </html>
    `

    // 2. Template de Notificação para a Gump Filmes (Admin)
    const adminHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; background-color: #f4f4f4; color: #333333; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 20px auto; padding: 20px; background-color: #ffffff; border-radius: 8px; border: 1px solid #dddddd; }
          .header { background-color: #1c1c1c; color: #ff8c00; padding: 15px; text-align: center; border-radius: 6px 6px 0 0; font-weight: bold; font-size: 20px; }
          .content { padding: 20px; line-height: 1.6; }
          .field { margin-bottom: 12px; border-bottom: 1px solid #eeeeee; padding-bottom: 8px; }
          .field-name { font-weight: bold; color: #555555; }
          .field-value { color: #111111; }
          .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #888888; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            NOVA SOLICITAÇÃO DE ORÇAMENTO
          </div>
          <div class="content">
            <p>Um novo lead acabou de solicitar um orçamento pelo site:</p>
            
            <div class="field">
              <span class="field-name">Nome:</span>
              <span class="field-value">${record.name}</span>
            </div>
            <div class="field">
              <span class="field-name">Email:</span>
              <span class="field-value">${record.email}</span>
            </div>
            <div class="field">
              <span class="field-name">Telefone:</span>
              <span class="field-value">${record.phone || 'Não informado'}</span>
            </div>
            <div class="field">
              <span class="field-name">Empresa:</span>
              <span class="field-value">${record.company || 'Não informado'}</span>
            </div>
            <div class="field">
              <span class="field-name">Tipo de Projeto:</span>
              <span class="field-value">${record.project_type}</span>
            </div>
            <div class="field">
              <span class="field-name">Descrição do Projeto:</span>
              <div class="field-value" style="background-color: #f9f9f9; padding: 10px; border-radius: 4px; border: 1px solid #eeeeee; margin-top: 5px; white-space: pre-wrap;">${record.project_description}</div>
            </div>
            <div class="field">
              <span class="field-name">Faixa de Orçamento:</span>
              <span class="field-value">${record.budget_range || 'Não informado'}</span>
            </div>
            <div class="field">
              <span class="field-name">Prazo:</span>
              <span class="field-value">${record.deadline || 'Não informado'}</span>
            </div>
            <div class="field">
              <span class="field-name">Contato Preferencial:</span>
              <span class="field-value">${record.preferred_contact.toUpperCase()}</span>
            </div>
            ${record.additional_info ? `
            <div class="field">
              <span class="field-name">Informações Adicionais:</span>
              <div class="field-value" style="background-color: #f9f9f9; padding: 10px; border-radius: 4px; border: 1px solid #eeeeee; margin-top: 5px; white-space: pre-wrap;">${record.additional_info}</div>
            </div>` : ''}
          </div>
          <div class="footer">
            <p>Este email foi gerado automaticamente pelo site Gump Filmes via Supabase Edge Functions.</p>
          </div>
        </div>
      </body>
      </html>
    `

    // Disparar os emails para o Resend em paralelo
    const [clientRes, adminRes] = await Promise.all([
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${resendApiKey}`
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [record.email],
          subject: "Recebemos seu pedido de orçamento! 🎬 | Gump Filmes",
          html: clientHtml
        })
      }),
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${resendApiKey}`
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          subject: `⚡️ Novo Orçamento - ${record.name} (${record.company || 'PF'})`,
          html: adminHtml
        })
      })
    ])

    const clientData = await clientRes.json()
    const adminData = await adminRes.json()

    console.log('Resend Response Client:', clientData)
    console.log('Resend Response Admin:', adminData)

    if (!clientRes.ok || !adminRes.ok) {
      return new Response(JSON.stringify({ 
        error: 'Error sending email via Resend', 
        client: clientData, 
        admin: adminData 
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ success: true, clientMessageId: clientData.id, adminMessageId: adminData.id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Edge Function Exception:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
