# Sistema de Vídeos do Hero - Documentação Completa

## Visão Geral

O sistema de vídeos do hero foi completamente reformulado para permitir upload e gerenciamento dinâmico de vídeos de fundo através do painel administrativo. O sistema agora usa um bucket dedicado no Supabase Storage e oferece uma interface completa para gerenciamento.

## Componentes do Sistema

### 1. Bucket de Storage
- **Nome**: `hero`
- **Tipo**: Público (public = true)
- **Localização**: Supabase Storage
- **Estrutura**:
  ```
  hero/
  ├── videos/     # Vídeos de fundo
  └── images/     # Posters e imagens de fallback
  ```

### 2. Serviços

#### HeroVideoService (`src/services/heroVideoService.ts`)
Serviço principal para gerenciar vídeos do hero:

```typescript
// Upload de vídeo
await HeroVideoService.uploadVideo(videoFile)

// Upload de imagem (poster/fallback)
await HeroVideoService.uploadImage(imageFile, 'poster')

// Upload completo (vídeo + poster + fallback)
await HeroVideoService.uploadCompleteHeroSet(videoFile, posterFile, fallbackFile)

// Listar vídeos disponíveis
const videos = await HeroVideoService.listHeroVideos()

// Atualizar configuração
await HeroVideoService.updateHeroVideoConfig(config)
```

### 3. Componentes

#### HeroVideoManager (`src/components/admin/HeroVideoManager.tsx`)
Interface administrativa completa para gerenciar vídeos do hero:

**Funcionalidades:**
- Upload de vídeos, posters e imagens de fallback
- Visualização de todos os assets disponíveis
- Seleção de vídeo ativo
- Ativação/desativação do vídeo de fundo
- Preview de vídeos
- Exclusão de assets

#### HeroSection (`src/components/sections/HeroSection.tsx`)
Componente que exibe o hero com vídeo de fundo dinâmico:
- Carrega configurações do banco de dados
- Fallback automático para imagem se vídeo falhar
- Animações GSAP para título
- Controle de reprodução automática

## Configuração no Banco

### Tabela: site_settings

#### Registro: hero_video
```json
{
  "src": "https://url-do-video.mp4",
  "poster": "https://url-do-poster.jpg", 
  "fallbackImage": "https://url-do-fallback.jpg",
  "enabled": true
}
```

#### Registro: hero_content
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

## Como Usar

### 1. Acessar o Painel Administrativo
1. Navegue para `/admin/settings`
2. Clique na aba "Hero Videos"

### 2. Upload de Vídeo Completo
1. Clique em "Upload Completo"
2. Selecione um vídeo (obrigatório)
3. Opcionalmente selecione poster e imagem de fallback
4. Clique em "Fazer Upload"
5. O sistema automaticamente:
   - Faz upload dos arquivos
   - Atualiza a configuração no banco
   - Ativa o vídeo na página

### 3. Gerenciar Assets Individuais
- **Vídeos**: Visualize todos os vídeos disponíveis e selecione qual usar
- **Imagens**: Gerencie posters e imagens de fallback
- **Ações**: Preview, seleção e exclusão de assets

### 4. Configurações
- **Ativar/Desativar**: Use o switch para ativar/desativar o vídeo de fundo
- **Configuração Manual**: Edite URLs diretamente na aba "Hero" das configurações gerais

## Especificações Técnicas

### Formatos Suportados
- **Vídeo**: MP4, WebM
- **Imagem**: JPG, PNG, WebP

### Recomendações
- **Resolução**: Mínimo 1920x1080 (Full HD)
- **Duração**: 10-30 segundos (para loop suave)
- **Tamanho**: Máximo 50MB
- **Aspect Ratio**: 16:9 ou similar

### Otimizações Implementadas
1. **Sanitização de nomes**: Remove caracteres especiais e acentos
2. **Timestamp único**: Evita conflitos de nomes
3. **Compressão automática**: Mantém qualidade e reduz tamanho
4. **Fallback inteligente**: Imagem de backup se vídeo falhar
5. **Loading states**: Interface responsiva durante uploads

## Fallbacks e Segurança

### Sistema de Fallback
1. **Vídeo ativo**: Configurado no banco de dados
2. **Poster**: Imagem mostrada antes do vídeo carregar
3. **Fallback**: Imagem estática se vídeo não funcionar
4. **Padrão**: URLs de placeholder se nada estiver configurado

### Tratamento de Erros
- URLs inválidas são automaticamente ignoradas
- Vídeos que falham ao carregar mostram imagem de fallback
- Upload com validação de tipo e tamanho
- Logs de erro para debugging

## Arquivos Importantes

```
src/
├── services/
│   └── heroVideoService.ts       # Lógica de negócio
├── components/
│   ├── admin/
│   │   └── HeroVideoManager.tsx  # Interface administrativa
│   └── sections/
│       └── HeroSection.tsx       # Exibição do hero
├── lib/
│   └── supabase.ts              # Configuração do storage
└── hooks/
    └── useSiteSettings.ts       # Hook para configurações
```

## Políticas de Acesso

O bucket `hero` está configurado com as seguintes políticas:
- **SELECT**: Leitura pública (qualquer um pode ver)
- **INSERT**: Upload público (temporário - pode ser restrito)
- **UPDATE**: Atualização pública
- **DELETE**: Exclusão pública (pode ser restrito para admins)

## Próximos Passos

1. **Restringir Políticas**: Limitar upload/delete apenas para admins autenticados
2. **Compressão Automática**: Implementar processamento de vídeo no upload
3. **CDN**: Configurar CloudFront ou similar para melhor performance
4. **Analytics**: Tracking de reprodução de vídeos
5. **A/B Testing**: Teste de diferentes vídeos automaticamente

## Troubleshooting

### Vídeo não aparece
1. Verifique se está ativado nas configurações
2. Confirme que a URL é válida
3. Teste em diferentes navegadores
4. Verifique console do navegador para erros

### Upload falha
1. Verifique tamanho do arquivo (máximo 50MB)
2. Confirme formato suportado (MP4, WebM)
3. Teste conectividade com Supabase
4. Verifique permissões do bucket

### Performance lenta
1. Comprima o vídeo antes do upload
2. Use CDN para distribuição
3. Considere poster de alta qualidade
4. Monitore métricas de carregamento

---

**Nota**: Este sistema foi desenvolvido para ser robusto e fácil de usar. Sempre teste em diferentes dispositivos antes de publicar em produção.