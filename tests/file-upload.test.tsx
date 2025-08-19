import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useFileUpload } from '@/hooks/useFileUpload'
import { FileDropzone } from '@/components/admin/FileDropzone'

// Mock react-dropzone
vi.mock('react-dropzone', () => ({
  useDropzone: vi.fn(() => ({
    getRootProps: () => ({ 'data-testid': 'dropzone' }),
    getInputProps: () => ({ 'data-testid': 'file-input' }),
    isDragActive: false,
    isDragAccept: false,
    isDragReject: false
  }))
}))

describe('useFileUpload Hook', () => {
  it('should initialize with default values', () => {
    const TestComponent = () => {
      const { uploadQueue, isUploading, validationErrors } = useFileUpload()
      
      return (
        <div>
          <div data-testid="upload-queue-length">{uploadQueue.length}</div>
          <div data-testid="is-uploading">{isUploading.toString()}</div>
          <div data-testid="validation-errors-length">{validationErrors.length}</div>
        </div>
      )
    }

    render(<TestComponent />)
    
    expect(screen.getByTestId('upload-queue-length')).toHaveTextContent('0')
    expect(screen.getByTestId('is-uploading')).toHaveTextContent('false')
    expect(screen.getByTestId('validation-errors-length')).toHaveTextContent('0')
  })

  it('should accept video files when configured for video only', () => {
    const TestComponent = () => {
      const { acceptedTypes } = useFileUpload({ acceptedTypes: 'video' })
      
      return (
        <div data-testid="accepted-types">
          {JSON.stringify(acceptedTypes)}
        </div>
      )
    }

    render(<TestComponent />)
    
    const acceptedTypesText = screen.getByTestId('accepted-types').textContent
    expect(acceptedTypesText).toContain('video/mp4')
    expect(acceptedTypesText).toContain('video/quicktime')
    expect(acceptedTypesText).not.toContain('image/jpeg')
  })

  it('should accept image files when configured for images only', () => {
    const TestComponent = () => {
      const { acceptedTypes } = useFileUpload({ acceptedTypes: 'image' })
      
      return (
        <div data-testid="accepted-types">
          {JSON.stringify(acceptedTypes)}
        </div>
      )
    }

    render(<TestComponent />)
    
    const acceptedTypesText = screen.getByTestId('accepted-types').textContent
    expect(acceptedTypesText).toContain('image/jpeg')
    expect(acceptedTypesText).toContain('image/png')
    expect(acceptedTypesText).not.toContain('video/mp4')
  })
})

describe('FileDropzone Component', () => {
  it('should render dropzone with default props', () => {
    render(<FileDropzone />)
    
    expect(screen.getByTestId('dropzone')).toBeInTheDocument()
    expect(screen.getByText(/drag & drop files here/i)).toBeInTheDocument()
  })

  it('should show video-specific text when configured for videos', () => {
    render(<FileDropzone acceptedTypes="video" />)
    
    expect(screen.getByText(/drag & drop videos here/i)).toBeInTheDocument()
    expect(screen.getByText(/\.MP4, \.MOV, \.AVI, \.MKV/i)).toBeInTheDocument()
  })

  it('should show image-specific text when configured for images', () => {
    render(<FileDropzone acceptedTypes="image" />)
    
    expect(screen.getByText(/drag & drop images here/i)).toBeInTheDocument()
    expect(screen.getByText(/\.JPG, \.JPEG, \.PNG, \.WEBP/i)).toBeInTheDocument()
  })
})