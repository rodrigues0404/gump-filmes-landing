import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileDropzone } from './FileDropzone'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription 
} from '@/components/ui/dialog'
import { 
  Image, 
  Upload, 
  Link, 
  Check, 
  X, 
  Loader2,
  Camera
} from 'lucide-react'
import { ProjectService } from '@/services/projectService'
import { useToast } from '@/hooks/use-toast'
import type { Project } from '@/types/database'

interface ThumbnailUploadProps {
  open: boolean
  onClose: () => void
  project: Project | null
  onUploadComplete?: () => void
}

export const ThumbnailUpload: React.FC<ThumbnailUploadProps> = ({
  open,
  onClose,
  project,
  onUploadComplete
}) => {
  const [uploadMethod, setUploadMethod] = useState<'file' | 'url'>('file')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const { toast } = useToast()

  if (!project) return null

  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) return

    setIsUploading(true)
    
    try {
      const file = files[0]
      console.log('📁 Upload de thumbnail:', file.name)
      
      await ProjectService.uploadThumbnail(
        project.slug,
        project.id,
        file
      )
      
      toast({
        title: 'Thumbnail enviado!',
        description: 'Thumbnail salvo com sucesso',
      })

      onUploadComplete?.()
      handleClose()

    } catch (error) {
      console.error('Erro no upload do thumbnail:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao fazer upload do thumbnail',
        variant: 'destructive'
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleUrlSubmit = async () => {
    if (!thumbnailUrl.trim()) {
      toast({
        title: 'Erro',
        description: 'URL do thumbnail é obrigatória',
        variant: 'destructive'
      })
      return
    }

    try {
      new URL(thumbnailUrl)
    } catch {
      toast({
        title: 'Erro',
        description: 'URL inválida',
        variant: 'destructive'
      })
      return
    }

    setIsUploading(true)

    try {
      console.log('🔗 Salvando thumbnail por URL...')
      
      await ProjectService.addThumbnailUrl(
        project.id,
        thumbnailUrl.trim(),
        `Thumbnail customizado - ${project.title}`
      )
      
      toast({
        title: 'Thumbnail salvo!',
        description: 'Thumbnail adicionado ao projeto',
      })

      onUploadComplete?.()
      handleClose()

    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao salvar thumbnail',
        variant: 'destructive'
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleClose = () => {
    setUploadMethod('file')
    setThumbnailUrl('')
    setPreviewUrl(null)
    setIsUploading(false)
    onClose()
  }

  const handleUrlPreview = () => {
    if (thumbnailUrl.trim()) {
      try {
        new URL(thumbnailUrl)
        setPreviewUrl(thumbnailUrl)
      } catch {
        setPreviewUrl(null)
      }
    } else {
      setPreviewUrl(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-orange-600" />
            Upload de Thumbnail - {project.title}
          </DialogTitle>
          <DialogDescription>
            Adicione uma imagem de thumbnail para este projeto
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* Seleção do método */}
          <div className="flex gap-4">
            <Button
              variant={uploadMethod === 'file' ? 'default' : 'outline'}
              onClick={() => setUploadMethod('file')}
              className="flex-1"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload de Arquivo
            </Button>
            <Button
              variant={uploadMethod === 'url' ? 'default' : 'outline'}
              onClick={() => setUploadMethod('url')}
              className="flex-1"
            >
              <Link className="h-4 w-4 mr-2" />
              URL da Imagem
            </Button>
          </div>

          {/* Upload por arquivo */}
          {uploadMethod === 'file' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upload de Arquivo</CardTitle>
              </CardHeader>
              <CardContent>
                <FileDropzone
                  acceptedTypes="image"
                  maxFiles={1}
                  maxFileSize={10 * 1024 * 1024} // 10MB
                  onUploadComplete={handleFileUpload}
                  disabled={isUploading}
                  className="min-h-[200px]"
                >
                  <div className="text-center">
                    <Image className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-lg font-medium">
                      Arraste uma imagem aqui ou clique para selecionar
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      PNG, JPG, WEBP até 10MB
                    </p>
                  </div>
                </FileDropzone>
              </CardContent>
            </Card>
          )}

          {/* Upload por URL */}
          {uploadMethod === 'url' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">URL da Imagem</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="thumbnail-url">URL da Imagem</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="thumbnail-url"
                      value={thumbnailUrl}
                      onChange={(e) => setThumbnailUrl(e.target.value)}
                      onBlur={handleUrlPreview}
                      placeholder="https://exemplo.com/imagem.jpg"
                      className="flex-1"
                    />
                    <Button
                      onClick={handleUrlSubmit}
                      disabled={!thumbnailUrl.trim() || isUploading}
                      className="bg-orange-600 hover:bg-orange-700"
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          Salvar
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Preview da URL */}
                {previewUrl && (
                  <div className="border rounded-lg p-4">
                    <Label className="text-sm font-medium mb-2 block">Preview:</Label>
                    <div className="aspect-video bg-gray-100 rounded overflow-hidden max-w-md">
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={() => setPreviewUrl(null)}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Informações */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <Image className="h-4 w-4 text-blue-600" />
                </div>
                <div className="text-sm">
                  <p className="font-medium text-blue-900">Dicas para thumbnail:</p>
                  <ul className="text-blue-700 mt-1 space-y-1">
                    <li>• Use imagens em alta resolução (mínimo 1280x720)</li>
                    <li>• Prefira proporção 16:9 para melhor visualização</li>
                    <li>• Escolha imagens que representem bem o conteúdo</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  )
}