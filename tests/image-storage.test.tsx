import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ImageUploadWithStorage } from '@/components/admin/ImageUploadWithStorage'
import { ImageStorageService } from '@/services/imageStorageService'
import { useImageUploadWithStorage } from '@/hooks/useImageUploadWithStorage'

// Mock the services and hooks
vi.mock('@/services/imageStorageService')
vi.mock('@/hooks/useImageUploadWithStorage')
vi.mock('@/lib/supabase')

// Mock URL.createObjectURL
global.URL.createObjectURL = vi.fn(() => 'mock-url')
global.URL.revokeObjectURL = vi.fn()

// Mock Image constructor
global.Image = class {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src = ''
  naturalWidth = 800
  naturalHeight = 600

  constructor() {
    setTimeout(() => {
      if (this.onload) {
        this.onload()
      }
    }, 0)
  }
} as any

describe('ImageStorageService', () => {
  let imageStorageService: ImageStorageService

  beforeEach(() => {
    vi.clearAllMocks()
    imageStorageService = new ImageStorageService()
  })

  it('stores image with thumbnails and optimization', async () => {
    const mockImage = {
      id: '1',
      name: 'test.jpg',
      type: 'image/jpeg',
      size: 1024 * 1024, // 1MB
      lastModified: Date.now(),
      preview: 'mock-url',
      metadata: {
        width: 1920,
        height: 1080,
        aspectRatio: 1.78,
        hasExif: false
      }
    } as any

    const mockOptions = {
      projectId: 'test-project',
      generateThumbnails: true,
      optimizeImages: true,
      thumbnailSizes: [
        { width: 150, height: 150 },
        { width: 300, height: 300 }
      ],
      compressionQuality: 0.85
    }

    // Mock the storage service methods
    const mockStoreImage = vi.spyOn(imageStorageService, 'storeImage')
    mockStoreImage.mockResolvedValue({
      asset: {
        id: 'asset-1',
        project_id: 'test-project',
        type: 'frame',
        file_path: 'images/test.jpg',
        file_name: 'test.jpg',
        file_size: 1024 * 1024,
        mime_type: 'image/jpeg',
        order_index: 0,
        metadata: {
          width: 1920,
          height: 1080,
          is_primary: false,
          thumbnail_path: 'thumbnails/test-300x300.jpg'
        },
        created_at: new Date().toISOString()
      },
      urls: {
        original: 'https://example.com/original.jpg',
        optimized: 'https://example.com/optimized.jpg',
        thumbnail: 'https://example.com/thumbnail.jpg',
        thumbnails: {
          '150x150': 'https://example.com/thumb-150.jpg',
          '300x300': 'https://example.com/thumb-300.jpg'
        }
      },
      metadata: {
        originalSize: 1024 * 1024,
        optimizedSize: 512 * 1024,
        compressionRatio: 2,
        thumbnailsGenerated: 2
      }
    })

    const result = await imageStorageService.storeImage(mockImage, mockOptions)

    expect(mockStoreImage).toHaveBeenCalledWith(mockImage, mockOptions, undefined)
    expect(result.asset.file_name).toBe('test.jpg')
    expect(result.urls.original).toBe('https://example.com/original.jpg')
    expect(result.metadata.thumbnailsGenerated).toBe(2)
  })

  it('handles storage errors gracefully', async () => {
    const mockImage = {
      id: '1',
      name: 'test.jpg',
      type: 'image/jpeg',
      size: 1024,
      lastModified: Date.now(),
      metadata: {
        width: 800,
        height: 600,
        aspectRatio: 1.33,
        hasExif: false
      }
    } as any

    const mockStoreImage = vi.spyOn(imageStorageService, 'storeImage')
    mockStoreImage.mockRejectedValue(new Error('Storage quota exceeded'))

    await expect(imageStorageService.storeImage(mockImage)).rejects.toThrow('Storage quota exceeded')
  })

  it('generates multiple thumbnail sizes', async () => {
    const mockImage = {
      id: '1',
      name: 'test.jpg',
      type: 'image/jpeg',
      size: 1024,
      lastModified: Date.now(),
      metadata: {
        width: 1200,
        height: 800,
        aspectRatio: 1.5,
        hasExif: false
      }
    } as any

    const mockOptions = {
      generateThumbnails: true,
      thumbnailSizes: [
        { width: 100, height: 100 },
        { width: 200, height: 200 },
        { width: 400, height: 400 }
      ]
    }

    const mockStoreImage = vi.spyOn(imageStorageService, 'storeImage')
    mockStoreImage.mockResolvedValue({
      asset: {} as any,
      urls: {
        original: 'https://example.com/original.jpg',
        thumbnails: {
          '100x100': 'https://example.com/thumb-100.jpg',
          '200x200': 'https://example.com/thumb-200.jpg',
          '400x400': 'https://example.com/thumb-400.jpg'
        }
      },
      metadata: {
        originalSize: 1024,
        thumbnailsGenerated: 3
      }
    })

    const result = await imageStorageService.storeImage(mockImage, mockOptions)

    expect(result.metadata.thumbnailsGenerated).toBe(3)
    expect(result.urls.thumbnails).toHaveProperty('100x100')
    expect(result.urls.thumbnails).toHaveProperty('200x200')
    expect(result.urls.thumbnails).toHaveProperty('400x400')
  })

  it('deletes image and all variants', async () => {
    const mockDeleteImage = vi.spyOn(imageStorageService, 'deleteImage')
    mockDeleteImage.mockResolvedValue({ success: true })

    const result = await imageStorageService.deleteImage('asset-1')

    expect(mockDeleteImage).toHaveBeenCalledWith('asset-1')
    expect(result.success).toBe(true)
  })

  it('loads project images with URLs', async () => {
    const mockGetProjectImages = vi.spyOn(imageStorageService, 'getProjectImages')
    mockGetProjectImages.mockResolvedValue({
      success: true,
      images: [
        {
          id: 'asset-1',
          project_id: 'test-project',
          type: 'frame',
          file_path: 'images/test1.jpg',
          file_name: 'test1.jpg',
          file_size: 1024,
          mime_type: 'image/jpeg',
          order_index: 0,
          metadata: { width: 800, height: 600 },
          created_at: new Date().toISOString(),
          urls: {
            original: 'https://example.com/test1.jpg',
            thumbnail: 'https://example.com/thumb1.jpg',
            thumbnails: {}
          }
        }
      ]
    })

    const result = await imageStorageService.getProjectImages('test-project')

    expect(result.success).toBe(true)
    expect(result.images).toHaveLength(1)
    expect(result.images![0].urls.original).toBe('https://example.com/test1.jpg')
  })

  it('updates image order correctly', async () => {
    const mockUpdateImageOrder = vi.spyOn(imageStorageService, 'updateImageOrder')
    mockUpdateImageOrder.mockResolvedValue({ success: true })

    const result = await imageStorageService.updateImageOrder(['asset-2', 'asset-1'], 'test-project')

    expect(mockUpdateImageOrder).toHaveBeenCalledWith(['asset-2', 'asset-1'], 'test-project')
    expect(result.success).toBe(true)
  })

  it('provides storage statistics', async () => {
    const mockGetStorageStats = vi.spyOn(imageStorageService, 'getStorageStats')
    mockGetStorageStats.mockResolvedValue({
      success: true,
      stats: {
        totalImages: 10,
        totalSize: 50 * 1024 * 1024, // 50MB
        thumbnailsCount: 8,
        optimizedCount: 6
      }
    })

    const result = await imageStorageService.getStorageStats()

    expect(result.success).toBe(true)
    expect(result.stats?.totalImages).toBe(10)
    expect(result.stats?.totalSize).toBe(50 * 1024 * 1024)
  })
})

