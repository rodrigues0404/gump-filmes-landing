# Configuração do Supabase

## Visão Geral

Este projeto usa Supabase como backend para gerenciar projetos, assets de vídeo e painel administrativo. A estrutura foi projetada para organizar vídeos em buckets com subpastas por projeto.

## Estrutura do Banco de Dados

### Tabelas Principais

#### `projects`
```sql
CREATE TABLE projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  client TEXT,
  category TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  featured BOOLEAN DEFAULT FALSE,
  order_index INTEGER DEFAULT 0,
  metadata JSONB
);
```

#### `project_assets`
```sql
CREATE TABLE project_assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('video', 'frame', 'thumbnail')),
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  order_index INTEGER DEFAULT 0,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### `categories`
```sql
CREATE TABLE categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  color TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Estrutura do Storage (Bucket)

### Organização de Arquivos
```
projects/
├── projeto-exemplo/
│   ├── videos/
│   │   ├── main-video.mp4
│   │   ├── behind-scenes.mp4
│   │   └── teaser.mp4
│   ├── frames/
│   │   ├── frame-001.jpg
│   │   ├── frame-002.jpg
│   │   └── frame-003.jpg
│   └── thumbnails/
│       ├── thumb-main.jpg
│       └── thumb-preview.jpg
└── outro-projeto/
    ├── videos/
    ├── frames/
    └── thumbnails/
```

### Configuração do Bucket

1. **Nome do Bucket**: `projects`
2. **Política de Acesso**: Público para leitura
3. **Estrutura**: `{project-slug}/{type}/{filename}`

## Setup Inicial

### 1. Criar Projeto no Supabase

1. Acesse [supabase.com](https://supabase.com)
2. Crie um novo projeto
3. Anote a URL e a chave anônima

### 2. Configurar Variáveis de Ambiente

Crie um arquivo `.env.local`:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anonima_aqui
```

### 3. Executar Migrações

Execute os SQLs no editor do Supabase:

```sql
-- Criar tabelas
-- (copie os SQLs das tabelas acima)

-- Criar índices
CREATE INDEX idx_projects_slug ON projects(slug);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_featured ON projects(featured);
CREATE INDEX idx_project_assets_project_id ON project_assets(project_id);
CREATE INDEX idx_project_assets_type ON project_assets(type);

-- Criar triggers para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_projects_updated_at 
    BEFORE UPDATE ON projects 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 4. Configurar Storage

1. Vá para Storage no painel do Supabase
2. Crie um bucket chamado `projects`
3. Configure as políticas de acesso:

```sql
-- Política para leitura pública
CREATE POLICY "Public read access" ON storage.objects
FOR SELECT USING (bucket_id = 'projects');

-- Política para upload (apenas autenticados)
CREATE POLICY "Authenticated upload" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'projects' AND auth.role() = 'authenticated');

-- Política para update (apenas autenticados)
CREATE POLICY "Authenticated update" ON storage.objects
FOR UPDATE USING (bucket_id = 'projects' AND auth.role() = 'authenticated');

-- Política para delete (apenas autenticados)
CREATE POLICY "Authenticated delete" ON storage.objects
FOR DELETE USING (bucket_id = 'projects' AND auth.role() = 'authenticated');
```

## Como Usar

### 1. Buscar Projetos

```typescript
import { useProjects } from '@/hooks/useProjects'

const { projects, loading, error } = useProjects({
  featured: true,
  status: 'published',
  limit: 6
})
```

### 2. Buscar Projeto Específico

```typescript
import { useProject } from '@/hooks/useProjects'

const { project, assets, loading } = useProject('projeto-exemplo')

// assets.videos - array de vídeos com URLs
// assets.frames - array de frames com URLs  
// assets.thumbnails - array de thumbnails com URLs
```

### 3. Upload de Assets

```typescript
import { ProjectService } from '@/services/projectService'

// Upload de vídeo
await ProjectService.uploadVideo(
  'projeto-exemplo', // slug do projeto
  'project-id-uuid', // ID do projeto
  videoFile, // File object
  { duration: 120, fps: 30 } // metadata opcional
)

// Upload de frame
await ProjectService.uploadFrame(
  'projeto-exemplo',
  'project-id-uuid', 
  frameFile,
  { width: 1920, height: 1080 }
)
```

### 4. Gerenciar Projetos

```typescript
// Criar projeto
const project = await ProjectService.createProject({
  title: 'Novo Projeto',
  slug: 'novo-projeto',
  category: 'comercial',
  status: 'draft'
})

// Atualizar projeto
await ProjectService.updateProject(project.id, {
  status: 'published',
  featured: true
})

// Deletar projeto (remove todos os assets)
await ProjectService.deleteProject(project.id)
```

## Painel Administrativo

### Funcionalidades Planejadas

1. **Gestão de Projetos**
   - CRUD completo de projetos
   - Upload de múltiplos assets
   - Reordenação por drag & drop
   - Preview de vídeos e imagens

2. **Gestão de Categorias**
   - Criar/editar categorias
   - Definir cores e ícones
   - Organizar por ordem

3. **Dashboard**
   - Estatísticas de projetos
   - Últimos uploads
   - Status dos projetos

### Próximos Passos

1. Configurar autenticação para admin
2. Criar componentes de upload
3. Implementar interface de gestão
4. Adicionar validações de arquivo
5. Implementar compressão automática

## Comandos Úteis

### Gerar Tipos TypeScript

```bash
# Instalar Supabase CLI
npm install -g supabase

# Gerar tipos
supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
```

### Backup do Banco

```bash
# Fazer backup
supabase db dump --project-id YOUR_PROJECT_ID > backup.sql

# Restaurar backup
supabase db reset --project-id YOUR_PROJECT_ID
```

## Troubleshooting

### Erro de CORS
- Verificar se o domínio está configurado nas configurações do projeto

### Erro de Upload
- Verificar políticas de storage
- Confirmar tamanho máximo do arquivo
- Verificar autenticação

### Erro de Conexão
- Verificar variáveis de ambiente
- Confirmar URL e chaves do projeto
- Testar conectividade

---

**Nota**: Sempre teste em ambiente de desenvolvimento antes de fazer deploy em produção.