import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Upload, X, Video, Image, FileImage, ChevronDown, Sparkles } from 'lucide-react'
import { ProjectService } from '@/services/projectService'
import { useToast } from '@/hooks/use-toast'
import { DescriptionGenerator } from './DescriptionGenerator'

interface FileWithPreview extends File {
  preview?: string
  type: 'video' | 'frame' | 'thumbnail'
}

export const ProjectUpload = () => {
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    description: '',
    client: '',
    category: '',
    status: 'draft' as const,
    featured: false,
  })
  
  const [files, setFiles] = useState<FileWithPreview[]>([])
  const [uploading, setUploading] = useState(false)
  const [showAIGenerator, setShowAIGenerator] = useState(false)
  const { toast } = useToast()

  // Gerar slug automaticamente do título
  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  const handleTitleChange = (title: string) => {
    setFormData(prev => ({
      ...prev,
      title,
      slug: generateSlug(title)
    }))
  }

  // Upload de arquivos
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>, type: 'video' | 'frame' | 'thumbnail') => {
    const uploadedFiles = Array.from(event.target.files || [])
    
    const filesWithPreview = uploadedFiles.map(file => {
      const fileWithType = file as FileWithPreview
      fileWithType.type = type
      
      // Criar preview para imagens
      if (file.type.startsWith('image/')) {
        fileWithType.preview = URL.createObjectURL(file)
      }
      
      return fileWithType
    })

    setFiles(prev => [...prev, ...filesWithPreview])
  }, [])

  // Remover arquivo
  const removeFile = (index: number) => {
    setFiles(prev => {
      const newFiles = [...prev]
      if (newFiles[index].preview) {
        URL.revokeObjectURL(newFiles[index].preview!)
      }
      newFiles.splice(index, 1)
      return newFiles
    })
  }

  // Submeter projeto
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title || !formData.category) {
      toast({
        title: 'Erro',
        description: 'Título e categoria são obrigatórios',
        variant: 'destructive'
      })
      return
    }

    setUploading(true)

    try {
      // Criar projeto
      const project = await ProjectService.createProject(formData)
      
      // Upload dos arquivos
      for (const file of files) {
        switch (file.type) {
          case 'video':
            await ProjectService.uploadVideo(project.slug, project.id, file)
            break
          case 'frame':
            await ProjectService.uploadFrame(project.slug, project.id, file)
            break
          case 'thumbnail':
            await ProjectService.uploadThumbnail(project.slug, project.id, file)
            break
        }
      }

      toast({
        title: 'Sucesso!',
        description: 'Projeto criado com sucesso',
      })

      // Reset form
      setFormData({
        title: '',
        slug: '',
        description: '',
        client: '',
        category: '',
        status: 'draft',
        featured: false,
      })
      setFiles([])

    } catch (error) {
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Erro ao criar projeto',
        variant: 'destructive'
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Novo Projeto</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Informações básicas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Nome do projeto"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                  placeholder="url-do-projeto"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="client">Cliente</Label>
                <Input
                  id="client"
                  value={formData.client}
                  onChange={(e) => setFormData(prev => ({ ...prev, client: e.target.value }))}
                  placeholder="Nome do cliente"
                />
              </div>
              
              <div>
                <Label htmlFor="category">Categoria *</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="comercial">Comercial</SelectItem>
                    <SelectItem value="institucional">Institucional</SelectItem>
                    <SelectItem value="evento">Evento</SelectItem>
                    <SelectItem value="documentario">Documentário</SelectItem>
                    <SelectItem value="musical">Musical</SelectItem>
                    <SelectItem value="animacao">Animação</SelectItem>
                  </SelectContent>
                </Select>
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
                rows={4}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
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
              
              <div className="flex items-center space-x-2 pt-6">
                <input
                  type="checkbox"
                  id="featured"
                  checked={formData.featured}
                  onChange={(e) => setFormData(prev => ({ ...prev, featured: e.target.checked }))}
                  className="rounded"
                />
                <Label htmlFor="featured">Projeto em destaque</Label>
              </div>
            </div>

            {/* Upload de arquivos */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Assets do Projeto</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Upload de vídeos */}
                <div>
                  <Label>Vídeos</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <Video className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <Input
                      type="file"
                      accept="video/*"
                      multiple
                      onChange={(e) => handleFileUpload(e, 'video')}
                      className="hidden"
                      id="video-upload"
                    />
                    <Label htmlFor="video-upload" className="cursor-pointer">
                      <Button type="button" variant="outline" size="sm">
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Vídeos
                      </Button>
                    </Label>
                  </div>
                </div>

                {/* Upload de frames */}
                <div>
                  <Label>Frames</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <Image className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleFileUpload(e, 'frame')}
                      className="hidden"
                      id="frame-upload"
                    />
                    <Label htmlFor="frame-upload" className="cursor-pointer">
                      <Button type="button" variant="outline" size="sm">
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Frames
                      </Button>
                    </Label>
                  </div>
                </div>

                {/* Upload de thumbnails */}
                <div>
                  <Label>Thumbnails</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <FileImage className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleFileUpload(e, 'thumbnail')}
                      className="hidden"
                      id="thumbnail-upload"
                    />
                    <Label htmlFor="thumbnail-upload" className="cursor-pointer">
                      <Button type="button" variant="outline" size="sm">
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Thumbnails
                      </Button>
                    </Label>
                  </div>
                </div>
              </div>

              {/* Preview dos arquivos */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <Label>Arquivos Selecionados</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {files.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center space-x-2">
                          {file.type === 'video' && <Video className="h-4 w-4" />}
                          {file.type === 'frame' && <Image className="h-4 w-4" />}
                          {file.type === 'thumbnail' && <FileImage className="h-4 w-4" />}
                          <span className="text-sm truncate">{file.name}</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Botão de submit */}
            <div className="flex justify-end">
              <Button type="submit" disabled={uploading}>
                {uploading ? 'Criando projeto...' : 'Criar Projeto'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}