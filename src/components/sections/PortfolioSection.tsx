import { ProjectCard } from '@/components/ProjectCard'
import { useProjects } from '@/hooks/useProjects'
import { Project } from '@/types'
import { cn } from '@/lib/utils'
import { useScrollObserver } from '@/hooks/use-scroll-observer'
import DotGrid from '@/components/ui/DotGrid/DotGrid'

interface PortfolioSectionProps {
  onProjectClick: (project: Project) => void
}

export const PortfolioSection = ({ onProjectClick }: PortfolioSectionProps) => {
  const { ref, isVisible } = useScrollObserver({ triggerOnce: true })
  const { projects, loading, error } = useProjects({ 
    status: 'published',
    featured: true,
    limit: 6 
  })


  if (loading) {
    return (
      <section
        id="portfolio"
        ref={ref}
        className={cn('py-16 md:py-24 bg-background animate-scroll-reveal relative', {
          'is-visible': isVisible,
        })}
      >
        <div className="absolute inset-0 opacity-40">
          <DotGrid 
            baseColor="#ff8c00"
            activeColor="#ff6600"
            dotSize={6}
            gap={24}
          />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8 sm:mb-12 font-quantico px-2">Nossos Principais Filmes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="aspect-video bg-muted animate-pulse rounded-lg"
              />
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section
        id="portfolio"
        ref={ref}
        className={cn('py-16 md:py-24 bg-background animate-scroll-reveal relative', {
          'is-visible': isVisible,
        })}
      >
        <div className="absolute inset-0 opacity-40">
          <DotGrid 
            baseColor="#ff8c00"
            activeColor="#ff6600"
            dotSize={6}
            gap={24}
          />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8 sm:mb-12 font-quantico px-2">Nossos Principais Filmes</h2>
          <div className="text-center text-muted-foreground">
            <p>Erro ao carregar projetos: {error}</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      id="portfolio"
      ref={ref}
      className={cn('py-16 md:py-24 bg-background animate-scroll-reveal relative', {
        'is-visible': isVisible,
      })}
    >
      <div className="absolute inset-0 opacity-40">
        <DotGrid 
          baseColor="#ff8c00"
          activeColor="#ff6600"
          dotSize={6}
          gap={24}
        />
      </div>
      <div className="container mx-auto px-4 relative z-10">
        <h2 className="section-title mb-12 font-quantico">Nossos Principais Filmes</h2>
        {projects.length === 0 ? (
          <div className="text-center text-muted-foreground">
            <p>Nenhum projeto encontrado.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onCardClick={onProjectClick}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
