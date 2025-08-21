# SEO System Setup - Sistema Híbrido Completo

## Visão Geral

Sistema SEO híbrido que combina configurações estáticas (protegidas) com configurações dinâmicas (administráveis). Permite otimização completa do site mantendo segurança em elementos críticos.

## Arquitetura do Sistema

### 1. Configurações Estáticas (Protegidas)
**Arquivo**: `src/hooks/useSEOSettings.ts`

```typescript
const STATIC_CONFIG = {
  baseUrl: 'https://gumpfilmes.com.br',
  language: 'pt-BR',
  country: 'BR',
  region: 'BR-RJ',
  robotsRules: {
    allow: ['/', '/portfolio/', '/orcamento/'],
    disallow: ['/admin/', '/test/', '/*?debug=*', '/*?utm_*']
  }
}
```

**Por que estático?**
- Previne quebras acidentais de SEO
- Mantém estrutura técnica consistente
- Protege against configurações incorretas

### 2. Configurações Dinâmicas (Admin)
**Interface**: `/admin/settings` → "SEO Pro"

**Campos administráveis**:
- Meta title
- Meta description  
- Keywords
- Open Graph image
- Google Analytics ID
- Google Tag Manager ID
- Facebook Pixel ID

## Configuração Inicial

### 1. Painel Administrativo

#### Aba "Básico":
```
Título da Página: "Gump Filmes - Produtora Audiovisual | Vídeos Comerciais & Institucionais"
Descrição: "Produtora audiovisual especializada em vídeos comerciais, institucionais e criativos. Criatividade potencializada por IA encontra storytelling premiado. Orçamento gratuito!"
Palavras-chave: "produtora audiovisual, vídeos comerciais, vídeos institucionais, storytelling, produção de vídeo, IA, criatividade, marketing digital, São Paulo"
```

#### Aba "Social":
```
Imagem Open Graph: "/og-image.png" (1200x630px recomendado)
```

#### Aba "Tracking":
```
Google Analytics ID: "G-XXXXXXXXXX"
Google Tag Manager ID: "GTM-XXXXXXX" 
Facebook Pixel ID: "1234567890123456"
```

### 2. Arquivos Estáticos Criados

#### `/public/robots.txt`:
```
User-agent: *
Allow: /
Allow: /portfolio/
Allow: /orcamento/
Disallow: /admin/
Disallow: /test/
Disallow: /*?debug=*
Disallow: /*?utm_*
Sitemap: https://gumpfilmes.com.br/sitemap.xml
```

#### `/public/sitemap.xml`:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>https://gumpfilmes.com.br/</loc>
    <lastmod>2024-01-01</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>https://gumpfilmes.com.br/og-image.png</image:loc>
      <image:title>Gump Filmes - Produtora Audiovisual</image:title>
    </image:image>
  </url>
</urlset>
```

## Meta Tags Implementadas

### 1. HTML Base (`index.html`)
```html
<!-- SEO Básico -->
<title>Gump Filmes - Produtora Audiovisual | Vídeos Comerciais & Institucionais</title>
<meta name="description" content="..."/>
<meta name="keywords" content="..."/>

<!-- Open Graph -->
<meta property="og:type" content="website"/>
<meta property="og:title" content="..."/>
<meta property="og:description" content="..."/>
<meta property="og:image" content="/og-image.png"/>
<meta property="og:url" content="https://gumpfilmes.com.br"/>

<!-- Twitter Cards -->
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="..."/>
<meta name="twitter:description" content="..."/>
<meta name="twitter:image" content="/og-image.png"/>

