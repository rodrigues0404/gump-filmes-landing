import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Project } from '@/types'
import { cn } from '@/lib/utils'
import { useScrollObserver } from '@/hooks/use-scroll-observer'

interface ProjectCardProps {
  project: Project
  onCardClick: (project: Project) => void
}

export const ProjectCard = ({ project, onCardClick }: ProjectCardProps) => {
  const { ref, isVisible } = useScrollObserver({ triggerOnce: true })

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
          <div className="relative aspect-video">
            {project.thumbnail_url ? (
              <img
                src={project.thumbnail_url}
                alt={project.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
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
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                <div className="text-center text-primary">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2 mx-auto">
                    <span className="text-2xl">🎬</span>
                  </div>
                  <p className="text-sm font-medium">Projeto</p>
                </div>
              </div>
            )}
            <div className="absolute inset-0 bg-black/60 group-hover:bg-black/30 transition-colors duration-300" />
            <div className="absolute bottom-0 left-0 p-3 sm:p-4 md:p-6 text-white">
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
