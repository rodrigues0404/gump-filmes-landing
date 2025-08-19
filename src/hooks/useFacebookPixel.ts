import { useSEOSettings } from './useSEOSettings'

// Declaração global para fbq
declare global {
  interface Window {
    fbq: any
  }
}

interface FacebookPixelEvents {
  // Eventos padrão do Facebook
  trackPageView: () => void
  trackLead: (data?: any) => void
  trackContact: (data?: any) => void
  trackSubmitApplication: (data?: any) => void
  trackViewContent: (data?: any) => void
  trackInitiateCheckout: (data?: any) => void
  
  // Eventos customizados para produtora
  trackBudgetRequest: (data?: any) => void
  trackProjectView: (data?: any) => void
  trackVideoPlay: (data?: any) => void
  trackContactForm: (data?: any) => void
}

export const useFacebookPixel = (): FacebookPixelEvents => {
  const { seoSettings } = useSEOSettings()

  const trackEvent = (eventName: string, data?: any) => {
    // Só rastrear se o pixel estiver configurado
    if (!seoSettings.facebook_pixel_id) {
      console.log('Facebook Pixel não configurado')
      return
    }

    // Verificar se fbq está disponível
    if (typeof window !== 'undefined' && window.fbq) {
      try {
        if (data) {
          window.fbq('track', eventName, data)
        } else {
          window.fbq('track', eventName)
        }
        console.log(`Facebook Pixel: ${eventName} tracked`, data)
      } catch (error) {
        console.error('Erro ao rastrear evento do Facebook Pixel:', error)
      }
    } else {
      console.warn('Facebook Pixel (fbq) não está carregado')
    }
  }

  return {
    // Eventos padrão
    trackPageView: () => trackEvent('PageView'),
    
    trackLead: (data) => trackEvent('Lead', data),
    
    trackContact: (data) => trackEvent('Contact', data),
    
    trackSubmitApplication: (data) => trackEvent('SubmitApplication', data),
    
    trackViewContent: (data) => trackEvent('ViewContent', {
      content_type: 'product',
      ...data
    }),
    
    trackInitiateCheckout: (data) => trackEvent('InitiateCheckout', data),

    // Eventos customizados para produtora
    trackBudgetRequest: (data) => trackEvent('Lead', {
      content_name: 'Budget Request',
      content_category: 'Lead Generation',
      value: data?.estimatedValue || 0,
      currency: 'BRL',
      ...data
    }),

    trackProjectView: (data) => trackEvent('ViewContent', {
      content_type: 'project',
      content_name: data?.projectTitle || 'Project',
      content_category: 'Portfolio',
      ...data
    }),

    trackVideoPlay: (data) => trackEvent('ViewContent', {
      content_type: 'video',
      content_name: data?.videoTitle || 'Video',
      content_category: 'Media',
      ...data
    }),

    trackContactForm: (data) => trackEvent('Contact', {
      content_name: 'Contact Form',
      content_category: 'Lead Generation',
      ...data
    })
  }
}

// Hook para eventos customizados
export const useCustomPixelEvent = () => {
  const { seoSettings } = useSEOSettings()

  const trackCustomEvent = (eventName: string, data?: any) => {
    if (!seoSettings.facebook_pixel_id || typeof window === 'undefined' || !window.fbq) {
      return
    }

    try {
      window.fbq('trackCustom', eventName, data)
      console.log(`Facebook Pixel Custom: ${eventName}`, data)
    } catch (error) {
      console.error('Erro ao rastrear evento customizado:', error)
    }
  }

  return { trackCustomEvent }
}

// Tipos para facilitar o uso
export interface BudgetRequestData {
  service_type?: string
  estimated_budget?: number
  project_timeline?: string
  client_type?: 'individual' | 'business'
}

export interface ProjectViewData {
  project_id?: string
  project_title?: string
  project_category?: string
  project_type?: 'commercial' | 'institutional' | 'creative'
}

export interface VideoPlayData {
  video_id?: string
  video_title?: string
  video_duration?: number
  play_position?: number
}

export interface ContactFormData {
  form_location?: string
  contact_method?: 'email' | 'phone' | 'whatsapp'
  message_length?: number
}