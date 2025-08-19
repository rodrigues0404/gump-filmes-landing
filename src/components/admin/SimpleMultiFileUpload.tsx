import React, { useState } from 'react'
import { FileDropzone } from './FileDropzone'
import { UploadProgressTracker } from './UploadProgressTracker'
import { useFileUpload, UploadFile, FileValidationError } from '@/hooks/useFileUpload'
import { useSimpleUploadQueue, QueuedFile } from '@/hooks/useSimpleUploadQueue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface SimpleMultiFileUploadProps {
  projectId?: string
  acceptedTypes?: 'video' | 'image' | 'all'
  maxFiles?: number
  maxFileSize?: number
  maxConcurrentUploads?: number
  onUploadComplete?: (files: UploadFile[]) => void
  onQueueComplete?: () => void
}

export const SimpleMultiFileUpload: React.FC<SimpleMultiFileUploadProps> = ({
  projectId,
  acceptedTypes = 'all',
  maxFiles = 5,
  maxFileSize = 100 * 1024 * 1024, // 100MB
  maxConcurrentUploads = 3,
  onUploadComplete,
  onQueueComplete
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<UploadFile[]>([])
  const [error, setError] = useState<string | null>(null)
  
  const {
    queue,
    addToQueue,
    removeFromQueue,
    retryUpload,
    clearCompleted,
    clearAll,
    getQueueStats
  } = useSimpleUploadQueue({
    maxConcurrentUploads,
    maxRetries: 3,
    retryDelay: 1000,
    onUploadComplete: (item) => {
      console.log('Upload completed:', item.file.name)
    },
    onUploadError: (item, error) => {
      console.error('Upload failed:', item.file.name, error)
    },
    onQueueComplete: () => {
      console.log('All uploads completed')
      onQueueComplete?.()
    }
  })

  const handleUploadComplete = (files: UploadFile[]) => {
    try {
      console.log('📁 Files received in SimpleMultiFileUpload:', files)
      
      // Clear any previous errors
      setError(null)
      
      // Convert UploadFile to QueuedFile and add to queue
      const queuedFiles: QueuedFile[] = files.map(file => 
        Object.assign(file, { id: file.id }) as QueuedFile
      )
      
      console.log('🔄 Adding to queue:', queuedFiles)
      addToQueue(queuedFiles, projectId)
      
      setUploadedFiles(prev => [...prev, ...files])
      onUploadComplete?.(files)
      
    } catch (error) {
      console.error('❌ Error in handleUploadComplete:', error)
      setError(error instanceof Error ? error.message : 'Unknown error occurred')
    }
  }

  const handleValidationError = (errors: FileValidationError[]) => {
    console.error('❌ Validation errors:', errors)
  }

  const stats = getQueueStats()
  
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="text-red-600 font-medium">Error:</div>
            <div className="text-red-700">{error}</div>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-600 hover:text-red-800"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* File Dropzone */}
      <FileDropzone
        acceptedTypes={acceptedTypes}
        maxFiles={maxFiles}
        maxFileSize={maxFileSize}
        onUploadComplete={handleUploadComplete}
        onValidationError={handleValidationError}
      />

      {/* Queue Stats */}
      {queue.length > 0 && (
        <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium">
              Queue: {stats.completed}/{stats.total} completed
            </span>
            {stats.failed > 0 && (
              <span className="text-sm text-red-600">
                {stats.failed} failed
              </span>
            )}
          </div>
          
          <div className="text-sm text-muted-foreground">
            {stats.total > 0 && (
              <>
                {formatFileSize(stats.uploadedBytes)} / {formatFileSize(stats.totalBytes)}
                {' '}({Math.round(stats.overallProgress)}%)
              </>
            )}
          </div>
        </div>
      )}

      {/* Upload Progress Tracker */}
      <UploadProgressTracker
        queue={queue}
        onRetry={retryUpload}
        onRemove={removeFromQueue}
        onClearCompleted={clearCompleted}
        onClearAll={clearAll}
      />

      {/* Uploaded Files Preview */}
      {uploadedFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Uploaded Files ({uploadedFiles.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {uploadedFiles.map((file) => (
                <div key={file.id} className="border rounded-lg p-4">
                  <div className="aspect-video bg-muted rounded-md mb-3 flex items-center justify-center">
                    {file.preview ? (
                      <img
                        src={file.preview}
                        alt={file.name}
                        className="max-w-full max-h-full object-contain rounded-md"
                        onLoad={() => URL.revokeObjectURL(file.preview!)}
                      />
                    ) : (
                      <div className="text-muted-foreground text-sm text-center">
                        {file.type.startsWith('video/') ? 'Video File' : 'File'}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium text-sm truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default SimpleMultiFileUpload