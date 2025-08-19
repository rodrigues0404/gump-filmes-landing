import { useState, useCallback, useRef } from 'react'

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
  speed?: number // bytes per second
  estimatedTimeRemaining?: number // seconds
}

export interface UploadQueueOptions {
  maxConcurrentUploads?: number
  maxRetries?: number
  retryDelay?: number // base delay in ms
  onUploadComplete?: (item: UploadQueueItem) => void
  onUploadError?: (item: UploadQueueItem, error: Error) => void
  onQueueComplete?: () => void
}

const DEFAULT_MAX_CONCURRENT = 3
const DEFAULT_MAX_RETRIES = 3
const DEFAULT_RETRY_DELAY = 1000

export const useUploadQueue = (options: UploadQueueOptions = {}) => {
  const {
    maxConcurrentUploads = DEFAULT_MAX_CONCURRENT,
    maxRetries = DEFAULT_MAX_RETRIES,
    retryDelay = DEFAULT_RETRY_DELAY,
    onUploadComplete,
    onUploadError,
    onQueueComplete
  } = options

  const [queue, setQueue] = useState<UploadQueueItem[]>([])
  const [activeUploads, setActiveUploads] = useState<Set<string>>(new Set())
  const [isProcessing, setIsProcessing] = useState(false)
  
  const abortControllers = useRef<Map<string, AbortController>>(new Map())
  const uploadTimers = useRef<Map<string, NodeJS.Timeout>>(new Map())
  const isProcessingRef = useRef(false)

  // Add files to queue
  const addToQueue = useCallback((files: QueuedFile[], projectId?: string) => {
    console.log('🎯 addToQueue called with files:', files)
    
    const newItems: UploadQueueItem[] = files.map(file => {
      console.log('📄 Processing file:', {
        name: file.name,
        type: file.type,
        size: file.size,
        id: file.id
      })
      
      // Defensive check for file.type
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

    setQueue(prev => [...prev, ...newItems])
    return newItems
  }, [])

  // Remove item from queue
  const removeFromQueue = useCallback((itemId: string) => {
    // Cancel upload if active
    const controller = abortControllers.current.get(itemId)
    if (controller) {
      controller.abort()
      abortControllers.current.delete(itemId)
    }

    // Clear timer
    const timer = uploadTimers.current.get(itemId)
    if (timer) {
      clearTimeout(timer)
      uploadTimers.current.delete(itemId)
    }

    setQueue(prev => prev.filter(item => item.id !== itemId))
    setActiveUploads(prev => {
      const newSet = new Set(prev)
      newSet.delete(itemId)
      return newSet
    })
  }, [])

  // Update queue item
  const updateQueueItem = useCallback((itemId: string, updates: Partial<UploadQueueItem>) => {
    setQueue(prev => prev.map(item => 
      item.id === itemId ? { ...item, ...updates } : item
    ))
  }, [])

  // Calculate exponential backoff delay
  const getRetryDelay = useCallback((retryCount: number) => {
    return retryDelay * Math.pow(2, retryCount) + Math.random() * 1000
  }, [retryDelay])

  // Real upload using Supabase Storage
  const realUpload = useCallback(async (item: UploadQueueItem): Promise<void> => {
    console.log('🚀 realUpload started for:', item.file.name)
    
    const controller = new AbortController()
    abortControllers.current.set(item.id, controller)

    try {
      // Import upload service dynamically to avoid circular dependencies
      const { uploadFileToStorage } = await import('@/services/uploadService')
      
      const startTime = Date.now()
      let lastProgressTime = startTime
      let lastUploadedBytes = 0

      // Upload file with progress tracking
      const result = await uploadFileToStorage(item.file, {
        projectId: item.projectId,
        signal: controller.signal,
        onProgress: (progress) => {
          if (controller.signal.aborted) return
          
          const currentTime = Date.now()
          const timeDiff = (currentTime - lastProgressTime) / 1000
          const bytesDiff = progress.loaded - lastUploadedBytes
          const speed = timeDiff > 0 ? bytesDiff / timeDiff : 0
          const remainingBytes = item.totalBytes - progress.loaded
          const estimatedTimeRemaining = speed > 0 ? remainingBytes / speed : 0

          updateQueueItem(item.id, {
            progress: progress.percentage,
            uploadedBytes: progress.loaded,
            speed,
            estimatedTimeRemaining,
            status: progress.percentage >= 100 ? 'processing' : 'uploading'
          })

          lastProgressTime = currentTime
          lastUploadedBytes = progress.loaded
        }
      })
      
      console.log('✅ Upload completed:', result)
      
      // Mark as completed
      updateQueueItem(item.id, {
        status: 'completed',
        endTime: new Date(),
        progress: 100
      })
      
      abortControllers.current.delete(item.id)
      
    } catch (error) {
      abortControllers.current.delete(item.id)
      throw error
    }
  }, [updateQueueItem])

  // Process upload for a single item
  const processUpload = useCallback(async (item: UploadQueueItem) => {
    console.log('🎯 processUpload called for:', item.file.name)
    
    try {
      console.log('📤 Starting upload for:', item.file.name)
      updateQueueItem(item.id, {
        status: 'uploading',
        startTime: new Date(),
        error: undefined
      })

      console.log('⏳ Starting real upload for:', item.file.name)
      await realUpload(item)
      console.log('✅ Upload completed for:', item.file.name)
      onUploadComplete?.(item)
    } catch (error) {
      console.error('❌ Error in processUpload:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      if (item.retryCount < maxRetries) {
        // Schedule retry with exponential backoff
        const delay = getRetryDelay(item.retryCount)
        
        updateQueueItem(item.id, {
          status: 'queued',
          error: `Retrying in ${Math.ceil(delay / 1000)}s... (${errorMessage})`,
          retryCount: item.retryCount + 1
        })

        const timer = setTimeout(() => {
          uploadTimers.current.delete(item.id)
          // Don't call processQueue directly to avoid circular dependency
          setIsProcessing(false)
        }, delay)
        
        uploadTimers.current.set(item.id, timer)
      } else {
        updateQueueItem(item.id, {
          status: 'failed',
          error: errorMessage,
          endTime: new Date()
        })
        onUploadError?.(item, error instanceof Error ? error : new Error(errorMessage))
      }
    } finally {
      // Remove from active uploads
      setActiveUploads(prev => {
        const newSet = new Set(prev)
        newSet.delete(item.id)
        return newSet
      })
      
      // Check if we should trigger completion
      setTimeout(() => {
        setQueue(currentQueue => {
          setActiveUploads(currentActiveUploads => {
            const hasQueuedItems = currentQueue.some(queueItem => queueItem.status === 'queued')
            const hasActiveUploads = currentActiveUploads.size > 0
            
            if (!hasQueuedItems && !hasActiveUploads && currentQueue.length > 0) {
              console.log('🎉 All uploads completed')
              onQueueComplete?.()
            }
            
            return currentActiveUploads
          })
          return currentQueue
        })
      }, 100)
    }
  }, [realUpload, updateQueueItem, maxRetries, getRetryDelay, onUploadComplete, onUploadError, onQueueComplete])

  // Process the upload queue
  const processQueue = useCallback(async () => {
    console.log('🚀 processQueue called')
    
    // Prevent concurrent processing
    if (isProcessingRef.current) {
      console.log('⏸️ Already processing, skipping')
      return
    }
    
    isProcessingRef.current = true
    setIsProcessing(true)
    
    try {
      // Get current state snapshot
      const currentQueue = queue
      const currentActiveUploads = activeUploads
      
      console.log('📊 Current queue:', currentQueue)
      console.log('⚡ Active uploads:', currentActiveUploads)
      
      // Get items that can be processed
      const queuedItems = currentQueue.filter(item => 
        item.status === 'queued' && !currentActiveUploads.has(item.id)
      )

      console.log('📋 Queued items:', queuedItems)

      if (queuedItems.length === 0) {
        console.log('✅ No queued items, nothing to process')
        return
      }

      if (currentActiveUploads.size >= maxConcurrentUploads) {
        console.log('🚫 Max concurrent uploads reached, waiting')
        return
      }

      // Start processing items up to the concurrent limit
      const availableSlots = maxConcurrentUploads - currentActiveUploads.size
      const itemsToProcess = queuedItems.slice(0, availableSlots)
      
      console.log(`▶️ Starting ${itemsToProcess.length} uploads`)
      
      // Update active uploads
      const newActiveUploads = new Set([...currentActiveUploads])
      itemsToProcess.forEach(item => {
        newActiveUploads.add(item.id)
        console.log('🎯 Starting upload for:', item.file.name)
      })
      
      setActiveUploads(newActiveUploads)
      
      // Process uploads asynchronously
      itemsToProcess.forEach(item => {
        processUpload(item).catch(error => {
          console.error('❌ Error in processUpload:', error)
        })
      })
      
    } catch (error) {
      console.error('❌ Error in processQueue:', error)
    } finally {
      isProcessingRef.current = false
      setIsProcessing(false)
    }
  }, [queue, activeUploads, maxConcurrentUploads, processUpload])

  // Retry failed upload
  const retryUpload = useCallback((itemId: string) => {
    updateQueueItem(itemId, {
      status: 'queued',
      error: undefined,
      progress: 0,
      retryCount: 0
    })
    processQueue()
  }, [updateQueueItem, processQueue])

  // Retry all failed uploads
  const retryAllFailed = useCallback(() => {
    setQueue(prev => prev.map(item => 
      item.status === 'failed' 
        ? { ...item, status: 'queued', error: undefined, progress: 0, retryCount: 0 }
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
    // Cancel all active uploads
    abortControllers.current.forEach(controller => controller.abort())
    abortControllers.current.clear()
    
    // Clear all timers
    uploadTimers.current.forEach(timer => clearTimeout(timer))
    uploadTimers.current.clear()
    
    setQueue([])
    setActiveUploads(new Set())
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
    activeUploads,
    isProcessing,
    addToQueue,
    removeFromQueue,
    retryUpload,
    retryAllFailed,
    clearCompleted,
    clearAll,
    processQueue,
    getQueueStats
  }
}