<!-- Estruturados -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "VideoProductionCompany",
  "name": "Gump Filmes",
  "description": "...",
  "url": "https://gumpfilmes.com.br",
  "sameAs": [
    "https://instagram.com/gumpfilmes",
    "https://linkedin.com/company/gumpfilmes"
  ]
}
</script>
```

### 2. Atualização Dinâmica (`SEOHead.tsx`)
```typescript
// Atualiza meta tags baseado nas configurações admin
useEffect(() => {
  document.title = seoSettings.title
  
  // Meta description
  const descMeta = document.querySelector('meta[name="description"]')
  if (descMeta) descMeta.setAttribute('content', seoSettings.description)
  
  // Open Graph
  const ogTitle = document.querySelector('meta[property="og:title"]')
  if (ogTitle) ogTitle.setAttribute('content', seoSettings.title)
  
  // Carregar tracking scripts se configurados
  if (seoSettings.google_analytics_id) {
    // Carregar GA4
  }
  
  if (seoSettings.facebook_pixel_id) {
    // Carregar Facebook Pixel
  }
}, [seoSettings])
```

## Scripts de Tracking

### 1. Google Analytics 4
**Carregamento**: Automático quando ID configurado
```javascript
gtag('config', 'G-XXXXXXXXXX');
```

### 2. Google Tag Manager
**Carregamento**: Automático quando ID configurado
```javascript
(function(w,d,s,l,i){...})(window,document,'script','dataLayer','GTM-XXXXXXX');
```

### 3. Facebook Pixel
**Carregamento**: Automático quando ID configurado
```javascript
fbq('init', '1234567890123456');
fbq('track', 'PageView');
```

## Banco de Dados

### 1. Tabela `site_settings`
```sql
CREATE TABLE site_settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value JSONB,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 2. Configurações Padrão
```sql
INSERT INTO site_settings (setting_key, setting_value, description) VALUES
('seo_title', '"Gump Filmes - Produtora Audiovisual | Vídeos Comerciais & Institucionais"', 'Título otimizado para SEO'),
('seo_description', '"Produtora audiovisual especializada..."', 'Meta description para SEO'),
('seo_keywords', '"produtora audiovisual, vídeos comerciais..."', 'Palavras-chave para SEO'),
('seo_og_image', '"/og-image.png"', 'Imagem para compartilhamento social'),
('google_analytics_id', '""', 'ID do Google Analytics'),
('google_tag_manager_id', '""', 'ID do Google Tag Manager'),
('facebook_pixel_id', '""', 'ID do Facebook Pixel');
```

## Performance e Otimização

### 1. Carregamento Inteligente
- Scripts só carregam quando IDs estão configurados
- Prevenção de duplicação com verificações de ID
- Fallbacks noscript para compatibilidade

### 2. Estrutura de Performance
```typescript
// Verificar se já foi carregado
if (!document.querySelector('#ga-script')) {
  // Carregar apenas se necessário
}
```

### 3. Otimizações de SEO
- Canonical URLs automáticas
- Meta tags responsivas
- Structured data para rich snippets
- Sitemap com imagens

## Monitoramento e Validação

### 1. Ferramentas de Teste
- **Google Search Console**: Indexação e rich snippets
- **Facebook Debugger**: Open Graph validation
- **Twitter Card Validator**: Twitter cards testing
- **Rich Results Test**: Structured data validation

### 2. Métricas de Sucesso
```
Core Web Vitals:
- Largest Contentful Paint (LCP) < 2.5s
- First Input Delay (FID) < 100ms
- Cumulative Layout Shift (CLS) < 0.1

SEO Metrics:
- Page Speed Score > 90
- Mobile Usability: 100%
- Rich Snippets: Válidos
- Index Coverage: 100%
```

### 3. Debugging
```javascript
// Console commands para debug
console.log(window.gtag) // Google Analytics
console.log(window.fbq)  // Facebook Pixel
console.log(window.dataLayer) // GTM
```

## Troubleshooting

### 1. Scripts Não Carregam
```typescript
// Verificar se settings estão salvos
const settings = await SettingsService.getSetting('google_analytics_id')
console.log('GA ID:', settings)

// Verificar se hook está funcionando
const { seoSettings } = useSEOSettings()
console.log('SEO Settings:', seoSettings)
```

### 2. Meta Tags Não Atualizam
- Verificar se `SEOHead` está no `App.tsx`
- Console errors no navegador
- Cache do navegador (Ctrl+F5)

### 3. Tracking Não Funciona
- Verificar IDs corretos nos settings
- Console errors de scripts bloqueados
- Ad blockers interferindo

## Atualizações Futuras

### 1. Server-Side Rendering (SSR)
- Meta tags dinâmicas no servidor
- Structured data server-side
- Performance ainda melhor

### 2. Enhanced E-commerce
- Tracking de projetos como produtos
- Funis de conversão avançados
- Attribution modeling

### 3. International SEO
- Hreflang tags
- Multi-linguagem
- Geo-targeting

---

**Data de Implementação**: Agosto 2025  
**Versão**: 1.0  
**Status**: ✅ Produção  
**Próximas Atualizações**: SSR, International SEO