import { useEffect } from 'react'
import { useSEOSettings } from '@/hooks/useSEOSettings'

export const SEOHead = () => {
  const { seoSettings, loading } = useSEOSettings()

  useEffect(() => {
    if (loading) return

    // Atualizar título dinamicamente
    document.title = seoSettings.title

    // Atualizar meta description
    const descMeta = document.querySelector('meta[name="description"]')
    if (descMeta) {
      descMeta.setAttribute('content', seoSettings.description)
    }

    // Atualizar meta keywords
    const keywordsMeta = document.querySelector('meta[name="keywords"]')
    if (keywordsMeta) {
      keywordsMeta.setAttribute('content', seoSettings.keywords)
    }

    // Atualizar Open Graph
    const ogTitle = document.querySelector('meta[property="og:title"]')
    const ogDesc = document.querySelector('meta[property="og:description"]')
    const ogImage = document.querySelector('meta[property="og:image"]')
    
    if (ogTitle) ogTitle.setAttribute('content', seoSettings.title)
    if (ogDesc) ogDesc.setAttribute('content', seoSettings.description)
    if (ogImage) ogImage.setAttribute('content', seoSettings.og_image)

    // Atualizar Twitter Cards
    const twitterTitle = document.querySelector('meta[name="twitter:title"]')
    const twitterDesc = document.querySelector('meta[name="twitter:description"]')
    const twitterImage = document.querySelector('meta[name="twitter:image"]')
    
    if (twitterTitle) twitterTitle.setAttribute('content', seoSettings.title)
    if (twitterDesc) twitterDesc.setAttribute('content', seoSettings.description)
    if (twitterImage) twitterImage.setAttribute('content', seoSettings.og_image)

    // Google Analytics (se configurado)
    if (seoSettings.google_analytics_id && !document.querySelector('#ga-script')) {
      const gaScript = document.createElement('script')
      gaScript.id = 'ga-script'
      gaScript.async = true
      gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${seoSettings.google_analytics_id}`
      document.head.appendChild(gaScript)

      const gaConfigScript = document.createElement('script')
      gaConfigScript.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${seoSettings.google_analytics_id}');
      `
      document.head.appendChild(gaConfigScript)
    }

    // Google Tag Manager (se configurado)
    if (seoSettings.google_tag_manager_id && !document.querySelector('#gtm-script')) {
      const gtmScript = document.createElement('script')
      gtmScript.id = 'gtm-script'
      gtmScript.innerHTML = `
        (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','${seoSettings.google_tag_manager_id}');
      `
      document.head.appendChild(gtmScript)
    }

    // Facebook Pixel (se configurado)
    if (seoSettings.facebook_pixel_id && !document.querySelector('#fb-pixel-script')) {
      const fbPixelScript = document.createElement('script')
      fbPixelScript.id = 'fb-pixel-script'
      fbPixelScript.innerHTML = `
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${seoSettings.facebook_pixel_id}');
        fbq('track', 'PageView');
      `
      document.head.appendChild(fbPixelScript)

      // Adicionar noscript fallback para Facebook Pixel
      const fbNoscript = document.createElement('noscript')
      fbNoscript.innerHTML = `
        <img height="1" width="1" style="display:none"
        src="https://www.facebook.com/tr?id=${seoSettings.facebook_pixel_id}&ev=PageView&noscript=1"/>
      `
      document.body.appendChild(fbNoscript)
    }

  }, [seoSettings, loading])

  // Componente não renderiza nada visualmente
  return null
}

// Hook para usar em páginas específicas
export const usePageSEO = (pageData: {
  title?: string
  description?: string
  image?: string
  url?: string
}) => {
  const { seoSettings } = useSEOSettings()

  useEffect(() => {
    const originalTitle = document.title
    
    if (pageData.title) {
      document.title = `${pageData.title} | ${seoSettings.title}`
    }

    // Cleanup - volta ao título original
    return () => {
      document.title = originalTitle
    }
  }, [pageData.title, seoSettings.title])
}