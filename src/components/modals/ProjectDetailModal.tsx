import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Project } from '@/types'
import { Badge } from '@/components/ui/badge'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { ScrollArea } from '@/components/ui/scroll-area'
import { VideoFramesSection } from '@/components/sections/VideoFramesSection'
import { GumpVideoPlayer } from '@/components/video/GumpVideoPlayer'
import { ExternalVideoPlayer } from '@/components/video/ExternalVideoPlayer'
import { useFacebookPixel } from '@/hooks/useFacebookPixel'
import { isExternalVideoUrl } from '@/lib/utils'
import '../video/gump-player.css'
import './project-modal.css'

interface ProjectDetailModalProps {
  project: Project | null
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

export const ProjectDetailModal = ({
  project,
  isOpen,
  onOpenChange,
}: ProjectDetailModalProps) => {
  const [viewingFrame, setViewingFrame] = useState<string | null>(null)
  const { trackProjectView, trackVideoPlay } = useFacebookPixel()
  
  // Sistema de proteção removido para melhor experiência mobile

  // Rastrear visualização do projeto quando o modal abrir
  useEffect(() => {
    if (isOpen && project) {
      trackProjectView({
        project_id: project.id?.toString(),
        project_title: project.title,
        project_category: project.category,
        project_type: project.category as 'commercial' | 'institutional' | 'creative'
      })
    }
  }, [isOpen, project, trackProjectView])

  if (!project) return null

  const handleFrameClick = (frameUrl: string) => {
    setViewingFrame(frameUrl)
  }

  const handleCloseFrameViewer = () => {
    setViewingFrame(null)
  }

  const handleVideoReady = (player: any) => {
    console.log('GUMP Player carregado para projeto:', project.title)
    
    // Rastrear quando o vídeo do projeto começar a tocar
    if (player) {
      player.on('play', () => {
        trackVideoPlay({
          video_id: project.id?.toString(),
          video_title: project.title,
          project_category: project.category,
          content_type: 'project_video'
        })
      })
    }
  }

  const handleExternalVideoPlay = () => {
    console.log('Video externo reproduzindo para projeto:', project.title)
    
    // Rastrear reprodução de vídeo externo
    trackVideoPlay({
      video_id: project.id?.toString(),
      video_title: project.title,
      project_category: project.category,
      content_type: 'external_video'
    })
  }

  // Verificar se o vídeo é uma URL externa
  const isExternal = project?.video_file_url ? isExternalVideoUrl(project.video_file_url) : false

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="project-modal-content max-w-5xl w-full">
          <ScrollArea className="project-scroll-area max-h-[95vh]">
            <div className="space-y-2">
              {/* Player em destaque - sem padding extra */}
              <div className="relative">
                <AspectRatio ratio={16 / 9}>
                  {isExternal ? (
                    <ExternalVideoPlayer
                      src={project.video_file_url}
                      title={project.title}
                      poster={project.thumbnail_url || (project.frames && project.frames[0])}
                      className="w-full h-full"
                      onPlay={handleExternalVideoPlay}
                    />
                  ) : (
                    <GumpVideoPlayer
                      src={project.video_file_url}
                      poster={project.thumbnail_url || (project.frames && project.frames[0])}
                      title={project.title}
                      className="w-full h-full"
                      watermark={{
                        src: "/logo.svg", // Logo da GUMP em SVG
                        position: "top-right",
                        opacity: 0.7
                      }}
                      onReady={handleVideoReady}
                      onPlay={() => console.log('Reproduzindo:', project.title)}
                    />
                  )}
                </AspectRatio>
              </div>
              
              {/* Informações do projeto - compactas */}
              <div className="project-info-section">
                <DialogHeader className="space-y-1 mb-3">
                  <DialogTitle className="project-title text-lg md:text-xl leading-tight">
                    {project.title}
                  </DialogTitle>
                  <p className="project-client">
                    {project.client_company}
                  </p>
                </DialogHeader>
                <div className="space-y-3">
                  <p className="project-description">{project.description}</p>
                  <div className="project-tags flex flex-wrap gap-2">
                    {project.tags.map((tag) => (
                      <Badge
                        key={tag.name}
                        variant="outline"
                        className="badge"
                      >
                        {tag.name.toUpperCase()}
                      </Badge>
                    ))}
                  </div>
                </div>
                {project.frames && project.frames.length > 0 && (
                  <VideoFramesSection
                    frames={project.frames}
                    projectTitle={project.title}
                    onFrameClick={handleFrameClick}
                  />
                )}
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!viewingFrame}
        onOpenChange={(open) => !open && handleCloseFrameViewer()}
      >
        <DialogContent className="max-w-5xl w-full bg-transparent border-none shadow-none p-0">
          <AspectRatio ratio={16 / 9}>
            <img
              src={viewingFrame ?? ''}
              alt="Frame em destaque"
              className="w-full h-full object-contain rounded-lg"
            />
          </AspectRatio>
        </DialogContent>
      </Dialog>
    </>
  )
}
