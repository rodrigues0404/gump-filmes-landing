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
  Images, 
  Upload, 
  Link, 
  Plus, 
  X, 
  Loader2,
  Check,
  Film
} from 'lucide-react'
import { ProjectService } from '@/services/projectService'
import { useToast } from '@/hooks/use-toast'
import type { Project } from '@/types/database'

interface FramesUploadProps {
  open: boolean
  onClose: () => void
  project: Project | null
  onUploadComplete?: () => void
}

export const FramesUpload: React.FC<FramesUploadProps> = ({
  open,
  onClose,
  project,
  onUploadComplete
}) => {
  const [uploadMethod, setUploadMethod] = useState<'file' | 'url'>('file')
  const [frameUrls, setFrameUrls] = useState([''])
  const [isUploading, setIsUploading] = useState(false)
  const { toast } = useToast()

  if (!project) return null

  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) return

    setIsUploading(true)
    
    try {
      console.log(`📁 Upload de ${files.length} frame(s)`)
      
      for (const file of files) {
        await ProjectService.uploadFrame(
          project.slug,
          project.id,
          file
        )
      }
      
      toast({
        title: 'Frames enviados!',
        description: `${files.length} frame(s) enviado(s) com sucesso`,
      })

      onUploadComplete?.()
      handleClose()

    } catch (error) {
      console.error('Erro no upload dos frames:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao fazer upload dos frames',
        variant: 'destructive'
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleUrlSubmit = async () => {
    const validUrls = frameUrls.filter(url => url.trim())
    
    if (validUrls.length === 0) {
      toast({
        title: 'Erro',
        description: 'Adicione pelo menos uma URL válida',
        variant: 'destructive'
      })
      return
    }

    // Validar todas as URLs
    for (const url of validUrls) {
      try {
        new URL(url.trim())
      } catch {
        toast({
          title: 'Erro',
          description: `URL inválida: ${url}`,
          variant: 'destructive'
        })
        return
      }
    }

    setIsUploading(true)

    try {
      console.log(`🔗 Salvando ${validUrls.length} frame(s) por URL...`)
      
      for (let i = 0; i < validUrls.length; i++) {
        await ProjectService.addFrameUrl(
          project.id,
          validUrls[i].trim(),
          `Frame ${i + 1} - ${project.title}`
        )
      }
      
      toast({
        title: 'Frames salvos!',
        description: `${validUrls.length} frame(s) adicionado(s) ao projeto`,
      })

      onUploadComplete?.()
      handleClose()

    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao salvar frames',
        variant: 'destructive'
      })
    } finally {
      setIsUploading(false)
    }
  }

  const addUrlField = () => {
    setFrameUrls([...frameUrls, ''])
  }

  const removeUrlField = (index: number) => {
    if (frameUrls.length > 1) {
      setFrameUrls(frameUrls.filter((_, i) => i !== index))
    }
  }

  const updateUrl = (index: number, value: string) => {
    const newUrls = [...frameUrls]
    newUrls[index] = value
    setFrameUrls(newUrls)
  }

  const handleClose = () => {
    setUploadMethod('file')
    setFrameUrls([''])
    setIsUploading(false)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Film className="h-5 w-5 text-orange-600" />
            Upload de Frames - {project.title}
          </DialogTitle>
          <DialogDescription>
            Adicione imagens de frames/screenshots do projeto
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
              Upload de Arquivos
            </Button>
            <Button
              variant={uploadMethod === 'url' ? 'default' : 'outline'}
              onClick={() => setUploadMethod('url')}
              className="flex-1"
            >
              <Link className="h-4 w-4 mr-2" />
              URLs das Imagens
            </Button>
          </div>

          {/* Upload por arquivo */}
          {uploadMethod === 'file' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upload de Arquivos</CardTitle>
              </CardHeader>
              <CardContent>
                <FileDropzone
                  acceptedTypes="image"
                  maxFiles={15}
                  maxFileSize={10 * 1024 * 1024} // 10MB por arquivo
                  onUploadComplete={handleFileUpload}
                  disabled={isUploading}
                  className="min-h-[200px]"
                >
                  <div className="text-center">
                    <Images className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-lg font-medium">
                      Arraste múltiplas imagens aqui ou clique para selecionar
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      PNG, JPG, WEBP até 10MB cada
                    </p>
                    <Badge variant="outline" className="mt-3">
                      Múltiplos arquivos permitidos
                    </Badge>
                  </div>
                </FileDropzone>
              </CardContent>
            </Card>
          )}

          {/* Upload por URL */}
          {uploadMethod === 'url' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
                  URLs das Imagens
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={addUrlField}
                    className="h-8"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Adicionar URL
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {frameUrls.map((url, index) => (
                  <div key={index} className="flex gap-2">
                    <div className="flex-1">
                      <Label htmlFor={`frame-url-${index}`} className="text-sm">
                        Frame {index + 1}
                      </Label>
                      <Input
                        id={`frame-url-${index}`}
                        value={url}
                        onChange={(e) => updateUrl(index, e.target.value)}
                        placeholder="https://exemplo.com/frame.jpg"
                        className="mt-1"
                      />
                    </div>
                    {frameUrls.length > 1 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => removeUrlField(index)}
                        className="mt-6 h-10 w-10 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}

                <Button
                  onClick={handleUrlSubmit}
                  disabled={isUploading || frameUrls.every(url => !url.trim())}
                  className="w-full bg-orange-600 hover:bg-orange-700"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Salvando frames...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Salvar {frameUrls.filter(url => url.trim()).length} Frame(s)
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Informações */}
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                  <Images className="h-4 w-4 text-green-600" />
                </div>
                <div className="text-sm">
                  <p className="font-medium text-green-900">Dicas para frames:</p>
                  <ul className="text-green-700 mt-1 space-y-1">
                    <li>• Use capturas de tela representativas do projeto</li>
                    <li>• Inclua momentos importantes ou cenas principais</li>
                    <li>• Organize em ordem cronológica se possível</li>
                    <li>• Máximo recomendado: 10-15 frames por projeto</li>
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