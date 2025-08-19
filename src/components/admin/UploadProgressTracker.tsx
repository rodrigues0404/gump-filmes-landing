import React from 'react'
import { 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Loader2, 
  RotateCcw, 
  Trash2, 
  Play,
  Pause,
  X
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { UploadQueueItem } from '@/hooks/useUploadQueue'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface UploadProgressTrackerProps {
  queue: UploadQueueItem[]
  onRetry: (itemId: string) => void
  onRemove: (itemId: string) => void
  onRetryAll?: () => void
  onClearCompleted?: () => void
  onClearAll?: () => void
  className?: string
}

export const UploadProgressTracker: React.FC<UploadProgressTrackerProps> = ({
  queue,
  onRetry,
  onRemove,
  onRetryAll,
  onClearCompleted,
  onClearAll,
  className
}) => {
  const getStatusIcon = (status: UploadQueueItem['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      case 'uploading':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
      case 'processing':
        return <Loader2 className="w-4 h-4 text-orange-500 animate-spin" />
      case 'cancelled':
        return <X className="w-4 h-4 text-gray-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusBadge = (status: UploadQueueItem['status']) => {
    const variants = {
      queued: 'secondary',
      uploading: 'default',
      processing: 'default',
      completed: 'default',
      failed: 'destructive',
      cancelled: 'secondary'
    } as const

    const labels = {
      queued: 'Queued',
      uploading: 'Uploading',
      processing: 'Processing',
      completed: 'Completed',
      failed: 'Failed',
      cancelled: 'Cancelled'
    }

    return (
      <Badge variant={variants[status]} className="text-xs">
        {labels[status]}
      </Badge>
    )
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatSpeed = (bytesPerSecond: number) => {
    return `${formatFileSize(bytesPerSecond)}/s`
  }

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${Math.ceil(seconds)}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.ceil(seconds % 60)
    return `${minutes}m ${remainingSeconds}s`
  }

  const getProgressColor = (status: UploadQueueItem['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500'
      case 'failed':
        return 'bg-red-500'
      case 'uploading':
        return 'bg-blue-500'
      case 'processing':
        return 'bg-orange-500'
      default:
        return 'bg-gray-500'
    }
  }

  const completedCount = queue.filter(item => item.status === 'completed').length
  const failedCount = queue.filter(item => item.status === 'failed').length
  const activeCount = queue.filter(item => 
    item.status === 'uploading' || item.status === 'processing'
  ).length

  if (queue.length === 0) {
    return null
  }

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">
            Upload Progress ({completedCount}/{queue.length})
          </CardTitle>
          <div className="flex items-center space-x-2">
            {failedCount > 0 && onRetryAll && (
              <Button
                size="sm"
                variant="outline"
                onClick={onRetryAll}
                className="text-xs"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Retry All ({failedCount})
              </Button>
            )}
            {completedCount > 0 && onClearCompleted && (
              <Button
                size="sm"
                variant="outline"
                onClick={onClearCompleted}
                className="text-xs"
              >
                Clear Completed
              </Button>
            )}
            {onClearAll && (
              <Button
                size="sm"
                variant="outline"
                onClick={onClearAll}
                className="text-xs"
              >
                Clear All
              </Button>
            )}
          </div>
        </div>
        
        {/* Overall Progress Summary */}
        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
          <span>{activeCount} uploading</span>
          <span>{completedCount} completed</span>
          {failedCount > 0 && <span className="text-red-500">{failedCount} failed</span>}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {queue.map((item) => (
          <div
            key={item.id}
            className="flex items-center space-x-4 p-3 border rounded-lg bg-card"
          >
            <div className="flex-1 min-w-0">
              {/* File Info Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2 min-w-0">
                  {getStatusIcon(item.status)}
                  <span className="font-medium truncate" title={item.file.name}>
                    {item.file.name}
                  </span>
                  {getStatusBadge(item.status)}
                </div>
                
                <div className="flex items-center space-x-1">
                  {item.status === 'failed' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onRetry(item.id)}
                      className="h-6 px-2"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onRemove(item.id)}
                    className="h-6 px-2"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="relative">
                  <Progress 
                    value={item.progress} 
                    className="h-2"
                  />
                  <div 
                    className={cn(
                      'absolute top-0 left-0 h-2 rounded-full transition-all',
                      getProgressColor(item.status)
                    )}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
                
                {/* Progress Details */}
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <div className="flex items-center space-x-3">
                    <span>{Math.round(item.progress)}%</span>
                    {item.uploadedBytes && (
                      <span>
                        {formatFileSize(item.uploadedBytes)} / {formatFileSize(item.totalBytes)}
                      </span>
                    )}
                    {item.speed && item.speed > 0 && (
                      <span>{formatSpeed(item.speed)}</span>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {item.estimatedTimeRemaining && item.estimatedTimeRemaining > 0 && (
                      <span>ETA: {formatTime(item.estimatedTimeRemaining)}</span>
                    )}
                    {item.retryCount > 0 && (
                      <span className="text-orange-500">
                        Retry #{item.retryCount}
                      </span>
                    )}
                  </div>
                </div>

                {/* Error Message */}
                {item.error && (
                  <div className="text-xs text-red-500 bg-red-50 p-2 rounded border">
                    {item.error}
                  </div>
                )}

                {/* Timing Info */}
                {(item.startTime || item.endTime) && (
                  <div className="text-xs text-muted-foreground">
                    {item.startTime && (
                      <span>Started: {item.startTime.toLocaleTimeString()}</span>
                    )}
                    {item.endTime && (
                      <span className="ml-3">
                        Finished: {item.endTime.toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default UploadProgressTracker