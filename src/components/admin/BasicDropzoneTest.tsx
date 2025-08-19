import React, { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const BasicDropzoneTest: React.FC = () => {
  const [files, setFiles] = useState<File[]>([])

  const onDrop = (acceptedFiles: File[], rejectedFiles: any[]) => {
    console.log('🎯 BasicDropzoneTest - onDrop called')
    console.log('✅ Accepted files:', acceptedFiles)
    console.log('❌ Rejected files:', rejectedFiles)
    
    if (acceptedFiles.length > 0) {
      setFiles(prev => [...prev, ...acceptedFiles])
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.webp'],
      'video/*': ['.mp4', '.mov', '.avi', '.mkv']
    },
    maxFiles: 5,
    maxSize: 50 * 1024 * 1024 // 50MB
  })

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Teste Básico do Dropzone (react-dropzone direto)</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${
              isDragActive 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getInputProps()} />
            <div className="space-y-2">
              <p className="text-lg font-medium">
                {isDragActive 
                  ? 'Solte os arquivos aqui...' 
                  : 'Arraste arquivos aqui ou clique para selecionar'
                }
              </p>
              <p className="text-sm text-gray-500">
                Suporta imagens e vídeos • Máximo 5 arquivos • Até 50MB cada
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Arquivos Carregados ({files.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {files.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(file.size)} • {file.type}
                    </p>
                  </div>
                  <div className="text-sm text-gray-400">
                    #{index + 1}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Debug Info</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm space-y-2">
            <p><strong>Total de arquivos:</strong> {files.length}</p>
            <p><strong>Drag ativo:</strong> {isDragActive ? 'Sim' : 'Não'}</p>
            <p><strong>Console:</strong> Abra o DevTools (F12) para ver logs detalhados</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default BasicDropzoneTest