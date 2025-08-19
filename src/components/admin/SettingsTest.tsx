import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Database, CheckCircle, AlertTriangle } from 'lucide-react'
import { SettingsService } from '@/services/settingsService'
import { toast } from 'sonner'

export default function SettingsTest() {
  const [loading, setLoading] = useState(false)
  const [settings, setSettings] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)

  const testConnection = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const data = await SettingsService.getAllSettings()
      setSettings(data)
      
      if (data.length === 0) {
        toast.info('Nenhuma configuração encontrada. Inicializando configurações padrão...')
        await SettingsService.initializeDefaultSettings()
        const newData = await SettingsService.getAllSettings()
        setSettings(newData)
        toast.success('Configurações padrão criadas com sucesso!')
      } else {
        toast.success(`${data.length} configurações carregadas com sucesso!`)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      setError(message)
      toast.error(`Erro: ${message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    testConnection()
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Database className="h-5 w-5" />
          <span>Teste de Configurações</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center space-x-2">
          <Button
            onClick={testConnection}
            disabled={loading}
            variant="outline"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Database className="h-4 w-4 mr-2" />
            )}
            Testar Conexão
          </Button>
          
          {settings.length > 0 && (
            <div className="flex items-center space-x-1 text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm">{settings.length} configurações</span>
            </div>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {settings.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">Configurações encontradas:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {settings.map((setting) => (
                <div
                  key={setting.id}
                  className="p-2 bg-muted rounded text-sm"
                >
                  <div className="font-medium">{setting.setting_key}</div>
                  <div className="text-muted-foreground text-xs">
                    {typeof setting.setting_value === 'object'
                      ? 'JSON Object'
                      : String(setting.setting_value).substring(0, 50) + '...'
                    }
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}