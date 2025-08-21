import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Upload, X, Video, Image, FileImage, ChevronDown, Sparkles, Link, Plus, Wand2 } from 'lucide-react'
import { ProjectService } from '@/services/projectService'
import { useToast } from '@/hooks/use-toast'
import { DescriptionGenerator } from './DescriptionGenerator'
import { AutoThumbnailGenerator } from './AutoThumbnailGenerator'

interface FileWithPreview extends File {
  preview?: string
  type: 'video' | 'frame' | 'thumbnail'
}

interface AssetUrl {
  type: 'video' | 'frame' | 'thumbnail'
  url: string
  title?: string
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
  const [assetUrls, setAssetUrls] = useState<AssetUrl[]>([])
  const [uploading, setUploading] = useState(false)
  const [showAIGenerator, setShowAIGenerator] = useState(false)
  const [showThumbnailGenerator, setShowThumbnailGenerator] = useState(false)
  const [urlInputs, setUrlInputs] = useState({
    video: { url: '', title: '' },
    frame: { url: '', title: '' },
    thumbnail: { url: '', title: '' }
  })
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

  // Adicionar URL de asset
  const addAssetUrl = (type: 'video' | 'frame' | 'thumbnail') => {
    console.log('🔍 addAssetUrl chamada com tipo:', type)
    console.log('📊 Estado atual urlInputs:', urlInputs)
    console.log('📊 Estado atual assetUrls:', assetUrls)
    
    const input = urlInputs[type]
    console.log('📝 Input para tipo', type, ':', input)
    
    if (!input.url.trim()) {
      console.log('❌ URL vazia para tipo:', type)
      toast({
        title: 'Erro',
        description: 'URL é obrigatória',
        variant: 'destructive'
      })
      return
    }

    console.log('🔗 Validando URL:', input.url.trim())
    
    // Validar se é uma URL válida
    try {
      const urlObj = new URL(input.url)
      console.log('✅ URL válida:', urlObj.href)
    } catch (error) {
      console.log('❌ URL inválida:', input.url, 'Erro:', error)
      toast({
        title: 'Erro',
        description: 'URL inválida',
        variant: 'destructive'
      })
      return
    }

    const newAsset: AssetUrl = {
      type,
      url: input.url.trim(),
      title: input.title?.trim()
    }

    console.log('📦 Novo asset criado:', newAsset)

    setAssetUrls(prev => {
      const updated = [...prev, newAsset]
      console.log('📊 AssetUrls atualizado:', updated)
      return updated
    })
    
    // Limpar input
    setUrlInputs(prev => {
      const updated = {
        ...prev,
        [type]: { url: '', title: '' }
      }
      console.log('🧹 UrlInputs limpo:', updated)
      return updated
    })
    
    console.log('✅ addAssetUrl concluída com sucesso')
  }

  // Callback para quando um thumbnail é gerado automaticamente
  const handleThumbnailGenerated = (thumbnailUrl: string, source: string) => {
    const newAsset: AssetUrl = {
      type: 'thumbnail',
      url: thumbnailUrl,
      title: `Thumbnail automático (${source})`
    }

    setAssetUrls(prev => [...prev, newAsset])
    
    toast({
      title: 'Thumbnail adicionado!',
      description: `Thumbnail gerado via ${source.toUpperCase()} adicionado aos assets`,
    })
  }

