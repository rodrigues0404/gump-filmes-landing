import { Button } from '@/components/ui/button'
import { ArrowDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import Squares from '@/components/ui/Squares/Squares'
import TextType from '@/components/ui/TextType/TextType'
import { useHeroSettings } from '@/hooks/useSiteSettings'
import { useFacebookPixel } from '@/hooks/useFacebookPixel'

interface HeroSectionProps {
  onOrcamentoClick: () => void
}

export const HeroSection = ({ onOrcamentoClick }: HeroSectionProps) => {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoError, setVideoError] = useState(false)
  const { trackVideoPlay } = useFacebookPixel()

  // Buscar configurações dinâmicas do Supabase
  const { videoSettings, contentSettings, loading } = useHeroSettings()

  // Configurações padrão como fallback
  const defaultVideoConfig = {
    src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    poster: "https://img.usecurling.com/p/1920/1080?q=dark%20abstract%20background",
    fallbackImage: "https://img.usecurling.com/p/1920/1080?q=dark%20abstract%20background",
    enabled: true
  }

  const defaultContentConfig = {
    title: "O vídeo certo aumenta suas vendas, fortalece sua marca e muda como o mercado te enxerga.",
    subtitle: "Mais de 300 produções entregues para marcas como Ortobom, Direcional e Riva. Cada uma com processo claro, prazo cumprido e uma abordagem criativa que faz o filme ser único.",
    logo: "/logo.svg",
    buttons: {
      primary: "Quero fortalecer minha marca",
      secondary: "Portfólio"
    }
  }

  // Usar configurações do banco ou fallback
  const videoConfig = videoSettings || defaultVideoConfig
  const contentConfig = contentSettings || defaultContentConfig

  // Verificar se deve mostrar vídeo
  const shouldShowVideo = videoConfig.enabled && 
                          videoConfig.src && 
                          !loading && 
                          !videoError

  console.log('🎬 Hero Config:', { videoConfig, contentConfig, shouldShowVideo, loading })

  // Animação GSAP para o título
  useEffect(() => {
    if (titleRef.current) {
      const words = titleRef.current.querySelectorAll('.word')
      
      gsap.set(words, { y: 100, opacity: 0 })
      gsap.to(words, {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: 'power2.out',
        stagger: 0.1,
        delay: 0.6
      })
    }
  }, [])

  // Setup do vídeo
  useEffect(() => {
    if (videoRef.current && shouldShowVideo) {
      const video = videoRef.current
      video.muted = true
      video.defaultMuted = true
      video.volume = 0
      video.controls = false
      
      video.play().catch((error) => {
        console.log('Autoplay falhou:', error)
        setVideoError(true)
      })
    }
  }, [shouldShowVideo, videoConfig.src])

  const handleScrollToPortfolio = () => {
    document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section 
      className="relative h-screen w-full flex items-center justify-center text-center overflow-hidden"
      itemScope 
      itemType="https://schema.org/VideoObject"
      aria-label="Hero section with company introduction video"
    >
      {/* 1. FUNDO - Vídeo ou Imagem */}
      {shouldShowVideo ? (
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{ zIndex: 1 }}
          poster={videoConfig.poster}
          onError={() => {
            console.log('Erro no vídeo, usando fallback')
            setVideoError(true)
          }}
          onPlay={() => {
            console.log('🎬 Vídeo hero iniciou')
            trackVideoPlay({
              video_title: 'Hero Video',
              content_type: 'hero_video',
              video_source: 'homepage_hero'
            })
          }}
        >
          <source src={videoConfig.src} type="video/mp4" />
        </video>
      ) : (
        <div 
          className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat"
          style={{ 
            zIndex: 1,
            backgroundImage: `url(${videoConfig.fallbackImage})`
          }}
        />
      )}

      {/* 2. OVERLAY ESCURO TRANSPARENTE */}
      <div 
        className="absolute inset-0 bg-black/40"
        style={{ zIndex: 2 }}
      />

      {/* 3. ANIMAÇÃO SQUARES TRANSPARENTE */}
      <div 
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{ zIndex: 3 }}
      >
        <Squares
          direction="diagonal"
          speed={0.3}
          squareSize={60}
          borderColor="rgba(255, 255, 255, 0.1)"
          hoverFillColor="rgba(255, 255, 255, 0.05)"
        />
      </div>

      {/* 4. GRADIENTE SUTIL */}
      <div 
        className="absolute inset-x-0 bottom-0 h-1/3 bg-hero-gradient"
        style={{ zIndex: 4 }}
      />

      {/* 5. CONTEÚDO PRINCIPAL */}
      <div 
        className="relative flex flex-col items-center px-4 animate-fade-in-up"
        style={{ zIndex: 10 }}
      >
        {!loading && (
          <>
            {/* Logo */}
            <div 
              className="mb-1 animate-fade-in-up overflow-hidden" 
              style={{ 
                animationDelay: '0.1s',
                height: '80px'
              }}
            >
              <img 
                src={contentConfig.logo} 
                alt="Gump Filmes - Produtora Audiovisual especializada em vídeos comerciais e institucionais" 
                className="w-[120px] h-[120px] md:w-[160px] md:h-[160px] opacity-100 mx-auto"
                style={{ transform: 'translateY(-40px)' }}
                itemProp="logo"
              />
            </div>
            
            {/* Título principal */}
            <h1
              ref={titleRef}
              className="font-quantico text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-normal max-w-4xl leading-tight text-center px-2"
              itemProp="headline"
            >
              {contentConfig.title.split(' ').map((word, index) => {
                const cleanWord = word.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"");
                return (
                  <span key={index}>
                    <span className="word inline-block overflow-hidden">
                      <span className={`inline-block ${
                        ['vendas', 'marca', 'enxerga'].includes(cleanWord) 
                          ? 'font-bold text-primary text-glow' 
                          : ''
                      }`}>
                        {word}
                      </span>
                    </span>
                    {index < contentConfig.title.split(' ').length - 1 && ' '}
                  </span>
                );
              })}
            </h1>

            {/* Descritivo do Hero */}
            <p
              className="mt-6 font-red-hat-display text-sm sm:text-base md:text-lg text-gray-300 max-w-2xl text-center px-4 animate-fade-in-up"
              style={{ animationDelay: '0.4s' }}
            >
              {(() => {
                const target1 = "Mais de 300 produções entregues"
                const target2 = "Ortobom, Direcional e Riva"
                const text = contentConfig.subtitle
                
                const idx1 = text.indexOf(target1)
                const idx2 = text.indexOf(target2)
                
                if (idx1 !== -1 && idx2 !== -1 && idx1 < idx2) {
                  const partA = text.substring(0, idx1)
                  const partB = text.substring(idx1 + target1.length, idx2)
                  const partC = text.substring(idx2 + target2.length)
                  return (
                    <>
                      {partA}
                      <span className="font-bold text-primary text-glow">{target1}</span>
                      {partB}
                      <span className="font-bold text-primary text-glow">{target2}</span>
                      {partC}
                    </>
                  )
                }
                
                if (idx1 !== -1) {
                  const parts = text.split(target1)
                  return (
                    <>
                      {parts[0]}
                      <span className="font-bold text-primary text-glow">{target1}</span>
                      {parts[1]}
                    </>
                  )
                }
                
                if (idx2 !== -1) {
                  const parts = text.split(target2)
                  return (
                    <>
                      {parts[0]}
                      <span className="font-bold text-primary text-glow">{target2}</span>
                      {parts[1]}
                    </>
                  )
                }
                
                return text
              })()}
            </p>

            {/* Botões */}
            <div
              className="mt-8 flex flex-col sm:flex-row gap-4 animate-fade-in-up"
              style={{ animationDelay: '0.6s' }}
            >
              <Button
                size="lg"
                className="btn-gradient rounded-full px-6 py-4 sm:px-8 sm:py-6 text-base sm:text-lg font-semibold transition-transform hover:scale-105"
                onClick={onOrcamentoClick}
              >
                {contentConfig.buttons.primary}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="btn-outline-custom rounded-full px-6 py-4 sm:px-8 sm:py-6 text-base sm:text-lg font-semibold transition-all hover:scale-105"
                onClick={handleScrollToPortfolio}
              >
                {contentConfig.buttons.secondary}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* 6. BOTÃO DE SCROLL */}
      <div
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center cursor-pointer group"
        style={{ zIndex: 11 }}
        onClick={handleScrollToPortfolio}
      >
        <span className="uppercase font-red-hat-display font-bold text-xs sm:text-sm text-white mb-2">
          Trabalhos em destaque
        </span>
        <ArrowDown className="h-6 w-6 text-primary animate-bounce-slow" />
      </div>
    </section>
  )
}