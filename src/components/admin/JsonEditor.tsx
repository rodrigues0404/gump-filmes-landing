import React, { useState, useEffect } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AlertTriangle, Check, RotateCcw } from 'lucide-react'

interface JsonEditorProps {
  label: string
  value: any
  onChange: (value: any) => void
  description?: string
  schema?: any
  placeholder?: string
  rows?: number
}

export default function JsonEditor({
  label,
  value,
  onChange,
  description,
  schema,
  placeholder,
  rows = 6
}: JsonEditorProps) {
  const [jsonString, setJsonString] = useState('')
  const [isValid, setIsValid] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formatted, setFormatted] = useState(false)

  useEffect(() => {
    try {
      const formatted = JSON.stringify(value || {}, null, 2)
      setJsonString(formatted)
      setIsValid(true)
      setError(null)
    } catch (err) {
      setError('Erro ao formatar JSON')
      setIsValid(false)
    }
  }, [value])

  const handleChange = (newValue: string) => {
    setJsonString(newValue)
    
    try {
      const parsed = JSON.parse(newValue)
      setIsValid(true)
      setError(null)
      onChange(parsed)
    } catch (err) {
      setIsValid(false)
      setError(err instanceof Error ? err.message : 'JSON inválido')
    }
  }

  const formatJson = () => {
    try {
      const parsed = JSON.parse(jsonString)
      const formatted = JSON.stringify(parsed, null, 2)
      setJsonString(formatted)
      setFormatted(true)
      setTimeout(() => setFormatted(false), 2000)
    } catch (err) {
      // Ignore formatting errors
    }
  }

  const resetToDefault = () => {
    if (schema?.default) {
      const defaultJson = JSON.stringify(schema.default, null, 2)
      setJsonString(defaultJson)
      onChange(schema.default)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={`json-${label}`} className="flex items-center space-x-2">
          <span>{label}</span>
          {isValid ? (
            <Badge variant="secondary" className="text-green-600 bg-green-50">
              <Check className="h-3 w-3 mr-1" />
              Válido
            </Badge>
          ) : (
            <Badge variant="destructive">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Inválido
            </Badge>
          )}
        </Label>
        
        <div className="flex items-center space-x-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={formatJson}
            disabled={!isValid}
          >
            {formatted ? (
              <Check className="h-3 w-3" />
            ) : (
              'Formatar'
            )}
          </Button>
          
          {schema?.default && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetToDefault}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Padrão
            </Button>
          )}
        </div>
      </div>

      <Textarea
        id={`json-${label}`}
        value={jsonString}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={`font-mono text-sm ${
          isValid ? 'border-green-200' : 'border-red-200'
        }`}
      />

      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {schema?.example && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            Ver exemplo
          </summary>
          <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
            {JSON.stringify(schema.example, null, 2)}
          </pre>
        </details>
      )}
    </div>
  )
}