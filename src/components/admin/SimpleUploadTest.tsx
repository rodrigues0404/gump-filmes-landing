import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileDropzone } from './FileDropzone'
import { UploadFile } from '@/hooks/useFileUpload'

export const SimpleUploadTest: React.FC = () => {
  const [uploadedFiles, setUploadedFiles] = useState<UploadFile[]>([])
  const [errors, setErrors] = useState<string[]>([])

  const handleUploadComplete = (files: UploadFile[]) => {
    console.log('📁 Arquivos recebidos no SimpleUploadTest:', files)
    console.log('📊 Número de arquivos:', files.length)
    files.forEach((file, index) => {
      console.log(`📄 Arquivo ${index + 1}:`, {
        name: file.name,
        size: file.size,
        type: file.type,
        id: file.id
      })
    })
    setUploadedFiles(prev => [...prev, ...files])
  }

  const handleValidationError = (validationErrors: any[]) => {
    console.log('❌ Erros de validação:', validationErrors)
    const errorMessages = validationErrors.map(error => 
      `${error.file.name}: ${error.message}`
    )
    setErrors(errorMessages)
  }

  const clearFiles = () => {
    setUploadedFiles([])
    setErrors([])
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Teste Simples de Upload</CardTitle>
            {uploadedFiles.length > 0 && (
              <Button onClick={clearFiles} variant="outline" size="sm">
                Limpar Tudo
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <FileDropzone
            acceptedTypes="all"
            maxFiles={5}
            maxFileSize={50 * 1024 * 1024} // 50MB
            onUploadComplete={handleUploadComplete}
            onValidationError={handleValidationError}
          />
        </CardContent>
      </Card>

      {/* Erros de Validação */}
      {errors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Erros de Validação</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {errors.map((error, index) => (
                <div key={index} className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                  {error}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Arquivos Carregados */}
      {uploadedFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Arquivos Carregados ({uploadedFiles.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {uploadedFiles.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    {file.preview && (
                      <img 
                        src={file.preview} 
                        alt={file.name}
                        className="w-12 h-12 object-cover rounded"
                        onLoad={() => URL.revokeObjectURL(file.preview!)}
                      />
                    )}
                    <div>
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(file.size)} • {file.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="default">
                      {file.type.startsWith('image/') ? 'Imagem' : 
                       file.type.startsWith('video/') ? 'Vídeo' : 'Arquivo'}
                    </Badge>
                    {file.validationResult && (
                      <Badge variant={file.validationResult.isValid ? "default" : "destructive"}>
                        {file.validationResult.isValid ? 'Válido' : 'Inválido'}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instruções */}
      <Card>
        <CardHeader>
          <CardTitle>Como Testar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div>
              <strong>✅ Teste com arquivos válidos:</strong>
              <ul className="list-disc list-inside ml-4 mt-1 text-muted-foreground">
                <li>Imagens: .jpg, .jpeg, .png, .webp</li>
                <li>Vídeos: .mp4, .mov, .avi, .mkv</li>
                <li>Tamanho máximo: 50MB por arquivo</li>
              </ul>
            </div>
            
            <div>
              <strong>❌ Teste com arquivos inválidos:</strong>
              <ul className="list-disc list-inside ml-4 mt-1 text-muted-foreground">
                <li>Arquivos muito grandes (&gt;50MB)</li>
                <li>Tipos não suportados (.txt, .pdf, .doc)</li>
                <li>Mais de 5 arquivos de uma vez</li>
              </ul>
            </div>

            <div>
              <strong>🔍 Monitore o console:</strong>
              <p className="ml-4 mt-1 text-muted-foreground">
                Abra o DevTools (F12) para ver logs detalhados dos uploads e validações
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default SimpleUploadTest