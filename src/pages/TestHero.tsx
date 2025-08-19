import { HeroSection } from '@/components/sections/HeroSection'
import { HeroDebug } from '@/components/debug/HeroDebug'

const TestHero = () => {
  const handleOrcamentoClick = () => {
    alert('Botão Orçamento clicado!')
  }

  return (
    <div className="relative">
      <HeroSection onOrcamentoClick={handleOrcamentoClick} />
      
      {/* Componente de debug - remover em produção */}
      <HeroDebug />
      
      {/* Seção de teste para scroll */}
      <section id="portfolio" className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-4xl font-bold mb-4">Portfólio</h2>
          <p className="text-lg text-gray-600">
            Esta seção demonstra o scroll suave do botão "Portfólio"
          </p>
        </div>
      </section>
    </div>
  )
}

export default TestHero