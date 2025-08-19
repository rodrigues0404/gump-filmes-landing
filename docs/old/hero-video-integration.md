# Integração de Vídeo de Fundo - Hero Section

## Visão Geral

A Hero Section foi configurada para suportar vídeos de fundo com sistema robusto de fallback e otimizações de performance. O componente está localizado em `src/components/sections/HeroSection.tsx`.

## Como Trocar o Vídeo

### 1. Configuração Dinâmica (Recomendado)

O vídeo de fundo agora é gerenciado dinamicamente pelo banco de dados Supabase. Use o painel administrativo para alterar:

```typescript
// Usar o componente HeroSettingsManager
import { HeroSettingsManager } from '@/components/admin/HeroSettingsManager'

// Ou programaticamente
import { updateSiteSetting } from '@/hooks/useSiteSettings'

await updateSiteSetting('hero_video', {
  src: "https://exemplo.com/novo-video.mp4",
  poster: "https://exemplo.com/poster.jpg", 
  fallbackImage: "https://exemplo.com/fallback.jpg",
  enabled: true
})
```

### 2. Configuração Manual (Fallback)

Se o banco não estiver disponível, o componente usa configurações padrão definidas no código:

```typescript
const defaultVideoConfig = {
  src: "SEU_VIDEO_AQUI.mp4", // ← URL do seu vídeo
  poster: "SUA_IMAGEM_POSTER.jpg", // ← Imagem de preview
  fallbackImage: "SUA_IMAGEM_FALLBACK.jpg", // ← Imagem de backup
  enabled: true
}
```

### 2. Propriedades do videoConfig

- **`src`**: URL do arquivo de vídeo principal
- **`poster`**: Imagem exibida antes do vídeo carregar
- **`fallbackImage`**: Imagem de backup caso o vídeo falhe

## Especificações Técnicas

### Formatos Suportados
- **MP4** (recomendado para compatibilidade)
- **WebM** (fallback automático)

### Otimizações Implementadas

1. **Preload**: `preload="metadata"` - carrega apenas metadados inicialmente
2. **Autoplay**: Configurado com `muted` para funcionar em todos os navegadores
3. **Loop**: Vídeo em loop contínuo
4. **PlaysInline**: Evita fullscreen em dispositivos móveis

### Sistema de Fallback

```typescript
onError={(e) => {
  console.error('Erro ao carregar vídeo:', e)
  // Esconde o vídeo e mostra imagem de fallback
  if (videoRef.current) {
    videoRef.current.style.display = 'none'
  }
}}
```

## Estrutura de Camadas

```
Hero Section
├── Vídeo de fundo (z-index: auto)
├── Imagem de fallback (z-index: -1)
├── Overlay escuro (bg-black/60)
├── Gradiente inferior (bg-hero-gradient)
└── Conteúdo (z-index: 10)
```

## Requisitos do Vídeo

### Recomendações Técnicas
- **Resolução**: Mínimo 1920x1080 (Full HD)
- **Formato**: MP4 com codec H.264
- **Duração**: 10-30 segundos (para loop suave)
- **Tamanho**: Máximo 10MB para boa performance
- **Aspect Ratio**: 16:9 ou similar

### Otimização de Arquivo
```bash
# Exemplo de compressão com FFmpeg
ffmpeg -i input.mp4 -c:v libx264 -crf 28 -c:a aac -b:a 128k output.mp4
```

## Hospedagem do Vídeo

### Opções Recomendadas
1. **CDN próprio** (melhor performance)
2. **Vimeo** (com link direto)
3. **AWS S3 + CloudFront**
4. **Vercel/Netlify** (para arquivos pequenos)

### Exemplo de URLs
```typescript
// CDN próprio
src: "https://cdn.seusite.com/videos/hero-video.mp4"

// Vimeo (link direto)
src: "https://player.vimeo.com/external/VIDEO_ID.mp4"

// AWS S3
src: "https://bucket.s3.amazonaws.com/hero-video.mp4"
```

## Controles Avançados

### Ref do Vídeo
O componente expõe uma ref (`videoRef`) para controle programático:

