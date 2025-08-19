# Documentação - Gump Filmes

## 📚 Índice da Documentação

### 🎬 Sistema de Upload
- **[Upload System](./upload-system.md)** - Documentação completa do sistema de upload
- **[Quick Start](./upload-quick-start.md)** - Guia rápido de implementação
- **[Troubleshooting](./upload-troubleshooting.md)** - Solução de problemas

### 🎯 Sistemas Específicos
- **[Hero System](./hero-system-summary.md)** - Sistema de vídeo hero
- **[Hero Video Integration](./hero-video-integration.md)** - Integração de vídeos
- **[Budget System](./budget-system.md)** - Sistema de orçamentos

### 🔧 Configuração
- **[Supabase Setup](./supabase-setup.md)** - Configuração do Supabase
- **[Troubleshooting Hero Video](./troubleshooting-hero-video.md)** - Debug de vídeos

## 🚀 Sistemas Implementados

### ✅ Sistema de Upload (v1.0)
- **Status**: Funcionando perfeitamente
- **Funcionalidades**: Upload múltiplo, progresso, retry, validação
- **Integração**: Supabase Storage
- **Componente**: `SimpleMultiFileUpload`

### ✅ Sistema Hero
- **Status**: Implementado
- **Funcionalidades**: Vídeo de fundo, configurações dinâmicas
- **Integração**: Supabase + Admin

### ✅ Sistema de Orçamentos
- **Status**: Implementado
- **Funcionalidades**: Solicitação e gerenciamento de orçamentos
- **Integração**: Supabase + Admin

## 🧪 Páginas de Teste

- `/upload-test` - Teste completo do sistema de upload
- Outras páginas de teste conforme necessário

## 📁 Estrutura do Projeto

```
src/
├── components/
│   ├── admin/          # Componentes administrativos
│   ├── sections/       # Seções do site
│   └── ui/            # Componentes de UI
├── hooks/             # React hooks customizados
├── services/          # Serviços (API, Supabase)
├── lib/              # Utilitários e configurações
└── pages/            # Páginas da aplicação

docs/                 # Documentação
├── upload-system.md
├── upload-quick-start.md
├── upload-troubleshooting.md
└── ...

.kiro/specs/         # Especificações de features
└── admin-video-system/
```

## 🔗 Links Úteis

- **Supabase Dashboard**: https://supabase.com/dashboard
- **Projeto Supabase**: https://ankhdljbdcmawlbvytuf.supabase.co
- **Storage Bucket**: projects

---

**Última atualização**: 14/08/2025  
**Versão da documentação**: 1.0