  // Remover URL de asset
  const removeAssetUrl = (index: number) => {
    setAssetUrls(prev => {
      const newUrls = [...prev]
      newUrls.splice(index, 1)
      return newUrls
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

      // Adicionar URLs dos assets
      for (const assetUrl of assetUrls) {
        switch (assetUrl.type) {
          case 'video':
            await ProjectService.addVideoUrl(project.id, assetUrl.url, assetUrl.title)
            break
          case 'frame':
            await ProjectService.addFrameUrl(project.id, assetUrl.url, assetUrl.title)
            break
          case 'thumbnail':
            await ProjectService.addThumbnailUrl(project.id, assetUrl.url, assetUrl.title)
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
      setAssetUrls([])
      setShowThumbnailGenerator(false)
      setUrlInputs({
        video: { url: '', title: '' },
        frame: { url: '', title: '' },
        thumbnail: { url: '', title: '' }
      })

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
              
              <div className="flex items-center space-x-3 pt-6">
                <Switch
                  id="featured"
                  checked={formData.featured}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, featured: checked }))}
                />
                <Label htmlFor="featured" className="text-sm font-medium">
                  Projeto em destaque
                </Label>
              </div>
            </div>

            {/* Upload de arquivos */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Assets do Projeto</h3>
              
              <div className="text-sm text-gray-600 mb-4">
                Você pode fazer upload de arquivos ou adicionar links externos (Vimeo, YouTube, etc.)
              </div>
              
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

              {/* Seção de URLs */}
              <div className="mt-6">
                <h4 className="text-md font-semibold mb-4">Adicionar Links Externos</h4>
                <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                  🚀 DEBUG: Seção de Links Externos carregada com sucesso!
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* URLs de vídeos */}
                  <div className="space-y-3">
                    <Label>Vídeo URLs (Vimeo, YouTube, etc.)</Label>
                    <div className="space-y-2">
                      <Input
                        placeholder="https://vimeo.com/video-id"
                        value={urlInputs.video.url}
                        onChange={(e) => {
                          console.log('🎬 Input vídeo URL mudou para:', e.target.value)
                          console.log('🎬 URL trimmed:', e.target.value.trim())
                          console.log('🎬 Condição para mostrar botão:', !!e.target.value.trim())
                          setUrlInputs(prev => ({
                            ...prev,
                            video: { ...prev.video, url: e.target.value }
                          }))
                        }}
                      />
                      <Input
                        placeholder="Título do vídeo (opcional)"
                        value={urlInputs.video.title}
                        onChange={(e) => setUrlInputs(prev => ({
                          ...prev,
                          video: { ...prev.video, title: e.target.value }
                        }))}
                      />
                      <div className="flex space-x-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            console.log('🎬 Botão "Adicionar Vídeo" clicado!')
                            addAssetUrl('video')
                          }}
                          className="flex-1"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Adicionar Vídeo
                        </Button>
                        {urlInputs.video.url.trim() && (
                          <Button 
                            type="button" 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              console.log('🎯 Botão Gerar Thumb clicado!')
                              console.log('🎯 showThumbnailGenerator atual:', showThumbnailGenerator)
                              setShowThumbnailGenerator(!showThumbnailGenerator)
                            }}
                            className="bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
                          >
                            <Wand2 className="h-4 w-4 mr-2" />
                            Gerar Thumb
                          </Button>
                        )}
                        {/* Debug: sempre mostrar estado */}
                        <div className="text-xs text-gray-500 mt-1">
                          Debug: URL="{urlInputs.video.url}" | Trimmed="{urlInputs.video.url.trim()}" | Show={String(!!urlInputs.video.url.trim())}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* URLs de frames */}
                  <div className="space-y-3">
                    <Label>Frame URLs</Label>
                    <div className="space-y-2">
                      <Input
                        placeholder="https://exemplo.com/frame.jpg"
                        value={urlInputs.frame.url}
                        onChange={(e) => setUrlInputs(prev => ({
                          ...prev,
                          frame: { ...prev.frame, url: e.target.value }
                        }))}
                      />
                      <Input
                        placeholder="Título do frame (opcional)"
                        value={urlInputs.frame.title}
                        onChange={(e) => setUrlInputs(prev => ({
                          ...prev,
                          frame: { ...prev.frame, title: e.target.value }
                        }))}
                      />
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          console.log('🖼️ Botão "Adicionar Frame" clicado!')
                          addAssetUrl('frame')
                        }}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Frame
                      </Button>
                    </div>
                  </div>

                  {/* URLs de thumbnails */}
                  <div className="space-y-3">
                    <Label>Thumbnail URLs</Label>
                    <div className="space-y-2">
                      <Input
                        placeholder="https://exemplo.com/thumb.jpg"
                        value={urlInputs.thumbnail.url}
                        onChange={(e) => setUrlInputs(prev => ({
                          ...prev,
                          thumbnail: { ...prev.thumbnail, url: e.target.value }
                        }))}
                      />
                      <Input
                        placeholder="Título do thumbnail (opcional)"
                        value={urlInputs.thumbnail.title}
                        onChange={(e) => setUrlInputs(prev => ({
                          ...prev,
                          thumbnail: { ...prev.thumbnail, title: e.target.value }
                        }))}
                      />
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          console.log('🖼️ Botão "Adicionar Thumbnail" clicado!')
                          addAssetUrl('thumbnail')
                        }}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Thumbnail
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Gerador Automático de Thumbnail */}
              {showThumbnailGenerator && urlInputs.video.url.trim() && (
                <div className="mt-6">
                  <AutoThumbnailGenerator
                    videoUrl={urlInputs.video.url}
                    onThumbnailGenerated={handleThumbnailGenerated}
                  />
                </div>
              )}

              {/* Preview das URLs adicionadas */}
              {assetUrls.length > 0 && (
                <div className="space-y-2">
                  <Label>URLs Adicionadas</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {assetUrls.map((asset, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded border">
                        <div className="flex items-center space-x-2 flex-1 min-w-0">
                          <Link className="h-4 w-4 text-blue-600 flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs text-gray-500 uppercase">{asset.type}</div>
                            <div className="text-sm font-medium truncate" title={asset.title || asset.url}>
                              {asset.title || 'Link externo'}
                            </div>
                            <div className="text-xs text-gray-500 truncate" title={asset.url}>
                              {asset.url}
                            </div>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAssetUrl(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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