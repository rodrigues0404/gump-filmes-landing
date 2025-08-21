import React, { useState, useEffect } from 'react'
import { X, Save, Loader2, Sparkles, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { DescriptionGenerator } from './DescriptionGenerator'
import { useToast } from '@/hooks/use-toast'
import type { Project, Category, ProjectInsert, ProjectUpdate } from '@/types/database'

interface ProjectFormModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (data: ProjectInsert | ProjectUpdate) => Promise<void>
  project?: Project | null
  categories: Category[]
}

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  open,
  onClose,
  onSubmit,
  project,
  categories
}) => {
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    description: '',
    client: '',
    category: '',
    status: 'draft' as const,
    featured: false,
    metadata: {
      tags: [] as string[],
      tools_used: [] as string[],
      year: new Date().getFullYear()
    }
  })
  const [tagsInput, setTagsInput] = useState('')
  const [toolsInput, setToolsInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showAIGenerator, setShowAIGenerator] = useState(false)

  const { toast } = useToast()
  const isEditing = !!project

  useEffect(() => {
    if (project) {
      setFormData({
        title: project.title,
        slug: project.slug,
        description: project.description || '',
        client: project.client || '',
        category: project.category,
        status: project.status,
        featured: project.featured,
        metadata: {
          tags: project.metadata?.tags || [],
          tools_used: project.metadata?.tools_used || [],
          year: project.metadata?.year || new Date().getFullYear()
        }
      })
      setTagsInput(project.metadata?.tags?.join(', ') || '')
      setToolsInput(project.metadata?.tools_used?.join(', ') || '')
    } else {
      setFormData({
        title: '',
        slug: '',
        description: '',
        client: '',
        category: '',
        status: 'draft',
        featured: false,
        metadata: {
          tags: [],
          tools_used: [],
          year: new Date().getFullYear()
        }
      })
      setTagsInput('')
      setToolsInput('')
    }
    setErrors({})
  }, [project, open])

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove accents
      .replace(/[^a-z0-9\s-]/g, '') // Remove special chars
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .trim()
  }

  const handleTitleChange = (title: string) => {
    setFormData(prev => ({
      ...prev,
      title,
      slug: !isEditing ? generateSlug(title) : prev.slug
    }))
  }

  const handleTagsChange = (tagsString: string) => {
    setTagsInput(tagsString)
    
    const tags = tagsString
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
    
    setFormData(prev => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        tags
      }
    }))
  }

  const handleToolsChange = (toolsString: string) => {
    setToolsInput(toolsString)
    
    const tools = toolsString
      .split(',')
      .map(tool => tool.trim())
      .filter(tool => tool.length > 0)
    
    setFormData(prev => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        tools_used: tools
      }
    }))
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Título é obrigatório'
    }

    if (!formData.slug.trim()) {
      newErrors.slug = 'Slug é obrigatório'
    } else if (!/^[a-z0-9-]+$/.test(formData.slug)) {
      newErrors.slug = 'Slug deve conter apenas letras minúsculas, números e hífens'
    }

    if (!formData.category) {
      newErrors.category = 'Categoria é obrigatória'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    try {
      setLoading(true)
      
      const submitData = {
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim() || null,
        client: formData.client.trim() || null,
        category: formData.category,
        status: formData.status,
        featured: formData.featured,
        metadata: {
          ...formData.metadata,
          tags: formData.metadata.tags.length > 0 ? formData.metadata.tags : undefined,
          tools_used: formData.metadata.tools_used.length > 0 ? formData.metadata.tools_used : undefined
        }
      }

      await onSubmit(submitData)
    } catch (error) {
      console.error('Erro ao salvar projeto:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      onClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Editar Projeto' : 'Novo Projeto'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Edite as informações básicas do projeto. Para adicionar vídeos e imagens, use o gerenciador de assets.'
              : 'Crie um novo projeto preenchendo as informações básicas. Após criar, você poderá adicionar vídeos e imagens.'
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Título *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Nome do projeto"
                className={errors.title ? 'border-red-500' : ''}
              />
              {errors.title && (
                <p className="text-sm text-red-600">{errors.title}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">Slug *</Label>
              <Input
                id="slug"
                value={formData.slug}
                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                placeholder="projeto-exemplo"
                className={errors.slug ? 'border-red-500' : ''}
              />
              {errors.slug && (
                <p className="text-sm text-red-600">{errors.slug}</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="description">Descrição</Label>
              <Collapsible open={showAIGenerator} onOpenChange={setShowAIGenerator}>
                <CollapsibleTrigger asChild>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    className="text-[#FF8000] border-[#FF8000] hover:bg-[#FF8000] hover:text-white"
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    Gerar com IA
                    <ChevronDown className={`h-4 w-4 ml-2 transition-transform ${showAIGenerator ? 'rotate-180' : ''}`} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-4">
                  <DescriptionGenerator
                    currentDescription={formData.description}
                    projectTitle={formData.title}
                    clientCompany={formData.client}
                    category={formData.category}
                    onDescriptionSelect={(description) => {
                      setFormData(prev => ({ ...prev, description }))
                      setShowAIGenerator(false)
                      toast({
                        title: 'Descrição aplicada!',
                        description: 'A descrição foi atualizada com sucesso.',
                      })
                    }}
                  />
                </CollapsibleContent>
              </Collapsible>
            </div>
            
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Descrição do projeto... (Digite uma descrição base e use o botão 'Gerar com IA' para otimizar)"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="client">Cliente</Label>
              <Input
                id="client"
                value={formData.client}
                onChange={(e) => setFormData(prev => ({ ...prev, client: e.target.value }))}
                placeholder="Nome do cliente"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="year">Ano</Label>
              <Input
                id="year"
                type="number"
                value={formData.metadata.year}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  metadata: {
                    ...prev.metadata,
                    year: parseInt(e.target.value) || new Date().getFullYear()
                  }
                }))}
                min="2000"
                max="2030"
              />
            </div>
          </div>

          {/* Category and Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Categoria *</Label>
              <Select 
                value={formData.category} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger className={errors.category ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.slug}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-sm text-red-600">{errors.category}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value: 'draft' | 'published' | 'archived') => 
                  setFormData(prev => ({ ...prev, status: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Rascunho</SelectItem>
                  <SelectItem value="published">Publicado</SelectItem>
                  <SelectItem value="archived">Arquivado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tags and Tools */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tags">Tags</Label>
              <Input
                id="tags"
                value={tagsInput}
                onChange={(e) => handleTagsChange(e.target.value)}
                placeholder="tag1, tag2, tag3"
              />
              <p className="text-xs text-gray-500">Separe as tags com vírgulas</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tools">Ferramentas Utilizadas</Label>
              <Input
                id="tools"
                value={toolsInput}
                onChange={(e) => handleToolsChange(e.target.value)}
                placeholder="After Effects, Premiere, Cinema 4D"
              />
              <p className="text-xs text-gray-500">Separe as ferramentas com vírgulas</p>
            </div>
          </div>

          {/* Featured Toggle */}
          <div className="flex items-center space-x-2">
            <Switch
              id="featured"
              checked={formData.featured}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, featured: checked }))}
            />
            <Label htmlFor="featured">Projeto em destaque</Label>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {isEditing ? 'Atualizar' : 'Criar'} Projeto
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}