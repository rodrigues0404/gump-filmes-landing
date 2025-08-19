import { useState, useCallback, useRef, useEffect } from 'react'
import { uploadFileToStorage } from '@/services/uploadService'

export interface QueuedFile extends File {
  id: string
  preview?: string
}

export interface UploadQueueItem {
  id: string
  file: QueuedFile
  projectId?: string
  type: 'video' | 'image' | 'thumbnail'
  progress: number
  status: 'queued' | 'uploading' | 'processing' | 'completed' | 'failed' | 'cancelled'
  error?: string
  startTime?: Date
  endTime?: Date
  retryCount: number
  uploadedBytes?: number
  totalBytes: number
  speed?: number
  estimatedTimeRemaining?: number
  result?: any
}

export interface UploadQueueOptions {
  maxConcurrentUploads?: number
  maxRetries?: number
  retryDelay?: number
  onUploadComplete?: (item: UploadQueueItem) => void
  onUploadError?: (item: UploadQueueItem, error: Error) => void
  onQueueComplete?: () => void
}

export const useSimpleUploadQueue = (options: UploadQueueOptions = {}) => {
  const {
    maxConcurrentUploads = 3,
    maxRetries = 3,
    retryDelay = 1000,
    onUploadComplete,
    onUploadError,
    onQueueComplete
  } = options

  const [queue, setQueue] = useState<UploadQueueItem[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const processingRef = useRef(false)

  // Process a single upload
  const processUpload = useCallback(async (item: UploadQueueItem) => {
    console.log('🎯 Processing upload for:', item.file.name)
    
    try {
      // Update status to uploading
      setQueue(prev => prev.map(queueItem => 
        queueItem.id === item.id 
          ? { ...queueItem, status: 'uploading' as const, startTime: new Date(), error: undefined }
          : queueItem
      ))

      const result = await uploadFileToStorage(item.file, {
        projectId: item.projectId,
        onProgress: (progress) => {
          setQueue(prev => prev.map(queueItem => 
            queueItem.id === item.id 
              ? { 
                  ...queueItem, 
                  progress: progress.percentage,
                  uploadedBytes: progress.loaded,
                  status: progress.percentage >= 100 ? 'processing' as const : 'uploading' as const
                }
              : queueItem
          ))
        }
      })
      
      console.log('✅ Upload completed for:', item.file.name)
      
      // Update status to completed
      setQueue(prev => prev.map(queueItem => 
        queueItem.id === item.id 
          ? { 
              ...queueItem, 
              status: 'completed' as const, 
              progress: 100,
              endTime: new Date(),
              result
            }
          : queueItem
      ))
      
      onUploadComplete?.(item)
      
    } catch (error) {
      console.error('❌ Upload failed for:', item.file.name, error)
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      if (item.retryCount < maxRetries) {
        // Schedule retry
        setQueue(prev => prev.map(queueItem => 
          queueItem.id === item.id 
            ? { 
                ...queueItem, 
                status: 'queued' as const,
                error: `Retrying... (${errorMessage})`,
                retryCount: item.retryCount + 1
              }
            : queueItem
        ))
      } else {
        // Mark as failed
        setQueue(prev => prev.map(queueItem => 
          queueItem.id === item.id 
            ? { 
                ...queueItem, 
                status: 'failed' as const,
                error: errorMessage,
                endTime: new Date()
              }
            : queueItem
        ))
        
        onUploadError?.(item, error instanceof Error ? error : new Error(errorMessage))
      }
    }
  }, [maxRetries, onUploadComplete, onUploadError])

  // Process the queue
  const processQueue = useCallback(async () => {
    if (processingRef.current) {
      console.log('⏸️ Already processing, skipping')
      return
    }
    
    processingRef.current = true
    setIsProcessing(true)
    
    try {
      // Get current queue state
      setQueue(currentQueue => {
        const queuedItems = currentQueue.filter(item => item.status === 'queued')
        
        console.log(`📋 Found ${queuedItems.length} queued items in queue of ${currentQueue.length}`)
        
        if (queuedItems.length === 0) {
          console.log('✅ No queued items')
          
          // Check if all uploads are complete
          const hasActiveUploads = currentQueue.some(item => 
            item.status === 'uploading' || item.status === 'processing'
          )
          
          if (!hasActiveUploads && currentQueue.length > 0) {
            console.log('🎉 All uploads completed')
            onQueueComplete?.()
          }
          
          return currentQueue
        }
        
        // Process up to maxConcurrentUploads items
        const itemsToProcess = queuedItems.slice(0, maxConcurrentUploads)
        
        console.log('🔄 Starting uploads for items:', itemsToProcess.map(i => i.file.name))
        
        // Process all items concurrently
        Promise.allSettled(
          itemsToProcess.map(item => processUpload(item))
        ).then(() => {
          console.log('✅ Batch processing completed')
          processingRef.current = false
          setIsProcessing(false)
          
          // Continue processing if there are more items
          setTimeout(() => processQueue(), 100)
        }).catch(error => {
          console.error('❌ Error in batch processing:', error)
          processingRef.current = false
          setIsProcessing(false)
        })
        
        return currentQueue
      })
      
    } catch (error) {
      console.error('❌ Error in processQueue:', error)
      processingRef.current = false
      setIsProcessing(false)
    }
  }, [maxConcurrentUploads, processUpload, onQueueComplete])

  // Add files to queue
  const addToQueue = useCallback((files: QueuedFile[], projectId?: string) => {
    console.log('🎯 addToQueue called with files:', files)
    
    const newItems: UploadQueueItem[] = files.map(file => {
      const fileType = file.type || 'unknown'
      const type = fileType.startsWith('video/') ? 'video' : 'image'
      
      return {
        id: file.id,
        file,
        projectId,
        type,
        progress: 0,
        status: 'queued' as const,
        retryCount: 0,
        totalBytes: file.size || 0
      }
    })

    setQueue(prev => {
      const newQueue = [...prev, ...newItems]
      console.log('📋 Updated queue:', newQueue)
      return newQueue
    })
    
    // Auto-start processing
    setTimeout(() => {
      console.log('🚀 Auto-triggering processQueue')
      processQueue()
    }, 100)
    
    return newItems
  }, [processQueue])

  // Remove item from queue
  const removeFromQueue = useCallback((itemId: string) => {
    setQueue(prev => prev.filter(item => item.id !== itemId))
  }, [])

  // Retry failed upload
  const retryUpload = useCallback((itemId: string) => {
    setQueue(prev => prev.map(item => 
      item.id === itemId 
        ? { ...item, status: 'queued' as const, error: undefined, progress: 0, retryCount: 0 }
        : item
    ))
    processQueue()
  }, [processQueue])

  // Clear completed uploads
  const clearCompleted = useCallback(() => {
    setQueue(prev => prev.filter(item => item.status !== 'completed'))
  }, [])

  // Clear all uploads
  const clearAll = useCallback(() => {
    setQueue([])
  }, [])

  // Get queue statistics
  const getQueueStats = useCallback(() => {
    const total = queue.length
    const completed = queue.filter(item => item.status === 'completed').length
    const failed = queue.filter(item => item.status === 'failed').length
    const uploading = queue.filter(item => item.status === 'uploading' || item.status === 'processing').length
    const queued = queue.filter(item => item.status === 'queued').length
    
    const totalBytes = queue.reduce((sum, item) => sum + item.totalBytes, 0)
    const uploadedBytes = queue.reduce((sum, item) => sum + (item.uploadedBytes || 0), 0)
    const overallProgress = totalBytes > 0 ? (uploadedBytes / totalBytes) * 100 : 0

    return {
      total,
      completed,
      failed,
      uploading,
      queued,
      totalBytes,
      uploadedBytes,
      overallProgress
    }
  }, [queue])

  return {
    queue,
    isProcessing,
    addToQueue,
    removeFromQueue,
    retryUpload,
    clearCompleted,
    clearAll,
    processQueue,
    getQueueStats
  }
}