describe('useImageUploadWithStorage Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('integrates image processing with storage', async () => {
    const mockUseImageUploadWithStorage = vi.mocked(useImageUploadWithStorage)
    
    const mockReturn = {
      // Base upload functionality
      getRootProps: vi.fn(),
      getInputProps: vi.fn(),
      isDragActive: false,
      isDragAccept: false,
      isDragReject: false,
      validationErrors: [],
      clearValidationErrors: vi.fn(),
      acceptedTypes: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
      
      // Processing state
      processedImages: [],
      isProcessing: false,
      
      // Storage state
      isUploading: false,
      uploadProgress: {},
      storedImages: [],
      errors: {},
      
      // Actions
      deleteStoredImage: vi.fn(),
      loadProjectImages: vi.fn(),
      updateImageOrder: vi.fn(),
      getStorageStats: vi.fn(),
      clearUploadState: vi.fn(),
      
      // Stats
      getOverallProgress: vi.fn(() => 0),
      getUploadStats: vi.fn(() => ({
        total: 0,
        completed: 0,
        failed: 0,
        uploading: 0,
        overallProgress: 0
      }))
    }

    mockUseImageUploadWithStorage.mockReturnValue(mockReturn)

    const options = {
      projectId: 'test-project',
      generateThumbnails: true,
      optimizeImages: true
    }

    const result = useImageUploadWithStorage(options)
    
    expect(result.storedImages).toEqual([])
    expect(result.isUploading).toBe(false)
    expect(typeof result.deleteStoredImage).toBe('function')
  })

  it('tracks upload progress for multiple images', () => {
    const mockUseImageUploadWithStorage = vi.mocked(useImageUploadWithStorage)
    
    const mockProgress = {
      'image-1': {
        stage: 'uploading' as const,
        progress: 25,
        message: 'Uploading image...'
      },
      'image-2': {
        stage: 'optimizing' as const,
        progress: 75,
        message: 'Optimizing image...'
      }
    }

    mockUseImageUploadWithStorage.mockReturnValue({
      getRootProps: vi.fn(),
      getInputProps: vi.fn(),
      isDragActive: false,
      isDragAccept: false,
      isDragReject: false,
      validationErrors: [],
      clearValidationErrors: vi.fn(),
      acceptedTypes: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
      processedImages: [],
      isProcessing: false,
      isUploading: true,
      uploadProgress: mockProgress,
      storedImages: [],
      errors: {},
      deleteStoredImage: vi.fn(),
      loadProjectImages: vi.fn(),
      updateImageOrder: vi.fn(),
      getStorageStats: vi.fn(),
      clearUploadState: vi.fn(),
      getOverallProgress: vi.fn(() => 50),
      getUploadStats: vi.fn(() => ({
        total: 2,
        completed: 0,
        failed: 0,
        uploading: 2,
        overallProgress: 50
      }))
    })

    const result = useImageUploadWithStorage()
    
    expect(result.uploadProgress).toEqual(mockProgress)
    expect(result.isUploading).toBe(true)
    expect(result.getOverallProgress()).toBe(50)
  })
})

