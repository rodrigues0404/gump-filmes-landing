import { useState, useCallback } from 'react'
import { VideoProcessingService, VideoProcessingOptions, VideoProcessingResult, UploadProgress } from '@/services/videoProcessingService'

export interface VideoProcessingState {
  isProcessing: boolean
  currentFile: string | null
  progress: UploadProgress | null
  results: VideoProcessingResult[]
  errors: Array<{ file: string; error: string }>
}

export interface UseVideoProcessingOptions {
  onComplete?: (results: VideoProcessingResult[]) => void
  onError?: (file: string, error: string) => void
  onProgress?: (file: string, progress: UploadProgress) => void
}

export const useVideoProcessing = (options: UseVideoProcessingOptions = {}) => {
  const { onComplete, onError, onProgress } = options

  const [state, setState] = useState<VideoProcessingState>({
    isProcessing: false,
    currentFile: null,
    progress: null,
    results: [],
    errors: []
  })

  const processVideo = useCallback(async (
    file: File,
    processingOptions: VideoProcessingOptions = {}
  ) => {
    setState(prev => ({
      ...prev,
      isProcessing: true,
      currentFile: file.name,
      progress: null
    }))

    try {
      const service = new VideoProcessingService((progress) => {
        setState(prev => ({
          ...prev,
          progress
        }))
        onProgress?.(file.name, progress)
      })

      const result = await service.processAndUploadVideo(file, processingOptions)

      setState(prev => ({
        ...prev,
        results: [...prev.results, result],
        isProcessing: false,
        currentFile: null,
        progress: null
      }))

      return result
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      setState(prev => ({
        ...prev,
        errors: [...prev.errors, { file: file.name, error: errorMessage }],
        isProcessing: false,
        currentFile: null,
        progress: null
      }))

      onError?.(file.name, errorMessage)
      throw error
    }
  }, [onProgress, onError])

  const processMultipleVideos = useCallback(async (
    files: File[],
    processingOptions: VideoProcessingOptions = {}
  ) => {
    const results: VideoProcessingResult[] = []

    for (const file of files) {
      try {
        const result = await processVideo(file, processingOptions)
        results.push(result)
      } catch (error) {
        // Error is already handled in processVideo
        console.error(`Failed to process ${file.name}:`, error)
      }
    }

    onComplete?.(results)
    return results
  }, [processVideo, onComplete])

  const clearResults = useCallback(() => {
    setState(prev => ({
      ...prev,
      results: [],
      errors: []
    }))
  }, [])

  const clearErrors = useCallback(() => {
    setState(prev => ({
      ...prev,
      errors: []
    }))
  }, [])

  const retryFailedVideo = useCallback(async (
    fileName: string,
    file: File,
    processingOptions: VideoProcessingOptions = {}
  ) => {
    // Remove the error for this file
    setState(prev => ({
      ...prev,
      errors: prev.errors.filter(e => e.file !== fileName)
    }))

    // Retry processing
    return processVideo(file, processingOptions)
  }, [processVideo])

  return {
    // State
    ...state,
    
    // Actions
    processVideo,
    processMultipleVideos,
    clearResults,
    clearErrors,
    retryFailedVideo,
    
    // Computed values
    hasErrors: state.errors.length > 0,
    hasResults: state.results.length > 0,
    totalProcessed: state.results.length,
    totalErrors: state.errors.length,
    
    // Progress helpers
    getProgressPercentage: () => state.progress?.progress || 0,
    getCurrentStage: () => state.progress?.stage || null,
    getCurrentMessage: () => state.progress?.message || null
  }
}

export default useVideoProcessing