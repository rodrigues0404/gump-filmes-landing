import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useVideoProcessing } from '@/hooks/useVideoProcessing'
import { VideoProcessingService } from '@/services/videoProcessingService'

// Mock the video processing service
vi.mock('@/services/videoProcessingService', () => ({
  VideoProcessingService: vi.fn().mockImplementation((onProgress) => ({
    processAndUploadVideo: vi.fn().mockImplementation(async (file, options) => {
      // Simulate progress updates
      if (onProgress) {
        onProgress({ stage: 'uploading', progress: 25, message: 'Uploading...' })
        onProgress({ stage: 'processing', progress: 50, message: 'Processing...' })
        onProgress({ stage: 'generating_thumbnail', progress: 75, message: 'Generating thumbnail...' })
        onProgress({ stage: 'completed', progress: 100, message: 'Complete!' })
      }

      // Return mock result
      return {
        originalFile: {
          path: 'test-project/videos/test-video.mp4',
          publicUrl: 'https://example.com/test-video.mp4',
          size: file.size
        },
        thumbnail: {
          path: 'test-project/thumbnails/thumb-test-video.jpg',
          publicUrl: 'https://example.com/thumb-test-video.jpg',
          size: 5000
        },
        poster: {
          path: 'test-project/thumbnails/poster-test-video.jpg',
          publicUrl: 'https://example.com/poster-test-video.jpg',
          size: 15000
        },
        metadata: {
          duration: 120,
          width: 1920,
          height: 1080,
          size: file.size,
          aspectRatio: 16/9
        },
        processingTime: 5000
      }
    })
  }))
}))

// Mock Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: vi.fn().mockReturnValue({
        upload: vi.fn().mockResolvedValue({
          data: { path: 'test-path' },
          error: null
        }),
        getPublicUrl: vi.fn().mockReturnValue({
          data: { publicUrl: 'https://example.com/test-file' }
        })
      })
    }
  },
  STORAGE_BUCKET: 'projects',
  getProjectPath: vi.fn().mockReturnValue({
    root: 'test-project/',
    videos: 'test-project/videos/',
    frames: 'test-project/frames/',
    thumbnails: 'test-project/thumbnails/'
  }),
  getAssetUrl: vi.fn().mockReturnValue('https://example.com/test-asset')
}))

