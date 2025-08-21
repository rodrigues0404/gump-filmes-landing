import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Project } from '@/types'
import { cn, isExternalVideoUrl, getVideoPlatform } from '@/lib/utils'
import { useScrollObserver } from '@/hooks/use-scroll-observer'
import { ExternalLink, Star } from 'lucide-react'

interface ProjectCardProps {
  project: Project
  onCardClick: (project: Project) => void
}

export const ProjectCard = ({ project, onCardClick }: ProjectCardProps) => {
  const { ref, isVisible } = useScrollObserver({ triggerOnce: true })
  
  // Verificar se o projeto tem vídeo externo
  const hasExternalVideo = project.video_file_url ? isExternalVideoUrl(project.video_file_url) : false
  const videoPlatform = hasExternalVideo ? getVideoPlatform(project.video_file_url) : null
  
  // Debug
  console.log('ProjectCard:', {
    title: project.title,
    thumbnail_url: project.thumbnail_url,
    frames: project.frames?.length || 0,
    hasExternalVideo,
    videoPlatform
  })

  return (
    <div
      ref={ref}
      className={cn('animate-scroll-reveal', { 'is-visible': isVisible })}
    >
      <Card
        className="group relative overflow-hidden rounded-lg border-2 border-transparent hover:border-primary transition-all duration-300 cursor-pointer h-full bg-zinc-900"
        onClick={() => onCardClick(project)}
      >
        <CardContent className="p-0">
          <div className="relative aspect-video min-h-[400px]">
            {/* Background Image - cobre todo o card */}
            {project.thumbnail_url ? (
              <img
                src={project.thumbnail_url}
                alt={project.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onError={(e) => {
                  // Fallback: tentar primeiro frame se thumbnail falhar
                  if (project.frames && project.frames.length > 0) {
                    e.currentTarget.src = project.frames[0]
                  } else {
                    // Esconder imagem e mostrar placeholder
                    e.currentTarget.style.display = 'none'
                  }
                }}
              />
            ) : project.frames && project.frames.length > 0 ? (
              <img
                src={project.frames[0]}
                alt={project.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            ) : (
              <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                <div className="text-center text-primary">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2 mx-auto">
                    <span className="text-2xl">🎬</span>
                  </div>
                  <p className="text-sm font-medium">Projeto</p>
                </div>
              </div>
            )}

            {/* Overlay escuro */}
            <div className="absolute inset-0 bg-black/60 group-hover:bg-black/30 transition-colors duration-300" />
            
            {/* Badges */}
            <div className="absolute top-3 left-0 right-0 z-10 flex justify-between px-3">
              {/* Featured badge */}
              {project.featured && (
                <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-none text-xs shadow-lg">
                  <Star className="w-3 h-3 mr-1 fill-current" />
                  Destaque
                </Badge>
              )}
              
              {/* External video badge */}
              {hasExternalVideo && videoPlatform && (
                <Badge variant="secondary" className="bg-black/70 text-white border-none text-xs">
                  <ExternalLink className="w-3 h-3 mr-1" />
                  {videoPlatform}
                </Badge>
              )}
            </div>
            
            {/* Conteúdo sobreposto */}
            <div className="absolute bottom-0 left-0 p-3 sm:p-4 md:p-6 text-white z-10">
              <h3 className="text-lg sm:text-xl md:text-2xl font-bold leading-tight">{project.title}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {project.client_company}
              </p>
              <div className="flex flex-wrap gap-1 sm:gap-2 mt-2 sm:mt-3">
                {project.tags.map((tag) => (
                  <Badge
                    key={tag.name}
                    variant="outline"
                    className="border-primary/50 text-primary bg-primary/10 backdrop-blur-sm text-xs px-2 py-1"
                  >
                    {tag.name.toUpperCase()}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
