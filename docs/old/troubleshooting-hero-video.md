# Troubleshooting - Hero Video

## Erro: "Erro ao carregar vídeo"

### Causa
O erro ocorre quando:
1. A URL do vídeo não é válida
2. O arquivo não existe no servidor
3. O formato do vídeo não é suportado
4. Problemas de CORS

### Soluções

#### 1. Verificar URL do Vídeo
```typescript
// URLs válidas para teste
const validVideoUrls = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
  "https://www.learningcontainer.com/wp-content/uploads/2020/05/sample-mp4-file.mp4"
]
```

#### 2. Desabilitar Vídeo Temporariamente
```sql
-- No Supabase, execute:
UPDATE site_settings 
SET setting_value = jsonb_set(setting_value, '{enabled}', 'false')
WHERE setting_key = 'hero_video';
```

#### 3. Usar Apenas Imagem de Fundo
```typescript
// No painel admin, desmarque "Vídeo Habilitado"
// Ou programaticamente:
await updateSiteSetting('hero_video', {
  ...currentSettings,
  enabled: false
})
```

### Melhorias Implementadas

#### 1. Tratamento Silencioso de Erros
```typescript
onError={() => {
  // Silenciosamente esconde o vídeo e mostra a imagem de fallback
  if (videoRef.current) {
    videoRef.current.style.display = 'none'
  }
}}
```

#### 2. Validação de URL
```typescript
const isValidVideoUrl = (url: string) => {
  try {
    new URL(url)
    return url.includes('.mp4') || url.includes('.webm') || url.includes('video')
  } catch {
    return false
  }
}
```

#### 3. Condições Inteligentes
```typescript
const shouldShowVideo = videoConfig.enabled && 
                        videoConfig.src && 
                        isValidVideoUrl(videoConfig.src) && 
                        !loading
```

## Como Testar

### 1. Usar Componente de Debug
```typescript
import { HeroDebug } from '@/components/debug/HeroDebug'

// Adicione no seu componente para ver o status
<HeroDebug />
```

### 2. Verificar Configurações no Banco
```sql
SELECT * FROM site_settings WHERE setting_key = 'hero_video';
```

### 3. Testar URLs Válidas
```typescript
// URLs de teste que funcionam
const testUrls = {
  bigBuckBunny: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  sampleVideo: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4"
}
```

## Configuração Recomendada para Produção

### 1. Hospedar Vídeo no Supabase Storage
```typescript
// Upload para o bucket
const { data, error } = await supabase.storage
  .from('videos')
  .upload('hero-background.mp4', videoFile)

// Obter URL pública
const { data: { publicUrl } } = supabase.storage
  .from('videos')
  .getPublicUrl('hero-background.mp4')
```

### 2. Usar CDN
```typescript
// Exemplo com Cloudflare, AWS CloudFront, etc.
const videoConfig = {
  src: "https://cdn.seusite.com/videos/hero-background.mp4",
  poster: "https://cdn.seusite.com/images/hero-poster.jpg",
  fallbackImage: "https://cdn.seusite.com/images/hero-fallback.jpg",
  enabled: true
}
```

### 3. Otimizar Vídeo
```bash
# Comprimir vídeo com FFmpeg
ffmpeg -i input.mp4 -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 128k output.mp4

# Criar versões WebM
ffmpeg -i input.mp4 -c:v libvpx-vp9 -crf 30 -b:v 0 -b:a 128k -c:a libopus output.webm
```

## Estados do Vídeo

### 1. Carregando
- Mostra apenas a imagem de fallback
- Loading state ativo

### 2. Vídeo Ativo
- Vídeo reproduzindo em loop
- Imagem de fallback como backup (z-index: -1)

### 3. Vídeo Desabilitado
- Apenas imagem de fallback visível
- Vídeo não é carregado

### 4. Erro de Carregamento
- Vídeo é escondido automaticamente
- Imagem de fallback assume o primeiro plano

## Monitoramento

### 1. Console Logs
```typescript
// Logs foram removidos para produção
// Para debug, adicione temporariamente:
console.log('Video config:', videoConfig)
console.log('Should show video:', shouldShowVideo)
```

### 2. Network Tab
- Verificar se o vídeo está sendo baixado
- Checar códigos de erro HTTP
- Monitorar tempo de carregamento

### 3. Performance
- Vídeos grandes podem afetar o carregamento
- Considere lazy loading para vídeos não críticos
- Use `preload="metadata"` para carregar apenas metadados

## Fallbacks Múltiplos

```typescript
const videoConfig = {
  src: "https://cdn.seusite.com/hero.mp4", // Primeira opção
  srcWebm: "https://cdn.seusite.com/hero.webm", // Segunda opção
  poster: "https://cdn.seusite.com/poster.jpg", // Preview
  fallbackImage: "https://cdn.seusite.com/fallback.jpg", // Backup final
  enabled: true
}
```

## Checklist de Produção

- [ ] Vídeo otimizado (< 10MB)
- [ ] Múltiplos formatos (MP4 + WebM)
- [ ] CDN configurado
- [ ] Poster image definido
- [ ] Fallback image definido
- [ ] Testes em diferentes navegadores
- [ ] Testes em dispositivos móveis
- [ ] Monitoramento de performance