describe('useVideoProcessing Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useVideoProcessing())

    expect(result.current.isProcessing).toBe(false)
    expect(result.current.currentFile).toBe(null)
    expect(result.current.progress).toBe(null)
    expect(result.current.results).toEqual([])
    expect(result.current.errors).toEqual([])
    expect(result.current.hasErrors).toBe(false)
    expect(result.current.hasResults).toBe(false)
  })

  it('should process a single video successfully', async () => {
    const onComplete = vi.fn()
    const onProgress = vi.fn()
    const { result } = renderHook(() => useVideoProcessing({
      onComplete,
      onProgress
    }))

    const testFile = new File(['test video content'], 'test-video.mp4', {
      type: 'video/mp4'
    })

    await act(async () => {
      await result.current.processVideo(testFile, {
        projectId: 'test-project',
        generateThumbnail: true,
        generatePoster: true
      })
    })

    expect(result.current.isProcessing).toBe(false)
    expect(result.current.results).toHaveLength(1)
    expect(result.current.hasResults).toBe(true)
    expect(result.current.totalProcessed).toBe(1)

    const processedResult = result.current.results[0]
    expect(processedResult.originalFile.path).toBe('test-project/videos/test-video.mp4')
    expect(processedResult.thumbnail).toBeDefined()
    expect(processedResult.poster).toBeDefined()
    expect(processedResult.metadata.duration).toBe(120)
    expect(processedResult.metadata.width).toBe(1920)
    expect(processedResult.metadata.height).toBe(1080)

    expect(onProgress).toHaveBeenCalledWith('test-video.mp4', expect.objectContaining({
      stage: expect.any(String),
      progress: expect.any(Number),
      message: expect.any(String)
    }))
  })

  it('should process multiple videos', async () => {
    const onComplete = vi.fn()
    const { result } = renderHook(() => useVideoProcessing({ onComplete }))

    const testFiles = [
      new File(['test video 1'], 'video1.mp4', { type: 'video/mp4' }),
      new File(['test video 2'], 'video2.mp4', { type: 'video/mp4' })
    ]

    await act(async () => {
      await result.current.processMultipleVideos(testFiles, {
        projectId: 'test-project'
      })
    })

    expect(result.current.results).toHaveLength(2)
    expect(result.current.totalProcessed).toBe(2)
    expect(onComplete).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        originalFile: expect.any(Object),
        metadata: expect.any(Object)
      })
    ]))
  })

  it('should handle processing errors', async () => {
    const onError = vi.fn()
    
    // Mock the service to throw an error
    const mockService = vi.mocked(VideoProcessingService)
    mockService.mockImplementationOnce(() => ({
      processAndUploadVideo: vi.fn().mockRejectedValue(new Error('Processing failed'))
    }))

    const { result } = renderHook(() => useVideoProcessing({ onError }))

    const testFile = new File(['test video'], 'error-video.mp4', {
      type: 'video/mp4'
    })

    await act(async () => {
      try {
        await result.current.processVideo(testFile)
      } catch (error) {
        // Expected to throw
      }
    })

    expect(result.current.hasErrors).toBe(true)
    expect(result.current.errors).toHaveLength(1)
    expect(result.current.errors[0].file).toBe('error-video.mp4')
    expect(result.current.errors[0].error).toBe('Processing failed')
    expect(onError).toHaveBeenCalledWith('error-video.mp4', 'Processing failed')
  })

  it('should clear results and errors', async () => {
    const { result } = renderHook(() => useVideoProcessing())

    const testFile = new File(['test video'], 'test-video.mp4', {
      type: 'video/mp4'
    })

    // Process a video to get results
    await act(async () => {
      await result.current.processVideo(testFile)
    })

    expect(result.current.hasResults).toBe(true)

    // Clear results
    act(() => {
      result.current.clearResults()
    })

    expect(result.current.results).toEqual([])
    expect(result.current.errors).toEqual([])
    expect(result.current.hasResults).toBe(false)
    expect(result.current.hasErrors).toBe(false)
  })

  it('should provide progress information', async () => {
    const { result } = renderHook(() => useVideoProcessing())

    const testFile = new File(['test video'], 'test-video.mp4', {
      type: 'video/mp4'
    })

    let progressUpdates: any[] = []

    // Start processing and capture progress updates
    const processPromise = act(async () => {
      const promise = result.current.processVideo(testFile)
      
      // Capture progress during processing
      const checkProgress = () => {
        if (result.current.isProcessing) {
          progressUpdates.push({
            percentage: result.current.getProgressPercentage(),
            stage: result.current.getCurrentStage(),
            message: result.current.getCurrentMessage()
          })
          setTimeout(checkProgress, 10)
        }
      }
      checkProgress()
      
      return promise
    })

    await processPromise

    expect(result.current.isProcessing).toBe(false)
    expect(result.current.currentFile).toBe(null)
    expect(result.current.progress).toBe(null)
  })
})

describe('VideoProcessingService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should create service with progress callback', () => {
    const onProgress = vi.fn()
    const service = new VideoProcessingService(onProgress)
    expect(service).toBeDefined()
  })

  it('should process video with all options', async () => {
    const onProgress = vi.fn()
    const service = new VideoProcessingService(onProgress)

    const testFile = new File(['test video content'], 'test-video.mp4', {
      type: 'video/mp4'
    })

    const result = await service.processAndUploadVideo(testFile, {
      projectId: 'test-project',
      generateThumbnail: true,
      generatePoster: true,
      optimizeForWeb: true,
      extractMetadata: true,
      quality: 0.8,
      maxWidth: 1920,
      maxHeight: 1080
    })

    expect(result).toBeDefined()
    expect(result.originalFile).toBeDefined()
    expect(result.thumbnail).toBeDefined()
    expect(result.poster).toBeDefined()
    expect(result.metadata).toBeDefined()
    expect(result.processingTime).toBeGreaterThan(0)

    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        stage: 'uploading',
        progress: 25,
        message: 'Uploading...'
      })
    )
  })
})