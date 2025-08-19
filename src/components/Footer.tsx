import { Instagram, Linkedin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useScrollObserver } from '@/hooks/use-scroll-observer'

export const Footer = () => {
  const { ref, isVisible } = useScrollObserver({ triggerOnce: true })

  return (
    <footer
      ref={ref}
      className={cn(
        'bg-zinc-900/50 border-t border-zinc-800 py-8 animate-scroll-reveal',
        { 'is-visible': isVisible },
      )}
    >
      <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-center md:text-left">
        <div className="mb-4 md:mb-0">
          <p className="text-xs sm:text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Gump Filmes LTDA. Todos os direitos
            reservados.
          </p>
          <p className="text-xs text-zinc-500">
            Criatividade e tecnologia para o audiovisual.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-primary transition-colors"
          >
            <Instagram className="h-5 w-5 sm:h-6 sm:w-6" />
          </a>
          <a
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-primary transition-colors"
          >
            <Linkedin className="h-5 w-5 sm:h-6 sm:w-6" />
          </a>
        </div>
      </div>
    </footer>
  )
}
