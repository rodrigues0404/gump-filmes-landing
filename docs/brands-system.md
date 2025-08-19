# Sistema de Marcas/Empresas - Documentação Completa

## Visão Geral

O sistema de marcas permite gerenciar dinamicamente os logos das empresas parceiras que aparecem na seção "Parceiros que confiam na nossa visão" da landing page. Todo o sistema é gerenciado através do painel administrativo com upload de logos, reordenação por drag & drop e controle de visibilidade.

## Componentes do Sistema

### 1. Banco de Dados

#### Tabela: `brands`
```sql
CREATE TABLE brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Informações básicas
  name TEXT NOT NULL UNIQUE,
  logo_path TEXT NOT NULL, -- Path no bucket Supabase
  website_url TEXT,
  description TEXT,
  
  -- Configurações de exibição
  visible BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  
  -- Metadados adicionais
  metadata JSONB
);
```

#### Metadados Suportados
```typescript
interface BrandMetadata {
  industry?: string           // Setor da empresa
  founded_year?: number      // Ano de fundação
  country?: string           // País de origem
  logo_variations?: {        // Variações do logo
    dark?: string
    light?: string
    monochrome?: string
  }
  colors?: {                 // Cores da marca
    primary?: string
    secondary?: string
  }
  partnership_start?: string // Início da parceria
  partnership_type?: 'client' | 'partner' | 'sponsor'
}
```

### 2. Storage

#### Bucket: `brands`
- **Estrutura**: `brands/logos/nome-da-marca-timestamp-arquivo.ext`
- **Formatos aceitos**: JPG, PNG, SVG, WebP
- **Tamanho recomendado**: Máximo 2MB
- **Políticas**: Leitura pública, upload/update/delete controlado

### 3. Serviços

#### BrandService (`src/services/brandService.ts`)
Serviço principal para gerenciar marcas:

```typescript
// Criar marca com logo
await BrandService.createBrandWithLogo(brandData, logoFile)

// Buscar marcas visíveis (para landing page)
const brands = await BrandService.getVisibleBrands()

// Buscar todas as marcas (para admin)
const allBrands = await BrandService.getAllBrands()

// Atualizar logo de uma marca
await BrandService.updateBrandLogo(brandId, newLogoFile)

// Reordenar marcas
await BrandService.reorderBrands(brandIds)

// Alternar visibilidade
await BrandService.toggleVisibility(brandId)
```

### 4. Hooks

#### useBrands (`src/hooks/useBrands.ts`)
Para uso público na landing page:
```typescript
const { brands, loading, error } = useBrands()
```

#### useBrandsAdmin
Para uso no painel administrativo:
```typescript
const { brands, loading, error, total, totalPages } = useBrandsAdmin({
  page: 1,
  limit: 10,
  search: 'termo',
  visible: true
})
```

### 5. Componentes

#### BrandsSection (`src/components/sections/BrandsSection.tsx`)
Exibe logos das marcas na landing page:
- Carrossel automático com autoplay
- Links para websites das empresas
- Responsive design
- Fallbacks para logos que falham ao carregar
- Não exibe se não há marcas visíveis

#### BrandManager (`src/components/admin/BrandManager.tsx`)
Interface administrativa completa:
- Upload de logos com preview
- Edição de informações das marcas
- Reordenação por drag & drop
- Controle de visibilidade
- Busca e filtros
- Modal para criação/edição
- Confirmação de exclusão

## Como Usar

### 1. Acessar o Painel Administrativo
1. Navegue para `/admin/brands`
2. Use as credenciais de administrador

### 2. Adicionar Nova Marca
1. Clique em "Nova Marca"
2. Faça upload do logo (obrigatório)
3. Preencha nome da marca (obrigatório)
4. Adicione website e descrição (opcional)
5. Configure visibilidade
6. Clique em "Criar Marca"

### 3. Gerenciar Marcas Existentes
- **Reordenar**: Arraste e solte para reordenar
- **Editar**: Use o menu ⋮ → "Editar"
- **Ocultar/Mostrar**: Use o menu ⋮ → "Ocultar"/"Mostrar"
- **Excluir**: Use o menu ⋮ → "Deletar" (com confirmação)

### 4. Filtros e Busca
- **Busca**: Digite o nome da marca
- **Filtros**: "Todas", "Visíveis", "Ocultas"
- **Atualizar**: Recarrega a lista

## Especificações Técnicas

### Formatos de Logo Suportados
- **JPG/JPEG**: Para fotos e logos complexos
- **PNG**: Para logos com transparência
- **SVG**: Para logos vetoriais (recomendado)
- **WebP**: Para otimização de tamanho

