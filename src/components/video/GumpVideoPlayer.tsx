import React, { useEffect, useRef, useState } from 'react';
import Plyr from 'plyr';
import 'plyr/dist/plyr.css';
import { cn } from '@/lib/utils';
import { useVideoProtection } from '@/hooks/useVideoProtection';
import './gump-player.css';

interface GumpVideoPlayerProps {
  src: string;
  poster?: string;
  title?: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  watermark?: {
    src: string;
    position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
    opacity?: number;
  };
  onReady?: (player: Plyr) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
}

export const GumpVideoPlayer: React.FC<GumpVideoPlayerProps> = ({
  src,
  poster,
  title = 'GUMP FILMES',
  className,
  autoplay = false,
  muted = false,
  watermark,
  onReady,
  onPlay,
  onPause,
  onEnded,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<Plyr | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Ativar proteções do vídeo
  useVideoProtection({
    disableRightClick: true,
    disableKeyboardShortcuts: true,
    disableTextSelection: true,
    disableDevTools: true,
    disableScreenshot: true,
    showWarningOnViolation: true,
  });

  useEffect(() => {
    if (!videoRef.current) return;

    // Configuração do Plyr com tema GUMP
    const player = new Plyr(videoRef.current, {
      controls: [
        'play-large',
        'play',
        'progress', 
        'current-time',
        'duration',
        'mute',
        'volume',
        'fullscreen'
      ],
      settings: ['quality', 'speed'],
      quality: {
        default: 720,
        options: [1080, 720, 480, 360]
      },
      speed: {
        selected: 1,
        options: [0.5, 0.75, 1, 1.25, 1.5, 2]
      },
      autoplay,
      muted,
      hideControls: true,
      resetOnEnd: false,
      disableContextMenu: true,
      keyboard: {
        focused: false,
        global: false
      },
      tooltips: {
        controls: true,
        seek: true
      },
      captions: {
        active: false,
        language: 'pt-BR'
      }
    });

    // Event listeners
    player.on('ready', () => {
      setIsLoading(false);
      onReady?.(player);
    });

    player.on('play', () => {
      onPlay?.();
    });

    player.on('pause', () => {
      onPause?.();
    });

    player.on('ended', () => {
      onEnded?.();
    });

    // Proteções adicionais
    player.on('contextmenu', (e: Event) => {
      e.preventDefault();
      return false;
    });

    playerRef.current = player;

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [src, autoplay, muted, onReady, onPlay, onPause, onEnded]);

  // Atualizar source quando src mudar
  useEffect(() => {
    if (playerRef.current && src) {
      playerRef.current.source = {
        type: 'video',
        title,
        sources: [
          {
            src,
            type: 'video/mp4',
          }
        ],
        poster: poster || ''
      };
    }
  }, [src, title, poster]);

  return (
    <div className={cn('gump-video-player relative w-full', className)}>
      {isLoading && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-10">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-12 h-12 border-4 border-[#FF8000] border-t-transparent rounded-full animate-spin" />
            <p className="text-white text-sm font-medium">Carregando vídeo...</p>
          </div>
        </div>
      )}
      
      <video
        ref={videoRef}
        className="plyr-video w-full h-full"
        playsInline
        controls={false}
        data-poster={poster}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        onSelectStart={(e) => e.preventDefault()}
        style={{
          userSelect: 'none',
          WebkitUserSelect: 'none',
          MozUserSelect: 'none',
          msUserSelect: 'none',
        }}
      >
        <source src={src} type="video/mp4" />
        Seu navegador não suporta vídeo HTML5.
      </video>

      {/* Watermark */}
      {watermark && (
        <div 
          className={cn(
            'absolute pointer-events-none z-50',
            {
              'top-4 left-4': watermark.position === 'top-left',
              'top-4 right-4': watermark.position === 'top-right' || !watermark.position,
              'bottom-16 left-4': watermark.position === 'bottom-left',
              'bottom-16 right-4': watermark.position === 'bottom-right',
            }
          )}
          style={{ opacity: watermark.opacity || 0.7 }}
        >
          <img 
            src={watermark.src} 
            alt="GUMP FILMES" 
            className="max-w-[100px] h-auto filter drop-shadow-lg"
            style={{
              filter: 'drop-shadow(2px 2px 4px rgba(0, 0, 0, 0.8))'
            }}
          />
        </div>
      )}

    </div>
  );
};

// Hook para controlar o player externamente
export const useGumpVideoPlayer = () => {
  const playerRef = useRef<Plyr | null>(null);

  const play = () => playerRef.current?.play();
  const pause = () => playerRef.current?.pause();
  const seek = (time: number) => {
    if (playerRef.current) {
      playerRef.current.currentTime = time;
    }
  };
  const setVolume = (volume: number) => {
    if (playerRef.current) {
      playerRef.current.volume = Math.max(0, Math.min(1, volume));
    }
  };

  return {
    playerRef,
    play,
    pause,
    seek,
    setVolume,
  };
};

export default GumpVideoPlayer;