```typescript
// Pausar vídeo
videoRef.current?.pause()

// Reproduzir vídeo
videoRef.current?.play()

// Alterar volume (se não estiver muted)
videoRef.current.volume = 0.5
```

### Eventos Disponíveis
- `onLoadStart`: Quando inicia o carregamento
- `onCanPlay`: Quando pode começar a reproduzir
- `onError`: Quando há erro no carregamento
- `onEnded`: Quando termina (não aplicável com loop)

## Troubleshooting

### Vídeo Não Carrega
1. Verificar se a URL está acessível
2. Confirmar formato do arquivo (MP4 recomendado)
3. Checar console do navegador para erros
4. Testar em diferentes navegadores

### Performance Lenta
1. Reduzir tamanho do arquivo
2. Usar CDN para hospedagem
3. Considerar usar poster de alta qualidade
4. Implementar lazy loading se necessário

### Problemas Mobile
1. Verificar se `playsInline` está configurado
2. Testar autoplay em diferentes dispositivos
3. Considerar desabilitar vídeo em conexões lentas

## Exemplo Completo

```typescript
const videoConfig = {
  src: "https://cdn.produtorax.com/videos/hero-background.mp4",
  poster: "https://cdn.produtorax.com/images/hero-poster.jpg",
  fallbackImage: "https://cdn.produtorax.com/images/hero-fallback.jpg"
}
```

## Próximos Passos

1. Substitua as URLs no `videoConfig`
2. Teste em diferentes dispositivos
3. Monitore performance de carregamento
4. Considere implementar lazy loading se necessário

---

**Nota**: Sempre teste o vídeo em diferentes navegadores e dispositivos antes de fazer deploy em produção.
## 
Gerenciamento Dinâmico

### Painel Administrativo

O componente `HeroSettingsManager` permite gerenciar:

- **Vídeo de fundo**: URL, poster, fallback e ativação/desativação
- **Conteúdo**: Título, subtítulo, logo e textos dos botões
- **Preview em tempo real** das alterações

### Hooks Disponíveis

```typescript
// Buscar configurações da hero
const { videoSettings, contentSettings, loading } = useHeroSettings()

// Buscar configuração específica
const { setting, loading } = useSiteSetting('hero_video')

// Buscar múltiplas configurações
const { settings, loading } = useSiteSettings(['hero_video', 'hero_content'])

// Atualizar configuração
await updateSiteSetting('hero_video', newVideoConfig)
```

### Estrutura do Banco

A tabela `site_settings` armazena as configurações:

```sql
CREATE TABLE site_settings (
  id UUID PRIMARY KEY,
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Configurações Padrão

#### hero_video
```json
{
  "src": "https://exemplo.com/video.mp4",
  "poster": "https://exemplo.com/poster.jpg",
  "fallbackImage": "https://exemplo.com/fallback.jpg", 
  "enabled": true
}
```

#### hero_content
```json
{
  "title": "O futuro da produção audiovisual chegou...",
  "subtitle": "Fazemos vídeos bons ficarem extraordinários",
  "logo": "/logo.svg",
  "buttons": {
    "primary": "Orçamento",
    "secondary": "Portfólio"
  }
}
```

## Funcionalidades Avançadas

### Ativação/Desativação do Vídeo

```typescript
// Desabilitar vídeo (mostra apenas imagem de fallback)
await updateSiteSetting('hero_video', {
  ...currentSettings,
  enabled: false
})
```

### Conteúdo Dinâmico

O título é processado automaticamente para destacar palavras-chave:
- "produção", "audiovisual", "storytelling", "premiado" recebem destaque visual

### Cache e Performance

- Configurações são carregadas uma vez por sessão
- Fallbacks garantem que o site funcione mesmo sem banco
- Loading states evitam flash de conteúdo

## Exemplo de Uso Completo

```typescript
// Página de admin
import { HeroSettingsManager } from '@/components/admin/HeroSettingsManager'

const AdminPage = () => (
  <div>
    <h1>Configurações do Site</h1>
    <HeroSettingsManager />
  </div>
)

// Componente hero (já configurado)
import { HeroSection } from '@/components/sections/HeroSection'

const HomePage = () => (
  <HeroSection onOrcamentoClick={() => console.log('Orçamento')} />
)
```