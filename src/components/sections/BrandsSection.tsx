import { useBrands } from '@/hooks/useBrands'
import { cn } from '@/lib/utils'
import { useScrollObserver } from '@/hooks/use-scroll-observer'

export const BrandsSection = () => {
  const { ref, isVisible } = useScrollObserver({ triggerOnce: true })
  const { brands, loading, error } = useBrands()

  // Não mostrar seção se não há marcas ou está carregando
  if (loading) {
    return (
      <section
        ref={ref}
        className={cn('py-16 md:py-24 bg-white animate-scroll-reveal', {
          'is-visible': isVisible,
        })}
      >
        <div className="container mx-auto">
          <h2 className="text-center text-lg sm:text-xl md:text-2xl text-background font-quantico mb-8 sm:mb-12 px-4">
            Parceiros que confiam na nossa visão
          </h2>
          <div className="flex justify-center items-center py-8">
            <div className="animate-pulse flex space-x-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-20 w-32 sm:h-24 sm:w-36 md:h-32 md:w-48 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (error || brands.length === 0) {
    return null // Não mostrar seção se houver erro ou não houver marcas
  }

  return (
    <section
      ref={ref}
      className={cn('py-16 md:py-24 bg-white animate-scroll-reveal', {
        'is-visible': isVisible,
      })}
    >
      <div className="container mx-auto">
        <h2 className="text-center text-xl md:text-2xl text-background font-quantico mb-12">
          Parceiros que confiam na nossa visão
        </h2>
        <div className="relative overflow-hidden py-8">
          {/* Gradientes nas bordas */}
          <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-16 md:w-20 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none"></div>
          <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-16 md:w-20 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none"></div>
          
          <div className="flex animate-marquee" style={{ width: 'max-content' }}>
            {/* Primeiro conjunto */}
            {brands.map((brand) => (
              <div key={`first-${brand.id}`} className="flex-shrink-0 px-8">
                {brand.website_url ? (
                  <a
                    href={brand.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block transition-all duration-300 hover:scale-110"
                  >
                    <div className="w-32 h-20 sm:w-36 sm:h-24 md:w-48 md:h-32 flex items-center justify-center">
                      <img
                        src={brand.logo_url}
                        alt={brand.name}
                        className="max-w-full max-h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                  </a>
                ) : (
                  <div className="w-32 h-20 sm:w-36 sm:h-24 md:w-48 md:h-32 flex items-center justify-center transition-all duration-300 hover:scale-110">
                    <img
                      src={brand.logo_url}
                      alt={brand.name}
                      className="max-w-full max-h-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
            {/* Segundo conjunto - duplicata para loop infinito */}
            {brands.map((brand) => (
              <div key={`second-${brand.id}`} className="flex-shrink-0 px-8">
                {brand.website_url ? (
                  <a
                    href={brand.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block transition-all duration-300 hover:scale-110"
                  >
                    <div className="w-32 h-20 sm:w-36 sm:h-24 md:w-48 md:h-32 flex items-center justify-center">
                      <img
                        src={brand.logo_url}
                        alt={brand.name}
                        className="max-w-full max-h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                  </a>
                ) : (
                  <div className="w-32 h-20 sm:w-36 sm:h-24 md:w-48 md:h-32 flex items-center justify-center transition-all duration-300 hover:scale-110">
                    <img
                      src={brand.logo_url}
                      alt={brand.name}
                      className="max-w-full max-h-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