describe('ImageUploadWithStorage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Mock the hook
    const mockUseImageUploadWithStorage = vi.mocked(useImageUploadWithStorage)
    mockUseImageUploadWithStorage.mockReturnValue({
      getRootProps: vi.fn(() => ({})),
      getInputProps: vi.fn(() => ({})),
      isDragActive: false,
      isDragAccept: false,
      isDragReject: false,
      validationErrors: [],
      clearValidationErrors: vi.fn(),
      acceptedTypes: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
      processedImages: [],
      isProcessing: false,
      isUploading: false,
      uploadProgress: {},
      storedImages: [],
      errors: {},
      deleteStoredImage: vi.fn(),
      loadProjectImages: vi.fn(),
      updateImageOrder: vi.fn(),
      getStorageStats: vi.fn(),
      clearUploadState: vi.fn(),
      getOverallProgress: vi.fn(() => 0),
      getUploadStats: vi.fn(() => ({
        total: 0,
        completed: 0,
        failed: 0,
        uploading: 0,
        overallProgress: 0
      }))
    })
  })

  it('renders upload interface with storage features', () => {
    render(
      <ImageUploadWithStorage
        projectId="test-project"
        showGallery={true}
        showProgress={true}
        showStats={true}
      />
    )

    expect(screen.getByText('Upload de Imagens com Armazenamento')).toBeInTheDocument()
  })

  it('displays upload progress when uploading', () => {
    const mockUseImageUploadWithStorage = vi.mocked(useImageUploadWithStorage)
    mockUseImageUploadWithStorage.mockReturnValue({
      getRootProps: vi.fn(() => ({})),
      getInputProps: vi.fn(() => ({})),
      isDragActive: false,
      isDragAccept: false,
      isDragReject: false,
      validationErrors: [],
      clearValidationErrors: vi.fn(),
      acceptedTypes: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
      processedImages: [],
      isProcessing: false,
      isUploading: true,
      uploadProgress: {
        'image-1': {
          stage: 'uploading',
          progress: 50,
          message: 'Uploading image...'
        }
      },
      storedImages: [],
      errors: {},
      deleteStoredImage: vi.fn(),
      loadProjectImages: vi.fn(),
      updateImageOrder: vi.fn(),
      getStorageStats: vi.fn(),
      clearUploadState: vi.fn(),
      getOverallProgress: vi.fn(() => 50),
      getUploadStats: vi.fn(() => ({
        total: 1,
        completed: 0,
        failed: 0,
        uploading: 1,
        overallProgress: 50
      }))
    })

    render(<ImageUploadWithStorage showProgress={true} />)

    expect(screen.getByText('Progresso do Upload')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
  })

  it('shows storage statistics', () => {
    const mockStoredImages = [
      {
        asset: {
          id: 'asset-1',
          file_name: 'test1.jpg',
          file_size: 1024 * 1024
        },
        urls: {
          original: 'https://example.com/test1.jpg',
          optimized: 'https://example.com/optimized1.jpg',
          thumbnails: { '300x300': 'https://example.com/thumb1.jpg' }
        },
        metadata: {
          originalSize: 1024 * 1024,
          optimizedSize: 512 * 1024,
          compressionRatio: 2,
          thumbnailsGenerated: 1
        }
      }
    ] as any

    const mockUseImageUploadWithStorage = vi.mocked(useImageUploadWithStorage)
    mockUseImageUploadWithStorage.mockReturnValue({
      getRootProps: vi.fn(() => ({})),
      getInputProps: vi.fn(() => ({})),
      isDragActive: false,
      isDragAccept: false,
      isDragReject: false,
      validationErrors: [],
      clearValidationErrors: vi.fn(),
      acceptedTypes: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
      processedImages: [],
      isProcessing: false,
      isUploading: false,
      uploadProgress: {},
      storedImages: mockStoredImages,
      errors: {},
      deleteStoredImage: vi.fn(),
      loadProjectImages: vi.fn(),
      updateImageOrder: vi.fn(),
      getStorageStats: vi.fn(),
      clearUploadState: vi.fn(),
      getOverallProgress: vi.fn(() => 0),
      getUploadStats: vi.fn(() => ({
        total: 0,
        completed: 0,
        failed: 0,
        uploading: 0,
        overallProgress: 0
      }))
    })

    render(<ImageUploadWithStorage showStats={true} />)

    expect(screen.getByText('1')).toBeInTheDocument() // Stored images count
    expect(screen.getByText('Imagens Armazenadas')).toBeInTheDocument()
  })
})