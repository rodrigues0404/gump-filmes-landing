# Upload System - Troubleshooting

## 🚨 Problemas Comuns e Soluções

### 1. Tela Preta Durante Upload

**Sintomas**: A tela fica preta quando faz upload

**Causas Possíveis**:
- Erro JavaScript não tratado
- Loop infinito no hook
- Dependência circular

**Soluções**:
1. **Verificar console**: Abra F12 e veja erros
2. **Usar Error Boundary**: Componente já implementado
3. **Testar Direct Upload**: Use a aba "Direct Upload Test"
4. **Usar SimpleMultiFileUpload**: Ao invés do MultiFileUpload original

```tsx
// ✅ Use este (funciona)
import { SimpleMultiFileUpload } from '@/components/admin/SimpleMultiFileUpload'

// ❌ Evite este (pode dar problema)
import { MultiFileUpload } from '@/components/admin/MultiFileUpload'
```

### 2. "Storage bucket not accessible"

**Sintomas**: Erro ao verificar acesso ao storage

**Causas**:
- Bucket não existe
- Políticas RLS incorretas
- Credenciais inválidas

**Soluções**:
1. **Verificar bucket**:
```sql
SELECT * FROM storage.buckets WHERE name = 'projects';
```

2. **Recriar bucket** (via MCP):
```sql
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('projects', 'projects', true, 104857600, ARRAY['image/*', 'video/*']);
```

3. **Verificar políticas**:
```sql
SELECT * FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage';
```

### 3. Upload Não Inicia

**Sintomas**: Arquivo é adicionado à fila mas não faz upload

**Causas**:
- `processQueue` não está sendo chamado
- Estado da fila não atualiza
- Hook com dependências circulares

**Soluções**:
1. **Verificar logs**:
```
🎯 addToQueue called with files: [...]  ✅ Deve aparecer
📋 Updated queue: [...]                 ✅ Deve aparecer
🚀 Auto-triggering processQueue        ✅ Deve aparecer
📋 Found X queued items                 ❌ Se não aparecer, problema aqui
```

2. **Usar hook correto**:
```tsx
// ✅ Use este
import { useSimpleUploadQueue } from '@/hooks/useSimpleUploadQueue'

// ❌ Evite este
import { useUploadQueue } from '@/hooks/useUploadQueue'
```

### 4. "Upload failed: not allowed"

**Sintomas**: Erro de permissão no Supabase

**Causas**:
- Políticas RLS bloqueando
- Usuário sem permissão
- Bucket não público

**Soluções**:
1. **Verificar políticas RLS**:
```sql
-- Deve existir esta política
SELECT * FROM pg_policies 
WHERE policyname = 'Allow public uploads' 
AND tablename = 'objects';
```

2. **Recriar políticas**:
```sql
-- Upload
CREATE POLICY "Allow public uploads" ON storage.objects
FOR INSERT TO public
WITH CHECK (bucket_id = 'projects');

-- Download
CREATE POLICY "Allow public downloads" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'projects');
```

### 5. Arquivo Muito Grande

**Sintomas**: "File too large" ou upload falha

**Causas**:
- Arquivo maior que limite configurado
- Limite do Supabase excedido

**Soluções**:
1. **Verificar limites**:
```tsx
<SimpleMultiFileUpload
  maxFileSize={100 * 1024 * 1024} // 100MB
/>
```

2. **Verificar limite do bucket**:
```sql
SELECT file_size_limit FROM storage.buckets WHERE name = 'projects';
-- Deve retornar: 104857600 (100MB)
```

### 6. Tipo de Arquivo Não Suportado

**Sintomas**: "File type not supported"

**Causas**:
- Arquivo não está na lista de tipos permitidos
- Configuração incorreta

**Soluções**:
1. **Verificar tipos aceitos**:
```tsx
<SimpleMultiFileUpload
  acceptedTypes="all" // 'video' | 'image' | 'all'
/>
```

2. **Tipos suportados**:
- **Vídeos**: `.mp4`, `.mov`, `.avi`, `.mkv`
- **Imagens**: `.jpg`, `.jpeg`, `.png`, `.webp`

### 7. Progresso Não Atualiza

**Sintomas**: Barra de progresso não se move

**Causas**:
- Callback `onProgress` não está funcionando
- Estado não está sendo atualizado

**Soluções**:
1. **Verificar logs**:
```
📊 Progress: X%  ✅ Deve aparecer durante upload
```

2. **Verificar se está usando o componente correto**:
```tsx
// ✅ Tem progresso
<SimpleMultiFileUpload />

// ❌ Pode não ter progresso
<DirectUploadTest />
```

## 🔍 Debug Avançado

### Logs Detalhados

Para debug completo, procure por estes logs no console:

```
🎯 addToQueue called with files: [...]
📋 Updated queue: [...]
🚀 Auto-triggering processQueue
📋 Found X queued items in queue of Y
🔄 Starting uploads for items: [...]
🎯 Processing upload for: filename.ext
📤 Uploading file to: uploads/timestamp-id.ext
✅ Upload successful: {...}
✅ Upload completed for: filename.ext
✅ Batch processing completed
```

### Testar Componentes Isoladamente

1. **Direct Upload Test**: Testa upload direto
2. **Simple Storage Test**: Testa hook simples
3. **Storage Test**: Testa configuração Supabase

### Verificar Estado da Aplicação

```tsx
// Adicione este debug temporário
const { queue, isProcessing } = useSimpleUploadQueue({...})

console.log('Queue state:', queue)
console.log('Is processing:', isProcessing)
```

## 🆘 Quando Tudo Falha

1. **Recarregar página**: Às vezes resolve problemas de estado
2. **Limpar cache**: Ctrl+Shift+R
3. **Testar em aba anônima**: Elimina problemas de extensões
4. **Verificar rede**: Problemas de conectividade
5. **Testar Direct Upload**: Se funcionar, problema é no sistema de fila

## 📞 Checklist de Verificação

Antes de reportar problema, verifique:

- [ ] Console do navegador sem erros
- [ ] Direct Upload Test funciona
- [ ] Variáveis de ambiente configuradas (`.env`)
- [ ] Bucket "projects" existe no Supabase
- [ ] Políticas RLS configuradas
- [ ] Arquivo dentro do limite de tamanho
- [ ] Tipo de arquivo suportado
- [ ] Conexão com internet estável

---

**Se o problema persistir**: Consulte a [documentação completa](./upload-system.md) ou teste os componentes isoladamente na página `/upload-test`.