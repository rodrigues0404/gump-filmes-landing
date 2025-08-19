import { useState, useCallback } from 'react'
import { uploadFileToStorage } from '@/services/uploadService'

export interface SimpleUploadItem {
  id: string
  file: File
  status: 'pending' | 'uploading' | 'completed' | 'failed'
  progress: number
  error?: string
  result?: any
}

export const useSimpleUpload = () => {
  const [uploads, setUploads] = useState<SimpleUploadItem[]>([])

  const uploadFile = useCallback(async (file: File) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    // Add to uploads list
    const newUpload: SimpleUploadItem = {
      id,
      file,
      status: 'pending',
      progress: 0
    }
    
    setUploads(prev => [...prev, newUpload])
    
    try {
      // Update status to uploading
      setUploads(prev => prev.map(upload => 
        upload.id === id 
          ? { ...upload, status: 'uploading' as const }
          : upload
      ))
      
      console.log('🚀 Starting simple upload for:', file.name)
      
      const result = await uploadFileToStorage(file, {
        onProgress: (progress) => {
          setUploads(prev => prev.map(upload => 
            upload.id === id 
              ? { ...upload, progress: progress.percentage }
              : upload
          ))
        }
      })
      
      console.log('✅ Simple upload completed:', result)
      
      // Update status to completed
      setUploads(prev => prev.map(upload => 
        upload.id === id 
          ? { ...upload, status: 'completed' as const, progress: 100, result }
          : upload
      ))
      
      return result
      
    } catch (error) {
      console.error('❌ Simple upload failed:', error)
      
      // Update status to failed
      setUploads(prev => prev.map(upload => 
        upload.id === id 
          ? { 
              ...upload, 
              status: 'failed' as const, 
              error: error instanceof Error ? error.message : 'Unknown error'
            }
          : upload
      ))
      
      throw error
    }
  }, [])

  const clearUploads = useCallback(() => {
    setUploads([])
  }, [])

  return {
    uploads,
    uploadFile,
    clearUploads
  }
}