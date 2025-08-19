import { useScrollObserver } from '@/hooks/use-scroll-observer'
import { cn } from '@/lib/utils'
import { AspectRatio } from '@/components/ui/aspect-ratio'

interface FrameProps {
  src: string
  alt: string
  index: number
  onFrameClick: (src: string) => void
}

const Frame = ({ src, alt, index, onFrameClick }: FrameProps) => {
  const { ref, isVisible } = useScrollObserver({
    triggerOnce: true,
    threshold: 0.1,
  })

  const style = {
    transitionDelay: `${index * 100}ms`,
  }

  return (
    <div
      ref={ref}
      className={cn('animate-scroll-reveal cursor-pointer group', {
        'is-visible': isVisible,
      })}
      style={style}
      onClick={() => onFrameClick(src)}
    >
      <AspectRatio ratio={16 / 9}>
        <img
          src={src}
          alt={alt}
          className="rounded-md object-cover w-full h-full border border-zinc-800 group-hover:border-primary transition-all duration-300 group-hover:scale-105"
        />
      </AspectRatio>
    </div>
  )
}

interface VideoFramesSectionProps {
  frames: string[]
  projectTitle: string
  onFrameClick: (frameUrl: string) => void
}

export const VideoFramesSection = ({
  frames,
  projectTitle,
  onFrameClick,
}: VideoFramesSectionProps) => {
  return (
    <div className="mt-8">
      <h3 className="text-xl font-bold mb-4 text-white">Frames do Projeto</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {frames.map((frameUrl, index) => (
          <Frame
            key={index}
            src={frameUrl}
            alt={`Frame ${index + 1} from ${projectTitle}`}
            index={index}
            onFrameClick={onFrameClick}
          />
        ))}
      </div>
    </div>
  )
}
