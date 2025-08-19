import React, { useState } from 'react'
import { 
  Upload, 
  Video, 
  Image, 
  FileImage, 
  X,
  Plus,
  Check
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SimpleFileUpload } from './SimpleFileUpload'
import { ProjectService } from '@/services/projectService'
import type { Project } from '@/types/database'

interface ProjectAssetUploadProps {
  open: boolean
  onClose: () => void
  project: Project | null
  onUploadComplete?: () => void
}

export const ProjectAssetUpload: React.FC<ProjectAssetUploadProps> = ({
  open,
  onClose,
  project,
  onUploadComplete
}) => {
  const [activeTab, setActiveTab] = useState('video')
  const [uploadedAssets, setUploadedAssets] = useState<{
    videos: any[]
    frames: any[]
    thumbnails: any[]
  }>({
    videos: [],
    frames: [],
    thumbnails: []
  })

  if (!project) return null

  const handleVideoUpload = async (files: File[]) => {
    try {
      // Usar ProjectService para upload transacional
      for (const file of files) {
        await ProjectService.uploadVideo(
          project.slug, 
          project.id, 
          file,
          {
            width: file.metadata?.width,
            height: file.metadata?.height,
            duration: file.metadata?.duration
          }
        )
      }
      
      setUploadedAssets(prev => ({
        ...prev,
        videos: [...prev.videos, ...files.map(file => ({ file }))]
      }))
      
      onUploadComplete?.()
    } catch (error) {
      console.error('Erro ao fazer upload de vídeos:', error)
      throw error // Propagar erro para feedback visual
    }
  }

  const handleFrameUpload = async (files: File[]) => {
    try {
      // Usar ProjectService para upload transacional
      for (const file of files) {
        await ProjectService.uploadFrame(
          project.slug,
          project.id,
          file,
          {
            width: file.metadata?.width,
            height: file.metadata?.height
          }
        )
      }
      
      setUploadedAssets(prev => ({
        ...prev,
        frames: [...prev.frames, ...files.map(file => ({ file }))]
      }))
      
      onUploadComplete?.()
    } catch (error) {
      console.error('Erro ao fazer upload de frames:', error)
      throw error // Propagar erro para feedback visual
    }
  }

  const handleThumbnailUpload = async (files: File[]) => {
    try {
      // Usar ProjectService para upload transacional
      for (const file of files) {
        await ProjectService.uploadThumbnail(
          project.slug,
          project.id,
          file,
          {
            width: file.metadata?.width,
            height: file.metadata?.height
          }
        )
      }
      
      setUploadedAssets(prev => ({
        ...prev,
        thumbnails: [...prev.thumbnails, ...files.map(file => ({ file }))]
      }))
      
      onUploadComplete?.()
    } catch (error) {
      console.error('Erro ao fazer upload de thumbnails:', error)
      throw error // Propagar erro para feedback visual
    }
  }

  const handleClose = () => {
    setUploadedAssets({ videos: [], frames: [], thumbnails: [] })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload de Assets - {project.title}
          </DialogTitle>
          <DialogDescription>
            Faça upload do vídeo principal, frames e thumbnail do projeto. Use as abas para organizar os diferentes tipos de arquivo.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="video" className="flex items-center gap-2">
                <Video className="h-4 w-4" />
                Vídeo Principal
                {uploadedAssets.videos.length > 0 && (
                  <Badge variant="default" className="ml-1">
                    <Check className="h-3 w-3" />
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="frames" className="flex items-center gap-2">
                <Image className="h-4 w-4" />
                Frames
                {uploadedAssets.frames.length > 0 && (
                  <Badge variant="default" className="ml-1">
                    {uploadedAssets.frames.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="thumbnail" className="flex items-center gap-2">
                <FileImage className="h-4 w-4" />
                Thumbnail
                {uploadedAssets.thumbnails.length > 0 && (
                  <Badge variant="default" className="ml-1">
                    <Check className="h-3 w-3" />
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto mt-4">
              <TabsContent value="video" className="mt-0 h-full">
                <div className="space-y-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <Video className="h-8 w-8 mx-auto text-blue-600 mb-2" />
                    <h3 className="font-medium text-blue-900">Vídeo Principal do Projeto</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Faça upload do vídeo principal que será exibido no portfólio
                    </p>
                  </div>
                  
                  <SimpleFileUpload
                    acceptedTypes="video"
                    maxFiles={1}
                    maxFileSize={200 * 1024 * 1024} // 200MB para vídeos
                    onUploadComplete={handleVideoUpload}
                    onUploadSuccess={() => {
                      console.log('Upload de vídeo concluído!')
                      // Mudar para a aba de frames após upload do vídeo
                      setTimeout(() => setActiveTab('frames'), 1000)
                    }}
                  />
                </div>
              </TabsContent>

              <TabsContent value="frames" className="mt-0 h-full">
                <div className="space-y-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <Image className="h-8 w-8 mx-auto text-green-600 mb-2" />
                    <h3 className="font-medium text-green-900">Frames do Projeto</h3>
                    <p className="text-sm text-green-700 mt-1">
                      Adicione capturas de tela ou frames importantes do vídeo
                    </p>
                  </div>
                  
                  <SimpleFileUpload
                    acceptedTypes="image"
                    maxFiles={10}
                    maxFileSize={15 * 1024 * 1024} // 15MB para imagens
                    onUploadComplete={handleFrameUpload}
                    onUploadSuccess={() => {
                      console.log('Upload de frames concluído!')
                      // Mudar para a aba de thumbnail após upload dos frames
                      setTimeout(() => setActiveTab('thumbnail'), 1000)
                    }}
                  />
                </div>
              </TabsContent>

              <TabsContent value="thumbnail" className="mt-0 h-full">
                <div className="space-y-4">
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <FileImage className="h-8 w-8 mx-auto text-purple-600 mb-2" />
                    <h3 className="font-medium text-purple-900">Thumbnail do Projeto</h3>
                    <p className="text-sm text-purple-700 mt-1">
                      Imagem de capa que aparecerá no portfólio
                    </p>
                  </div>
                  
                  <SimpleFileUpload
                    acceptedTypes="image"
                    maxFiles={1}
                    maxFileSize={10 * 1024 * 1024} // 10MB para thumbnail
                    onUploadComplete={handleThumbnailUpload}
                    onUploadSuccess={() => {
                      console.log('Upload de thumbnail concluído!')
                    }}
                  />
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-gray-600">
            {uploadedAssets.videos.length > 0 && (
              <Badge variant="outline" className="mr-2">
                ✅ Vídeo enviado
              </Badge>
            )}
            {uploadedAssets.frames.length > 0 && (
              <Badge variant="outline" className="mr-2">
                ✅ {uploadedAssets.frames.length} frame(s)
              </Badge>
            )}
            {uploadedAssets.thumbnails.length > 0 && (
              <Badge variant="outline" className="mr-2">
                ✅ Thumbnail enviado
              </Badge>
            )}
          </div>
          <Button onClick={handleClose}>
            Concluir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}