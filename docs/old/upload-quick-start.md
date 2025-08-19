# Upload System - Guia Rápido

## 🚀 Implementação em 5 Minutos

### 1. Importar o Componente

```tsx
import { SimpleMultiFileUpload } from '@/components/admin/SimpleMultiFileUpload'
```

### 2. Usar no seu Componente

```tsx
function MeuComponente() {
  return (
    <SimpleMultiFileUpload
      acceptedTypes="all"
      maxFiles={10}
      onUploadComplete={(files) => {
        console.log('Arquivos enviados:', files)
        // Aqui você pode salvar as URLs no banco de dados
        files.forEach(file => {
          console.log('URL pública:', file.result?.publicUrl)
        })
      }}
    />
  )
}
```

### 3. Pronto! 🎉

O sistema já está funcionando com:
- ✅ Drag & drop
- ✅ Validação automática
- ✅ Progresso em tempo real
- ✅ Upload para Supabase
- ✅ Retry automático

## 📋 Props Essenciais

```tsx
<SimpleMultiFileUpload
  projectId="meu-projeto"           // Organiza arquivos por projeto
  acceptedTypes="video"             // 'video' | 'image' | 'all'
  maxFiles={5}                      // Máximo de arquivos
  maxFileSize={50 * 1024 * 1024}    // 50MB por arquivo
  onUploadComplete={(files) => {
    // Salvar URLs no banco de dados
    files.forEach(file => {
      const url = file.result?.publicUrl
      // Salvar 'url' no seu banco de dados
    })
  }}
/>
```

## 🔗 URLs Geradas

Os arquivos ficam disponíveis em:
```
https://ankhdljbdcmawlbvytuf.supabase.co/storage/v1/object/public/projects/uploads/arquivo.ext
```

Com `projectId`:
```
https://ankhdljbdcmawlbvytuf.supabase.co/storage/v1/object/public/projects/meu-projeto/videos/arquivo.mp4
```

## 🧪 Testar

Acesse `/upload-test` e vá para a aba **"Simple Complete"** para testar.

---

**Documentação completa**: [upload-system.md](./upload-system.md)