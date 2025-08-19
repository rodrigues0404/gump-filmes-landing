import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase, STORAGE_BUCKET } from '@/lib/supabase'

export const DirectUploadTest: React.FC = () => {
  const [isUploading, setIsUploading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    setResult(null)
    setError(null)

    try {
      console.log('🚀 Starting direct upload test...')
      console.log('📁 File:', file.name, file.size, file.type)
      console.log('🪣 Bucket:', STORAGE_BUCKET)
      
      // Generate unique filename
      const timestamp = Date.now()
      const randomId = Math.random().toString(36).substr(2, 9)
      const extension = file.name.split('.').pop()
      const filename = `test-${timestamp}-${randomId}.${extension}`
      const uploadPath = `uploads/${filename}`
      
      console.log('📤 Upload path:', uploadPath)
      
      // Direct upload to Supabase Storage
      const { data, error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(uploadPath, file, {
          upsert: false,
        })
      
      if (uploadError) {
        console.error('❌ Upload error:', uploadError)
        throw new Error(`Upload failed: ${uploadError.message}`)
      }
      
      if (!data) {
        throw new Error('Upload failed: No data returned')
      }
      
      console.log('✅ Upload successful:', data)
      
      // Get public URL
      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(uploadPath)
      
      console.log('🔗 Public URL:', urlData.publicUrl)
      
      setResult(`Upload successful! Path: ${data.path}, URL: ${urlData.publicUrl}`)
      
    } catch (err) {
      console.error('❌ Direct upload failed:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Direct Upload Test</CardTitle>
        <p className="text-sm text-muted-foreground">
          Direct upload to Supabase Storage without any wrappers
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <input
            type="file"
            accept="image/*,video/*"
            onChange={handleFileSelect}
            disabled={isUploading}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        {isUploading && (
          <div className="text-blue-600">
            Uploading directly to Supabase...
          </div>
        )}

        {result && (
          <div className="p-3 bg-green-50 border border-green-200 rounded text-green-700 text-sm">
            {result}
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            Error: {error}
          </div>
        )}
        
        <div className="text-xs text-gray-500">
          <p><strong>Debug Info:</strong></p>
          <p>Bucket: {STORAGE_BUCKET}</p>
          <p>Supabase URL: {import.meta.env.VITE_SUPABASE_URL}</p>
          <p>Has Anon Key: {import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Yes' : 'No'}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default DirectUploadTest