import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSimpleUpload } from '@/hooks/useSimpleUpload'

export const SimpleStorageTest: React.FC = () => {
  const { uploads, uploadFile, clearUploads } = useSimpleUpload()

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      console.log('🚀 Starting simple upload test...')
      await uploadFile(file)
      console.log('✅ Upload completed successfully!')
    } catch (error) {
      console.error('❌ Upload failed:', error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Simple Storage Test</CardTitle>
        <p className="text-sm text-muted-foreground">
          Direct upload test with simple hook (no complex queue system)
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex space-x-2">
          <input
            type="file"
            accept="image/*,video/*"
            onChange={handleFileSelect}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          {uploads.length > 0 && (
            <Button onClick={clearUploads} variant="outline" size="sm">
              Clear
            </Button>
          )}
        </div>

        {uploads.length > 0 && (
          <div className="space-y-2">
            {uploads.map((upload) => (
              <div key={upload.id} className="p-3 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium truncate">{upload.file.name}</span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    upload.status === 'completed' ? 'bg-green-100 text-green-700' :
                    upload.status === 'failed' ? 'bg-red-100 text-red-700' :
                    upload.status === 'uploading' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {upload.status}
                  </span>
                </div>
                
                {upload.status === 'uploading' && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${upload.progress}%` }}
                    />
                  </div>
                )}
                
                {upload.error && (
                  <div className="text-xs text-red-600 mt-1">
                    {upload.error}
                  </div>
                )}
                
                {upload.result && (
                  <div className="text-xs text-green-600 mt-1">
                    <a href={upload.result.publicUrl} target="_blank" rel="noopener noreferrer" className="underline">
                      View uploaded file
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default SimpleStorageTest