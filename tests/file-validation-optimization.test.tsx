import { describe, it, expect, vi } from 'vitest'
import { FileValidator, validateFile } from '@/lib/fileValidation'
import { FileOptimizer, optimizeFile } from '@/lib/fileOptimization'

// Mock DOM APIs
global.URL.createObjectURL = vi.fn(() => 'mock-url')
global.URL.revokeObjectURL = vi.fn()

// Mock Image constructor
global.Image = class MockImage {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src: string = ''
  naturalWidth: number = 1920
  naturalHeight: number = 1080

  constructor() {
    setTimeout(() => {
      if (this.onload) this.onload()
    }, 0)
  }
} as any

// Mock HTMLVideoElement
global.HTMLVideoElement = class MockVideo {
  onloadedmetadata: (() => void) | null = null
  onerror: (() => void) | null = null
  src: string = ''
  videoWidth: number = 1920
  videoHeight: number = 1080
  duration: number = 60
  currentTime: number = 0
  preload: string = ''

  constructor() {
    setTimeout(() => {
      if (this.onloadedmetadata) this.onloadedmetadata()
    }, 0)
  }

  addEventListener(event: string, handler: () => void) {
    if (event === 'seeked') {
      setTimeout(handler, 0)
    }
  }

  removeEventListener() {}
} as any

// Mock Canvas
global.HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
  drawImage: vi.fn(),
}))

global.HTMLCanvasElement.prototype.toBlob = vi.fn((callback) => {
  const mockBlob = new Blob(['mock'], { type: 'image/jpeg' })
  callback(mockBlob)
})

describe('FileValidator', () => {
  it('should validate file size correctly', async () => {
    const validator = new FileValidator({ maxFileSize: 1024 * 1024 }) // 1MB
    
    const smallFile = new File(['small'], 'small.jpg', { type: 'image/jpeg' })
    const largeFile = new File([new ArrayBuffer(2 * 1024 * 1024)], 'large.jpg', { type: 'image/jpeg' })
    
    const smallResult = await validator.validateFile(smallFile)
    const largeResult = await validator.validateFile(largeFile)
    
    expect(smallResult.isValid).toBe(true)
    expect(largeResult.isValid).toBe(false)
    expect(largeResult.errors).toHaveLength(1)
    expect(largeResult.errors[0].code).toBe('FILE_TOO_LARGE')
  })

  it('should validate file types correctly', async () => {
    const validator = new FileValidator({ 
      allowedTypes: ['image/jpeg', 'image/png'],
      allowedExtensions: ['.jpg', '.jpeg', '.png']
    })
    
    const validFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
    const invalidFile = new File(['test'], 'test.txt', { type: 'text/plain' })
    
    const validResult = await validator.validateFile(validFile)
    const invalidResult = await validator.validateFile(invalidFile)
    
    expect(validResult.isValid).toBe(true)
    expect(invalidResult.isValid).toBe(false)
    expect(invalidResult.errors.some(e => e.code === 'INVALID_FILE_TYPE')).toBe(true)
  })

  it('should detect empty files', async () => {
    const validator = new FileValidator()
    const emptyFile = new File([], 'empty.jpg', { type: 'image/jpeg' })
    
    const result = await validator.validateFile(emptyFile)
    
    expect(result.isValid).toBe(false)
    expect(result.errors.some(e => e.code === 'FILE_EMPTY')).toBe(true)
  })

  it('should validate image dimensions', async () => {
    const validator = new FileValidator({
      minResolution: { width: 800, height: 600 },
      maxResolution: { width: 4000, height: 3000 }
    })
    
    const imageFile = new File(['image'], 'test.jpg', { type: 'image/jpeg' })
    const result = await validator.validateFile(imageFile)
    
    // Should pass validation with mock dimensions (1920x1080)
    expect(result.isValid).toBe(true)
  })
})

describe('FileOptimizer', () => {
  it('should generate image thumbnails', async () => {
    const optimizer = new FileOptimizer()
    const imageFile = new File(['image'], 'test.jpg', { type: 'image/jpeg' })
    
    const thumbnail = await optimizer.generateImageThumbnail(imageFile, {
      width: 300,
      height: 300
    })
    
    expect(thumbnail).not.toBeNull()
    expect(thumbnail?.name).toContain('thumb_')
    expect(thumbnail?.type).toBe('image/jpeg')
  })

  it('should optimize images', async () => {
    const optimizer = new FileOptimizer()
    const imageFile = new File(['image'], 'test.jpg', { type: 'image/jpeg' })
    
    const result = await optimizer.optimizeImage(imageFile, {
      quality: 0.8,
      maxWidth: 1920,
      maxHeight: 1080
    })
    
    expect(result.originalFile).toBe(imageFile)
    expect(result.optimizedFile).toBeDefined()
    expect(result.thumbnail).toBeDefined()
    expect(result.metadata.originalSize).toBe(imageFile.size)
    expect(result.metadata.dimensions).toEqual({ width: 1920, height: 1080 })
  })

  it('should extract video posters', async () => {
    const optimizer = new FileOptimizer()
    const videoFile = new File(['video'], 'test.mp4', { type: 'video/mp4' })
    
    const poster = await optimizer.extractVideoPoster(videoFile, 1)
    
    expect(poster).not.toBeNull()
    expect(poster?.name).toContain('poster_')
    expect(poster?.type).toBe('image/jpeg')
  })

  it('should compress videos', async () => {
    const optimizer = new FileOptimizer()
    const videoFile = new File([new ArrayBuffer(10 * 1024 * 1024)], 'test.mp4', { type: 'video/mp4' })
    
    const result = await optimizer.compressVideo(videoFile, {
      quality: 23,
      targetBitrate: 2000000,
      extractPoster: true
    })
    
    expect(result.originalFile).toBe(videoFile)
    expect(result.optimizedFile).toBeDefined()
    expect(result.poster).toBeDefined()
    expect(result.metadata.originalSize).toBe(videoFile.size)
    expect(result.metadata.compressionRatio).toBeGreaterThan(1)
  })

  it('should handle optimization errors gracefully', async () => {
    const optimizer = new FileOptimizer()
    const invalidFile = new File(['invalid'], 'test.txt', { type: 'text/plain' })
    
    const result = await optimizer.optimizeFile(invalidFile)
    
    expect(result.error).toBeDefined()
    expect(result.optimizedFile).toBeUndefined()
  })
})

describe('Convenience Functions', () => {
  it('should validate files using convenience function', async () => {
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
    
    const result = await validateFile(file, {
      maxFileSize: 1024 * 1024,
      allowedTypes: ['image/jpeg']
    })
    
    expect(result.isValid).toBe(true)
  })

  it('should optimize files using convenience function', async () => {
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
    
    const result = await optimizeFile(file, {
      quality: 0.8,
      maxWidth: 1920
    })
    
    expect(result.originalFile).toBe(file)
    expect(result.optimizedFile).toBeDefined()
  })
})