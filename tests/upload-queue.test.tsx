import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useUploadQueue } from '@/hooks/useUploadQueue'
import { UploadProgressTracker } from '@/components/admin/UploadProgressTracker'

describe('useUploadQueue Hook', () => {
  it('should initialize with empty queue', () => {
    const TestComponent = () => {
      const { queue, getQueueStats } = useUploadQueue()
      const stats = getQueueStats()
      
      return (
        <div>
          <div data-testid="queue-length">{queue.length}</div>
          <div data-testid="total-files">{stats.total}</div>
        </div>
      )
    }

    render(<TestComponent />)
    
    expect(screen.getByTestId('queue-length')).toHaveTextContent('0')
    expect(screen.getByTestId('total-files')).toHaveTextContent('0')
  })

  it('should add files to queue', () => {
    const TestComponent = () => {
      const { queue, addToQueue, getQueueStats } = useUploadQueue()
      
      React.useEffect(() => {
        const mockFile = new File(['test'], 'test.txt', { type: 'text/plain' })
        Object.assign(mockFile, { id: 'test-1' })
        addToQueue([mockFile as any])
      }, [addToQueue])
      
      const stats = getQueueStats()
      
      return (
        <div>
          <div data-testid="queue-length">{queue.length}</div>
          <div data-testid="queued-count">{stats.queued}</div>
        </div>
      )
    }

    render(<TestComponent />)
    
    expect(screen.getByTestId('queue-length')).toHaveTextContent('1')
    expect(screen.getByTestId('queued-count')).toHaveTextContent('1')
  })

  it('should calculate queue statistics correctly', () => {
    const TestComponent = () => {
      const { addToQueue, getQueueStats } = useUploadQueue()
      
      React.useEffect(() => {
        const mockFiles = [
          Object.assign(new File(['test1'], 'test1.txt', { type: 'text/plain' }), { id: 'test-1' }),
          Object.assign(new File(['test2'], 'test2.txt', { type: 'text/plain' }), { id: 'test-2' })
        ]
        addToQueue(mockFiles as any)
      }, [addToQueue])
      
      const stats = getQueueStats()
      
      return (
        <div>
          <div data-testid="total">{stats.total}</div>
          <div data-testid="queued">{stats.queued}</div>
          <div data-testid="total-bytes">{stats.totalBytes}</div>
        </div>
      )
    }

    render(<TestComponent />)
    
    expect(screen.getByTestId('total')).toHaveTextContent('2')
    expect(screen.getByTestId('queued')).toHaveTextContent('2')
    expect(screen.getByTestId('total-bytes')).toHaveTextContent('10') // 5 bytes each
  })
})

describe('UploadProgressTracker Component', () => {
  const mockQueue = [
    {
      id: '1',
      file: Object.assign(new File(['test'], 'test1.txt'), { id: '1' }) as any,
      type: 'image' as const,
      progress: 50,
      status: 'uploading' as const,
      retryCount: 0,
      totalBytes: 1000,
      uploadedBytes: 500,
      speed: 100,
      estimatedTimeRemaining: 5
    },
    {
      id: '2',
      file: Object.assign(new File(['test'], 'test2.txt'), { id: '2' }) as any,
      type: 'video' as const,
      progress: 100,
      status: 'completed' as const,
      retryCount: 0,
      totalBytes: 2000,
      uploadedBytes: 2000
    },
    {
      id: '3',
      file: Object.assign(new File(['test'], 'test3.txt'), { id: '3' }) as any,
      type: 'image' as const,
      progress: 0,
      status: 'failed' as const,
      retryCount: 2,
      totalBytes: 1500,
      error: 'Network error'
    }
  ]

  it('should render upload progress for multiple files', () => {
    const mockHandlers = {
      onRetry: vi.fn(),
      onRemove: vi.fn()
    }

    render(<UploadProgressTracker queue={mockQueue} {...mockHandlers} />)
    
    expect(screen.getByText('Upload Progress (1/3)')).toBeInTheDocument()
    expect(screen.getByText('test1.txt')).toBeInTheDocument()
    expect(screen.getByText('test2.txt')).toBeInTheDocument()
    expect(screen.getByText('test3.txt')).toBeInTheDocument()
  })

  it('should show correct status badges', () => {
    const mockHandlers = {
      onRetry: vi.fn(),
      onRemove: vi.fn()
    }

    render(<UploadProgressTracker queue={mockQueue} {...mockHandlers} />)
    
    expect(screen.getByText('Uploading')).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()
    expect(screen.getByText('Failed')).toBeInTheDocument()
  })

  it('should display progress information', () => {
    const mockHandlers = {
      onRetry: vi.fn(),
      onRemove: vi.fn()
    }

    render(<UploadProgressTracker queue={mockQueue} {...mockHandlers} />)
    
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
    expect(screen.getByText('500 Bytes / 1000 Bytes')).toBeInTheDocument()
    expect(screen.getByText('100 Bytes/s')).toBeInTheDocument()
    expect(screen.getByText('ETA: 5s')).toBeInTheDocument()
  })

  it('should show error messages', () => {
    const mockHandlers = {
      onRetry: vi.fn(),
      onRemove: vi.fn()
    }

    render(<UploadProgressTracker queue={mockQueue} {...mockHandlers} />)
    
    expect(screen.getByText('Network error')).toBeInTheDocument()
    expect(screen.getByText('Retry #2')).toBeInTheDocument()
  })

  it('should show retry and remove buttons', () => {
    const mockHandlers = {
      onRetry: vi.fn(),
      onRemove: vi.fn()
    }

    render(<UploadProgressTracker queue={mockQueue} {...mockHandlers} />)
    
    // Should have retry buttons for failed uploads
    const retryButtons = screen.getAllByRole('button').filter(btn => 
      btn.querySelector('svg')?.classList.contains('lucide-rotate-ccw')
    )
    expect(retryButtons.length).toBeGreaterThan(0)
    
    // Should have remove buttons for all items
    const removeButtons = screen.getAllByRole('button').filter(btn => 
      btn.querySelector('svg')?.classList.contains('lucide-trash-2')
    )
    expect(removeButtons.length).toBe(3)
  })

  it('should not render when queue is empty', () => {
    const mockHandlers = {
      onRetry: vi.fn(),
      onRemove: vi.fn()
    }

    const { container } = render(<UploadProgressTracker queue={[]} {...mockHandlers} />)
    
    expect(container.firstChild).toBeNull()
  })
})