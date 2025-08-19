import { Button } from '@/components/ui/button'
import { ArrowDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useHeroSettings } from '@/hooks/useSiteSettings'
import Squares from '@/components/ui/Squares/Squares'
import TextType from '@/components/ui/TextType/TextType'


interface HeroSectionProps {
  onOrcamentoClick: () => void
}

export const HeroSection = ({ onOrcamentoClick }: HeroSectionProps) => {
  console.log('🚀 HeroSection RENDERIZADO!')
  
  const titleRef = useRef<HTMLHeadingElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [videoError, setVideoError] = useState(false)
  
  // TESTE: Configuração hardcoded para bypass do sistema dinâmico
  const loading = false
  const videoConfig = {
    src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    poster: "https://img.usecurling.com/p/1920/1080?q=dark%20abstract%20background",
    fallbackImage: "https://img.usecurling.com/p/1920/1080?q=dark%20abstract%20background",
    enabled: true
  }

  const contentConfig = {
    title: "O futuro da produção audiovisual chegou. Criatividade potencializada por IA encontra storytelling premiado",
    subtitle: "Fazemos vídeos bons ficarem extraordinários",
    logo: "/logo.svg",
    buttons: {
      primary: "Orçamento",
      secondary: "Portfólio"
    }
  }

  // Verificar se a URL do vídeo é válida
  const isValidVideoUrl = (url: string) => {
    if (!url) return false
    try {
      new URL(url)
      return url.includes('.mp4') || 
             url.includes('.webm') || 
             url.includes('.mov') || 
             url.includes('video') ||
             url.includes('googleapis.com') ||
             url.includes('youtube.com') ||
             url.includes('vimeo.com')
    } catch {
      return false
    }
  }

  // Detectar se é mobile
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase()
      const isMobileDevice = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent)
      const isSmallScreen = window.innerWidth <= 768
      setIsMobile(isMobileDevice || isSmallScreen)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const shouldShowVideo = videoConfig.enabled && 
                          videoConfig.src && 
                          isValidVideoUrl(videoConfig.src) && 
                          !loading &&
                          !videoError

  // Debug logs
  console.log('🎬 HeroSection Debug:', {
    videoConfig,
    shouldShowVideo,
    loading,
    videoError,
    isValidUrl: isValidVideoUrl(videoConfig.src || '')
  })

  useEffect(() => {
    console.log('🎬 useEffect: Video element in DOM?', !!videoRef.current)
    if (shouldShowVideo) {
      console.log('🎬 Vídeo deveria ser exibido! Checando elemento...')
      if (videoRef.current) {
        console.log('🎬 Elemento de vídeo encontrado:', videoRef.current)
        console.log('🎬 Video src:', videoRef.current.src)
        console.log('🎬 Video style:', videoRef.current.style.cssText)
      }
    }
  }, [shouldShowVideo])

  useEffect(() => {
    if (titleRef.current) {
      const words = titleRef.current.querySelectorAll('.word')
      
      // Set initial state - words hidden
      gsap.set(words, { 
        y: 100, 
        opacity: 0 
      })

      // Animate words in sequence
      gsap.to(words, {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: 'power2.out',
        stagger: 0.1,
        delay: 0.6
      })
    }

    // Garantir que o vídeo seja reproduzido com configurações otimizadas
    if (videoRef.current && videoConfig.src && videoConfig.enabled) {
      const video = videoRef.current
      
      // Configurações críticas para evitar controles nativos
      video.muted = true
      video.defaultMuted = true
      video.volume = 0
      video.setAttribute('webkit-playsinline', 'true')
      video.setAttribute('playsinline', 'true')
      video.setAttribute('x-webkit-airplay', 'deny')
      video.setAttribute('disablepictureinpicture', 'true')
      video.controls = false
      video.controlsList = 'nodownload nofullscreen noremoteplayback'
      
      // Tentar reproduzir
      const playPromise = video.play()
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.warn('Erro ao reproduzir vídeo:', error)
          setVideoError(true)
        })
      }
    }
  }, [videoConfig.src, videoConfig.enabled])

  const handleScrollToPortfolio = () => {
    document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative h-screen w-full flex items-center justify-center text-center overflow-hidden">
      {/* CAMADA 1: FUNDO - Vídeo/Imagem */}
      <div className="absolute inset-0 z-0">
        {shouldShowVideo ? (
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            webkit-playsinline="true"
            x-webkit-airplay="deny"
            disablePictureInPicture
            controlsList="nodownload nofullscreen noremoteplayback"
            preload="metadata"
            className="absolute top-0 left-0 w-full h-full object-cover pointer-events-none"
            style={{ 
              zIndex: -1,
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%'
            }}
            poster={videoConfig.poster}
            onError={(e) => {
              console.error('🎬 Erro no vídeo:', e)
              setVideoError(true)
            }}
            onLoadStart={() => {
              console.log('🎬 Vídeo começou a carregar')
              if (videoRef.current) {
                const video = videoRef.current
                video.muted = true
                video.defaultMuted = true
                video.volume = 0
                video.controls = false
              }
            }}
            onCanPlay={() => {
              console.log('🎬 Vídeo pode ser reproduzido')
              if (videoRef.current) {
                videoRef.current.play().catch((err) => {
                  console.error('🎬 Erro ao reproduzir:', err)
                  setVideoError(true)
                })
              }
            }}
            onLoadedData={() => {
              console.log('🎬 Dados do vídeo carregados')
            }}
            onPlay={() => {
              console.log('🎬 Vídeo iniciou reprodução')
            }}
          >
            <source src={videoConfig.src} type="video/mp4" />
            Seu navegador não suporta vídeos HTML5.
          </video>
        ) : (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ 
              backgroundImage: `url(${videoConfig.fallbackImage})`
            }}
          />
        )}
      </div>

      {/* CAMADA 2: OVERLAY ESCURO */}
      <div 
        className="absolute inset-0 bg-black/60" 
        style={{ zIndex: 10, position: 'absolute' }}
      />
      
      {/* CAMADA 3: ANIMAÇÃO SQUARES */}
      <div 
        className="absolute inset-0 opacity-30 pointer-events-none" 
        style={{ zIndex: 20, position: 'absolute' }}
      >
        <Squares
          direction="diagonal"
          speed={0.3}
          squareSize={60}
          borderColor="rgba(255, 255, 255, 0.1)"
          hoverFillColor="rgba(255, 255, 255, 0.05)"
        />
      </div>
      
      {/* CAMADA 4: GRADIENTE */}
      <div 
        className="absolute inset-x-0 bottom-0 h-1/3 bg-hero-gradient" 
        style={{ zIndex: 30, position: 'absolute' }}
      />

      {/* CAMADA 5: CONTEÚDO PRINCIPAL */}
      <div 
        className="relative flex flex-col items-center px-4 animate-fade-in-up"
        style={{ zIndex: 40, position: 'relative' }}
      >
        {!loading && (
          <>
            {/* Logo animado integrado com os textos */}
            <div 
              className="mb-1 animate-fade-in-up overflow-hidden" 
              style={{ 
                animationDelay: '0.1s',
                height: '80px'
              }}
            >
              <img 
                src="/logo.svg" 
                alt="GUMP Logo" 
                className="w-[120px] h-[120px] md:w-[160px] md:h-[160px] opacity-100 mx-auto"
                style={{
                  transform: 'translateY(-40px)'
                }}
              />
            </div>
            
            <div
              className="mb-4 animate-fade-in-up"
              style={{ animationDelay: '0.2s' }}
            >
              <TextType
                text={contentConfig.subtitle}
                className="uppercase font-red-hat-display font-bold text-sm sm:text-base md:text-lg text-muted-foreground"
                typingSpeed={50}
                initialDelay={500}
                showCursor={true}
                cursorCharacter="|"
                cursorClassName="text-primary"
                loop={false}
                startOnVisible={true}
              />
            </div>
            <h1
              ref={titleRef}
              className="font-quantico text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-normal max-w-4xl leading-tight text-center px-2"
            >
              {contentConfig.title.split(' ').map((word, index) => (
                <span key={index}>
                  <span className="word inline-block overflow-hidden">
                    <span className={`inline-block ${
                      ['produção', 'audiovisual', 'storytelling', 'premiado'].includes(word.toLowerCase()) 
                        ? 'font-bold text-primary text-glow' 
                        : ''
                    }`}>
                      {word}
                    </span>
                  </span>
                  {index < contentConfig.title.split(' ').length - 1 && ' '}
                </span>
              ))}
            </h1>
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

      {/* CAMADA 6: BOTÃO DE SCROLL */}
      <div
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center cursor-pointer group"
        style={{ zIndex: 50, position: 'absolute' }}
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