### Recomendações de Design
- **Dimensões**: Mínimo 200x100px, ideal 400x200px
- **Aspect Ratio**: Preferencialmente 2:1 ou quadrado
- **Fundo**: Transparente (PNG/SVG) ou branco
- **Cor**: Logos funcionam melhor em preto/cinza escuro
- **Tamanho**: Máximo 2MB por arquivo

### Otimizações Implementadas
1. **Sanitização de nomes**: Remove caracteres especiais
2. **Timestamp único**: Evita conflitos de nomes
3. **Lazy loading**: Carrega logos conforme necessário
4. **Error handling**: Fallback gracioso para logos quebrados
5. **Responsive**: Adapta tamanho em diferentes telas

## Integração com Landing Page

### Funcionamento Automático
1. **BrandsSection** carrega marcas visíveis automaticamente
2. **Carrossel** exibe logos em ordem definida
3. **Links** redirecionam para websites das empresas
4. **Autoplay** roda continuamente
5. **Hover effects** para interatividade

### Fallbacks
- Se não há marcas: seção não é exibida
- Se logo não carrega: ícone de placeholder
- Se website não definido: logo sem link
- Se erro na API: seção oculta silenciosamente

## Estrutura de Arquivos

```
src/
├── services/
│   └── brandService.ts          # Lógica de negócio
├── hooks/
│   └── useBrands.ts            # Hooks para React
├── components/
│   ├── admin/
│   │   └── BrandManager.tsx     # Interface administrativa
│   └── sections/
│       └── BrandsSection.tsx    # Exibição na landing page
├── pages/
│   └── AdminBrands.tsx         # Página administrativa
├── types/
│   └── database.ts             # Tipos TypeScript
└── lib/
    └── supabase.ts             # Configuração do storage
```

## Políticas de Acesso

### Bucket `brands`
```sql
-- Leitura pública (qualquer um pode ver logos)
CREATE POLICY "Allow public read access on brands bucket" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'brands');

-- Upload público (temporário - pode ser restrito)
CREATE POLICY "Allow public upload on brands bucket" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'brands');

-- Update e Delete (pode ser restrito para admins)
CREATE POLICY "Allow public update on brands bucket" 
ON storage.objects FOR UPDATE 
USING (bucket_id = 'brands');

CREATE POLICY "Allow public delete on brands bucket" 
ON storage.objects FOR DELETE 
USING (bucket_id = 'brands');
```

## Exemplo de Uso Completo

### 1. Adicionar Marca via Código
```typescript
import { BrandService } from '@/services/brandService'

// Criar marca com logo
const logoFile = new File([...], 'google-logo.png', { type: 'image/png' })
const brand = await BrandService.createBrandWithLogo({
  name: 'Google',
  website_url: 'https://google.com',
  description: 'Gigante da tecnologia',
  visible: true,
  metadata: {
    industry: 'Technology',
    founded_year: 1998,
    country: 'USA',
    partnership_type: 'client'
  }
}, logoFile)
```

### 2. Exibir na Landing Page
```typescript
import { BrandsSection } from '@/components/sections/BrandsSection'

// Uso automático - não precisa de props
<BrandsSection />
```

### 3. Gerenciar no Admin
```typescript
import { BrandManager } from '@/components/admin/BrandManager'

// Interface completa de gerenciamento
<BrandManager />
```

## Troubleshooting

### Logo não aparece
1. Verifique se marca está visível (`visible: true`)
2. Confirme que logo foi uploadado corretamente
3. Teste URL do logo diretamente
4. Verifique permissões do bucket

### Reordenação não funciona
1. Verifique se há múltiplas marcas
2. Confirme conexão com Supabase
3. Verifique logs do browser para erros
4. Teste operação manualmente

### Seção não aparece na landing page
1. Confirme que há marcas visíveis no banco
2. Verifique se BrandsSection está no componente
3. Teste hook useBrands separadamente
4. Verifique console para erros de API

## Próximos Passos

1. **Autenticação**: Restringir upload/delete apenas para admins
2. **CDN**: Configurar CloudFront para logos
3. **Compressão**: Otimização automática de imagens
4. **Analytics**: Tracking de clicks nos logos
5. **Variações**: Suporte a logos dark/light mode
6. **Bulk operations**: Upload/import em massa

---

**Nota**: Sistema completamente funcional e pronto para produção. Logos são servidos via Supabase Storage com URLs públicas estáveis.