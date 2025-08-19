export const LayoutDebug = () => {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-8">
      <div className="text-center text-white max-w-4xl">
        <h1 className="text-2xl mb-8">Diagnóstico de Layout</h1>
        
        {/* Teste 1: Logo + Texto com bordas visíveis */}
        <div className="mb-12 bg-blue-900/30 p-4 border border-blue-500">
          <h2 className="text-lg mb-4">Teste 1: Logo + Texto (com bordas)</h2>
          
          {/* Container do logo com borda vermelha */}
          <div className="mb-1 bg-red-500/20 border-2 border-red-500">
            <img 
              src="/logo.svg" 
              alt="GUMP Logo" 
              className="w-[120px] h-[120px] md:w-[160px] md:h-[160px] opacity-80 mx-auto bg-yellow-500/20 border border-yellow-500"
            />
          </div>
          
          {/* Container do texto com borda verde */}
          <p className="uppercase font-red-hat-display font-bold text-sm sm:text-base md:text-lg text-muted-foreground bg-green-500/20 border-2 border-green-500 p-2">
            FAZEMOS VÍDEOS BONS FICAREM EXTRAORDINÁRIOS
          </p>
        </div>

        {/* Teste 2: Sem margin no logo */}
        <div className="mb-12 bg-purple-900/30 p-4 border border-purple-500">
          <h2 className="text-lg mb-4">Teste 2: Logo sem margin</h2>
          
          <div className="mb-0 bg-red-500/20 border-2 border-red-500">
            <img 
              src="/logo.svg" 
              alt="GUMP Logo" 
              className="w-[120px] h-[120px] md:w-[160px] md:h-[160px] opacity-80 mx-auto bg-yellow-500/20 border border-yellow-500"
            />
          </div>
          
          <p className="uppercase font-red-hat-display font-bold text-sm sm:text-base md:text-lg text-muted-foreground bg-green-500/20 border-2 border-green-500 p-2">
            FAZEMOS VÍDEOS BONS FICAREM EXTRAORDINÁRIOS
          </p>
        </div>

        {/* Teste 3: Logo com margin negativo */}
        <div className="mb-12 bg-orange-900/30 p-4 border border-orange-500">
          <h2 className="text-lg mb-4">Teste 3: Logo com margin negativo</h2>
          
          <div className="-mb-2 bg-red-500/20 border-2 border-red-500">
            <img 
              src="/logo.svg" 
              alt="GUMP Logo" 
              className="w-[120px] h-[120px] md:w-[160px] md:h-[160px] opacity-80 mx-auto bg-yellow-500/20 border border-yellow-500"
            />
          </div>
          
          <p className="uppercase font-red-hat-display font-bold text-sm sm:text-base md:text-lg text-muted-foreground bg-green-500/20 border-2 border-green-500 p-2">
            FAZEMOS VÍDEOS BONS FICAREM EXTRAORDINÁRIOS
          </p>
        </div>

        {/* Teste 4: Flexbox inline */}
        <div className="mb-12 bg-teal-900/30 p-4 border border-teal-500">
          <h2 className="text-lg mb-4">Teste 4: Flexbox inline</h2>
          
          <div className="flex flex-col items-center gap-1 bg-gray-500/20 border-2 border-gray-500 p-2">
            <img 
              src="/logo.svg" 
              alt="GUMP Logo" 
              className="w-[120px] h-[120px] md:w-[160px] md:h-[160px] opacity-80 bg-yellow-500/20 border border-yellow-500"
            />
            
            <p className="uppercase font-red-hat-display font-bold text-sm sm:text-base md:text-lg text-muted-foreground bg-green-500/20 border-2 border-green-500 p-2">
              FAZEMOS VÍDEOS BONS FICAREM EXTRAORDINÁRIOS
            </p>
          </div>
        </div>

        <div className="text-xs text-gray-400 mt-8">
          <p>🔴 Vermelho = Container do logo</p>
          <p>🟡 Amarelo = Imagem do logo</p>
          <p>🟢 Verde = Texto</p>
          <p>🔵 Azul/Roxo/Laranja/Teal = Containers dos testes</p>
        </div>
      </div>
    </div>
  )
}