import React, { useState } from 'react'
import { cn, getEmbedUrl, getVideoPlatform } from '@/lib/utils'
import { Play, ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface ExternalVideoPlayerProps {
  src: string
  title?: string
  className?: string
  poster?: string
  onPlay?: () => void
}

export const ExternalVideoPlayer: React.FC<ExternalVideoPlayerProps> = ({
  src,
  title = 'Video Externo',
  className,
  poster,
  onPlay,
}) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  
  const embedUrl = getEmbedUrl(src)
  const platform = getVideoPlatform(src)

  const handlePlay = () => {
    setIsLoading(true)
    setIsPlaying(true)
    onPlay?.()
  }

  const handleIframeLoad = () => {
    setIsLoading(false)
  }

  if (!isPlaying) {
    return (
      <div className={cn('relative w-full h-full bg-gray-900 rounded-lg overflow-hidden group cursor-pointer', className)}>
        {/* Poster/Thumbnail */}
        {poster ? (
          <img
            src={poster}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
            <div className="text-center text-white">
              <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4 mx-auto">
                <Play className="w-8 h-8 ml-1" />
              </div>
              <p className="text-sm font-medium">{title}</p>
            </div>
          </div>
        )}

        {/* Overlay with play button */}
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            onClick={handlePlay}
            className="w-20 h-20 bg-white/90 hover:bg-white rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-2xl"
          >
            <Play className="w-8 h-8 text-gray-900 ml-1" />
          </button>
        </div>

        {/* Platform badge */}
        <div className="absolute top-3 right-3">
          <Badge variant="secondary" className="bg-black/70 text-white border-none">
            <ExternalLink className="w-3 h-3 mr-1" />
            {platform}
          </Badge>
        </div>

        {/* Click overlay */}
        <div
          className="absolute inset-0 z-10"
          onClick={handlePlay}
        />
      </div>
    )
  }

  return (
    <div className={cn('relative w-full h-full', className)}>
      {isLoading && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-12 h-12 border-4 border-[#FF8000] border-t-transparent rounded-full animate-spin" />
            <p className="text-white text-sm font-medium">Carregando {platform}...</p>
          </div>
        </div>
      )}
      
      <iframe
        src={`${embedUrl}&autoplay=1`}
        title={title}
        className="w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        onLoad={handleIframeLoad}
      />
      
      {/* Platform badge - visible on iframe */}
      <div className="absolute top-3 right-3 z-10">
        <Badge variant="secondary" className="bg-black/70 text-white border-none">
          <ExternalLink className="w-3 h-3 mr-1" />
          {platform}
        </Badge>
      </div>
    </div>
  )
}

export default ExternalVideoPlayer