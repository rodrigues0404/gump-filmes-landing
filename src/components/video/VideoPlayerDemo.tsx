import React, { useState } from 'react';
import { GumpVideoPlayer, useGumpVideoPlayer } from './GumpVideoPlayer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import './gump-player.css';

/**
 * Componente de demonstração do GumpVideoPlayer
 * Mostra todas as funcionalidades e opções de customização
 */
export const VideoPlayerDemo: React.FC = () => {
  const [currentVideo, setCurrentVideo] = useState(0);
  const [volume, setVolume] = useState([80]);
  const { playerRef, play, pause, seek, setVolume: setPlayerVolume } = useGumpVideoPlayer();

  // Exemplos de vídeos (substitua pelos URLs reais da GUMP)
  const demoVideos = [
    {
      src: '/videos/demo1.mp4',
      title: 'GUMP FILMES - Projeto Demo 1',
      poster: '/images/poster1.jpg',
      description: 'Demonstração do player com proteção completa',
    },
    {
      src: '/videos/demo2.mp4',
      title: 'GUMP FILMES - Projeto Demo 2',
      poster: '/images/poster2.jpg',
      description: 'Exemplo com watermark e controles customizados',
    },
  ];

  const handleVideoChange = (index: number) => {
    setCurrentVideo(index);
  };

  const handleVolumeChange = (value: number[]) => {
    setVolume(value);
    setPlayerVolume(value[0] / 100);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-[#FF8000] to-[#ff6600] bg-clip-text text-transparent">
          🎬 GUMP FILMES Player
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Player de vídeo personalizado com proteção avançada contra download e tema exclusivo da GUMP FILMES
        </p>
      </div>

      {/* Player Principal */}
      <Card className="overflow-hidden border-[#FF8000]/20">
        <CardContent className="p-0">
          <GumpVideoPlayer
            src={demoVideos[currentVideo].src}
            poster={demoVideos[currentVideo].poster}
            title={demoVideos[currentVideo].title}
            className="w-full aspect-video"
            watermark={{
              src: "/logo.svg",
              position: "top-right",
              opacity: 0.8
            }}
            onReady={(player) => {
              playerRef.current = player;
              console.log('Player pronto:', demoVideos[currentVideo].title);
            }}
            onPlay={() => console.log('▶️ Reproduzindo')}
            onPause={() => console.log('⏸️ Pausado')}
            onEnded={() => console.log('🏁 Finalizado')}
          />
        </CardContent>
      </Card>

      {/* Informações do Vídeo Atual */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-[#ffad00]">🎯</span>
            {demoVideos[currentVideo].title}
          </CardTitle>
          <CardDescription>
            {demoVideos[currentVideo].description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="border-[#FF8000] text-[#FF8000]">
              PROTEGIDO
            </Badge>
            <Badge variant="outline" className="border-[#FF8000] text-[#FF8000]">
              HD
            </Badge>
            <Badge variant="outline" className="border-[#FF8000] text-[#FF8000]">
              WATERMARK
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Controles Externos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">🎮 Controles Externos</CardTitle>
            <CardDescription>
              Controle o player programaticamente
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button 
                onClick={play}
                variant="outline" 
                className="border-[#FF8000] text-[#FF8000] hover:bg-[#FF8000] hover:text-black"
              >
                ▶️ Play
              </Button>
              <Button 
                onClick={pause}
                variant="outline"
                className="border-[#FF8000] text-[#FF8000] hover:bg-[#FF8000] hover:text-black"
              >
                ⏸️ Pause
              </Button>
              <Button 
                onClick={() => seek(30)}
                variant="outline"
                className="border-[#FF8000] text-[#FF8000] hover:bg-[#FF8000] hover:text-black"
              >
                ⏭️ +30s
              </Button>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Volume: {volume[0]}%</label>
              <Slider
                value={volume}
                onValueChange={handleVolumeChange}
                max={100}
                step={1}
                className="w-full"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">🎬 Trocar Vídeo</CardTitle>
            <CardDescription>
              Selecione um vídeo da demonstração
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {demoVideos.map((video, index) => (
              <Button
                key={index}
                onClick={() => handleVideoChange(index)}
                variant={currentVideo === index ? "default" : "outline"}
                className={`w-full justify-start text-left ${
                  currentVideo === index 
                    ? "bg-[#FF8000] text-black hover:bg-[#ff6600]" 
                    : "border-[#FF8000]/30 hover:border-[#FF8000]"
                }`}
              >
                <span className="mr-2">{index + 1}.</span>
                <div className="text-left">
                  <div className="font-medium">{video.title}</div>
                  <div className="text-xs opacity-70">{video.description}</div>
                </div>
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Funcionalidades de Proteção */}
      <Card className="border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            🛡️ Proteções Ativas
          </CardTitle>
          <CardDescription>
            Sistema de proteção contra download e captura
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-green-500">✅</span>
              Menu de contexto desabilitado
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✅</span>
              Atalhos de teclado bloqueados
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✅</span>
              Seleção de texto desabilitada
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✅</span>
              DevTools detectado
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✅</span>
              Screenshot bloqueado
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✅</span>
              Watermark dinâmico
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Informações Técnicas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">⚙️ Especificações Técnicas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold mb-2 text-[#FF8000]">Framework</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• ArtPlayer.js (Player base)</li>
                <li>• React 19.1.1 + TypeScript</li>
                <li>• TailwindCSS (Styling)</li>
                <li>• Custom hooks (Proteção)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2 text-[#FF8000]">Recursos</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Tema personalizado GUMP</li>
                <li>• Watermark dinâmico</li>
                <li>• Proteção multi-camada</li>
                <li>• Controles customizados</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VideoPlayerDemo;