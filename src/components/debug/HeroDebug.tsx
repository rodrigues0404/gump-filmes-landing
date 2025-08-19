import { useHeroSettings } from '@/hooks/useSiteSettings'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const HeroDebug = () => {
  const { videoSettings, contentSettings, loading, error } = useHeroSettings()

  if (loading) {
    return <div>Carregando configurações...</div>
  }

  if (error) {
    return <div className="text-red-500">Erro: {error}</div>
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm">
      <Card className="bg-black/80 text-white">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Debug Hero Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <div className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            videoSettings?.enabled 
              ? 'border-transparent bg-primary text-primary-foreground' 
              : 'border-transparent bg-secondary text-secondary-foreground'
          }`}>
            Vídeo: {videoSettings?.enabled ? "Ativo" : "Inativo"}
          </div>
          
          {videoSettings && (
            <div className="space-y-1">
              <div><strong>Src:</strong> {videoSettings.src ? "✓" : "✗"}</div>
              <div><strong>Poster:</strong> {videoSettings.poster ? "✓" : "✗"}</div>
              <div><strong>Fallback:</strong> {videoSettings.fallbackImage ? "✓" : "✗"}</div>
            </div>
          )}

          {contentSettings && (
            <div className="space-y-1">
              <div><strong>Título:</strong> {contentSettings.title ? "✓" : "✗"}</div>
              <div><strong>Subtítulo:</strong> {contentSettings.subtitle ? "✓" : "✗"}</div>
              <div><strong>Logo:</strong> {contentSettings.logo ? "✓" : "✗"}</div>
            </div>
          )}

          <div className="text-xs text-gray-400 mt-2">
            Configurações carregadas do Supabase
          </div>
        </CardContent>
      </Card>
    </div>
  )
}