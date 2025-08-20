import React, { useState, useRef, useCallback } from 'react'
import { FileVideo, Play, Pause, Volume2, VolumeX, RotateCcw, Download, Trash2, Eye, Upload, CheckCircle, AlertCircle, Link, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFileUpload, UploadFile } from '@/hooks/useFileUpload'
import { useVideoProcessing } from '@/hooks/useVideoProcessing'
import { VideoProcessingOptions } from '@/services/videoProcessingService'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'

interface VideoMetadata {
  duration: number
  width: number
  height: number
  fps?: number
  bitrate?: number
  codec?: string
  size: number
}

interface VideoUploadProps {
  projectId?: string
  maxFiles?: number
  maxFileSize?: number
  onUploadComplete?: (files: UploadFile[]) => void
  onVideoSelect?: (video: UploadFile) => void
  onProcessingComplete?: (results: any[]) => void
  className?: string
  processingOptions?: VideoProcessingOptions
}

export const VideoUpload: React.FC<VideoUploadProps> = ({
  projectId,
  maxFiles = 3,
  maxFileSize = 200 * 1024 * 1024, // 200MB for videos
  onUploadComplete,
  onVideoSelect,
  onProcessingComplete,
  className,
  processingOptions = {
    generateThumbnail: true,
    generatePoster: true,
    optimizeForWeb: true,
    extractMetadata: true
  }
}) => {
  const [uploadedVideos, setUploadedVideos] = useState<UploadFile[]>([])
  const [selectedVideo, setSelectedVideo] = useState<UploadFile | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [videoUrl, setVideoUrl] = useState('')
  const [videoTitle, setVideoTitle] = useState('')
  const [videoUrls, setVideoUrls] = useState<Array<{url: string, title?: string}>>([])
  const { toast } = useToast()

  // Video processing hook
  const {
    isProcessing,
    currentFile,
    progress,
    results,
    errors,
    processMultipleVideos,
    clearResults,
    clearErrors,
    hasErrors,
    hasResults,
    getProgressPercentage,
    getCurrentStage,
    getCurrentMessage
  } = useVideoProcessing({
    onComplete: (results) => {
      console.log('📹 Video processing completed:', results)
      onProcessingComplete?.(results)
    },
    onError: (file, error) => {
      console.error('❌ Video processing error:', file, error)
    },
    onProgress: (file, progress) => {
      console.log('📊 Video processing progress:', file, progress)
    }
  })

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragAccept,
    isDragReject,
    validationErrors,
    clearValidationErrors
  } = useFileUpload({
    acceptedTypes: 'video',
    maxFiles,
    maxFileSize,
    enableValidation: true,
    enableOptimization: false, // We'll handle optimization in video processing
    onUploadComplete: handleUploadComplete
  })

  // Adicionar URL de vídeo
  const addVideoUrl = () => {
    if (!videoUrl.trim()) {
      toast({
        title: 'Erro',
        description: 'URL é obrigatória',
        variant: 'destructive'
      })
      return
    }

    // Validar se é uma URL válida
    try {
      new URL(videoUrl)
    } catch {
      toast({
        title: 'Erro', 
        description: 'URL inválida',
        variant: 'destructive'
      })
      return
    }

    const newVideoUrl = {
      url: videoUrl.trim(),
      title: videoTitle.trim() || undefined
    }

    setVideoUrls(prev => [...prev, newVideoUrl])
    
    // Limpar inputs
    setVideoUrl('')
    setVideoTitle('')

    toast({
      title: 'Sucesso',
      description: 'URL de vídeo adicionada!'
    })

    // Notificar o componente pai se necessário
    onUploadComplete?.([])
  }

  // Remover URL de vídeo
  const removeVideoUrl = (index: number) => {
    setVideoUrls(prev => {
      const newUrls = [...prev]
      newUrls.splice(index, 1)
      return newUrls
    })
  }

  function handleUploadComplete(files: UploadFile[]) {
    console.log('📹 Video files received:', files)
    setUploadedVideos(prev => [...prev, ...files])
    onUploadComplete?.(files)

    // Start video processing
    const fileObjects = files.map(f => f as File)
    processMultipleVideos(fileObjects, {
      ...processingOptions,
      projectId
    })
  }

  const handleVideoSelect = (video: UploadFile) => {
    setSelectedVideo(video)
    onVideoSelect?.(video)
  }

  const handlePreviewVideo = (video: UploadFile) => {
    setSelectedVideo(video)
    setIsPreviewOpen(true)
  }

  const removeVideo = (videoId: string) => {
    setUploadedVideos(prev => prev.filter(v => v.id !== videoId))
    if (selectedVideo?.id === videoId) {
      setSelectedVideo(null)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {validationErrors.map((error, index) => (
                <div key={index}>
                  <strong>{error.file.name}:</strong> {error.message}
                </div>
              ))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearValidationErrors}
              className="mt-2"
            >
              Clear Errors
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Processing Errors */}
      {hasErrors && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {errors.map((error, index) => (
                <div key={index}>
                  <strong>{error.file}:</strong> {error.error}
                </div>
              ))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearErrors}
              className="mt-2"
            >
              Clear Processing Errors
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Processing Progress */}
      {isProcessing && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 animate-pulse" />
              Processing Video
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{currentFile}</span>
                  <span className="text-sm text-muted-foreground">
                    {getProgressPercentage()}%
                  </span>
                </div>
                <Progress value={getProgressPercentage()} className="w-full" />
              </div>
              
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                {getCurrentMessage()}
              </div>

              {getCurrentStage() && (
                <Badge variant="outline">
                  {getCurrentStage()?.replace('_', ' ').toUpperCase()}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Processing Results Summary */}
      {hasResults && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Processing Complete
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {results.length}
                </div>
                <div className="text-sm text-muted-foreground">Videos Processed</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {results.filter(r => r.thumbnail).length}
                </div>
                <div className="text-sm text-muted-foreground">Thumbnails Generated</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {results.filter(r => r.poster).length}
                </div>
                <div className="text-sm text-muted-foreground">Posters Generated</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {results.filter(r => r.optimizedFile).length}
                </div>
                <div className="text-sm text-muted-foreground">Optimized</div>
              </div>
            </div>
            
            <div className="mt-4 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={clearResults}
              >
                Clear Results
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Video Dropzone */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileVideo className="w-5 h-5" />
            Video Upload
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={cn(
              'relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200',
              'hover:border-primary/50 hover:bg-muted/50',
              {
                'border-primary bg-primary/5': isDragAccept,
                'border-destructive bg-destructive/5': isDragReject,
                'border-muted-foreground/25': !isDragActive,
              }
            )}
          >
            <input {...getInputProps()} />
            
            <div className="flex flex-col items-center space-y-4">
              <FileVideo className={cn(
                'w-12 h-12',
                {
                  'text-primary': isDragAccept,
                  'text-destructive': isDragReject,
                  'text-muted-foreground': !isDragActive,
                }
              )} />
              
              <div className="space-y-2">
                <p className={cn(
                  'text-lg font-medium',
                  {
                    'text-primary': isDragAccept,
                    'text-destructive': isDragReject,
                    'text-foreground': !isDragActive,
                  }
                )}>
                  {isDragActive
                    ? isDragAccept
                      ? 'Drop videos here...'
                      : 'Some files are not supported'
                    : 'Drag & drop videos here, or click to select'
                  }
                </p>
                
                <p className="text-sm text-muted-foreground">
                  Supports: MP4, MOV, AVI, MKV • Max {maxFiles} files • Up to {Math.round(maxFileSize / (1024 * 1024))}MB each
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Video URL Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link className="w-5 h-5" />
            Adicionar Vídeo por URL
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="video-url">URL do Vídeo *</Label>
                <Input
                  id="video-url"
                  placeholder="https://vimeo.com/123456789 ou https://youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addVideoUrl()}
                />
              </div>
              <div>
                <Label htmlFor="video-title">Título (opcional)</Label>
                <Input
                  id="video-title"
                  placeholder="Nome do vídeo"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addVideoUrl()}
                />
              </div>
            </div>
            
            <Button 
              onClick={addVideoUrl}
              className="w-full md:w-auto"
              disabled={!videoUrl.trim()}
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar URL
            </Button>

            <div className="text-sm text-muted-foreground">
              <p>Suporta: YouTube, Vimeo, Dailymotion, links diretos para MP4, MOV, etc.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* URLs Added */}
      {videoUrls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>URLs Adicionadas ({videoUrls.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {videoUrls.map((video, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/20 rounded border">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <Link className="h-4 w-4 text-blue-600 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate" title={video.title || video.url}>
                        {video.title || 'Vídeo Externo'}
                      </div>
                      <div className="text-xs text-muted-foreground truncate" title={video.url}>
                        {video.url}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeVideoUrl(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Uploaded Videos Grid */}
      {uploadedVideos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Uploaded Videos ({uploadedVideos.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {uploadedVideos.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  isSelected={selectedVideo?.id === video.id}
                  onSelect={() => handleVideoSelect(video)}
                  onPreview={() => handlePreviewVideo(video)}
                  onRemove={() => removeVideo(video.id)}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Video Preview Modal */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Video Preview</DialogTitle>
          </DialogHeader>
          {selectedVideo && (
            <VideoPreview video={selectedVideo} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface VideoCardProps {
  video: UploadFile
  isSelected: boolean
  onSelect: () => void
  onPreview: () => void
  onRemove: () => void
}

const VideoCard: React.FC<VideoCardProps> = ({
  video,
  isSelected,
  onSelect,
  onPreview,
  onRemove
}) => {
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const extractMetadata = useCallback(() => {
    const videoElement = videoRef.current
    if (!videoElement) return

    const handleLoadedMetadata = () => {
      setMetadata({
        duration: videoElement.duration,
        width: videoElement.videoWidth,
        height: videoElement.videoHeight,
        size: video.size
      })
    }

    videoElement.addEventListener('loadedmetadata', handleLoadedMetadata)
    return () => videoElement.removeEventListener('loadedmetadata', handleLoadedMetadata)
  }, [video.size])

  React.useEffect(() => {
    return extractMetadata()
  }, [extractMetadata])

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <Card className={cn(
      'cursor-pointer transition-all duration-200 hover:shadow-md',
      isSelected && 'ring-2 ring-primary'
    )}>
      <CardContent className="p-4">
        {/* Video Thumbnail */}
        <div className="relative aspect-video bg-muted rounded-md mb-3 overflow-hidden">
          <video
            ref={videoRef}
            src={URL.createObjectURL(video)}
            className="w-full h-full object-cover"
            muted
            preload="metadata"
          />
          
          {/* Overlay with actions */}
          <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity duration-200 flex items-center justify-center space-x-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation()
                onPreview()
              }}
            >
              <Eye className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={(e) => {
                e.stopPropagation()
                onRemove()
              }}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          {/* Duration badge */}
          {metadata && (
            <Badge className="absolute bottom-2 right-2 bg-black/70 text-white">
              {formatDuration(metadata.duration)}
            </Badge>
          )}
        </div>

        {/* Video Info */}
        <div className="space-y-2" onClick={onSelect}>
          <p className="font-medium text-sm truncate" title={video.name}>
            {video.name}
          </p>
          
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{formatFileSize(video.size)}</span>
            {metadata && (
              <span>{metadata.width}×{metadata.height}</span>
            )}
          </div>

          {/* Validation Status */}
          {video.validationResult && (
            <div className="flex items-center space-x-1">
              {video.validationResult.isValid ? (
                <Badge variant="secondary" className="text-xs">
                  ✓ Valid
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-xs">
                  ✗ Invalid
                </Badge>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

interface VideoPreviewProps {
  video: UploadFile
}

const VideoPreview: React.FC<VideoPreviewProps> = ({ video }) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const togglePlay = () => {
    const videoElement = videoRef.current
    if (!videoElement) return

    if (isPlaying) {
      videoElement.pause()
    } else {
      videoElement.play()
    }
    setIsPlaying(!isPlaying)
  }

  const toggleMute = () => {
    const videoElement = videoRef.current
    if (!videoElement) return

    videoElement.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const handleTimeUpdate = () => {
    const videoElement = videoRef.current
    if (!videoElement) return

    setCurrentTime(videoElement.currentTime)
  }

  const handleLoadedMetadata = () => {
    const videoElement = videoRef.current
    if (!videoElement) return

    setDuration(videoElement.duration)
    setMetadata({
      duration: videoElement.duration,
      width: videoElement.videoWidth,
      height: videoElement.videoHeight,
      size: video.size
    })
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const videoElement = videoRef.current
    if (!videoElement) return

    const newTime = parseFloat(e.target.value)
    videoElement.currentTime = newTime
    setCurrentTime(newTime)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-4">
      {/* Video Player */}
      <div className="relative bg-black rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          src={URL.createObjectURL(video)}
          className="w-full h-auto max-h-[60vh] object-contain"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          muted={isMuted}
        />

        {/* Video Controls */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
          {/* Progress Bar */}
          <div className="mb-3">
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Control Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                size="sm"
                variant="ghost"
                onClick={togglePlay}
                className="text-white hover:bg-white/20"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={toggleMute}
                className="text-white hover:bg-white/20"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </Button>

              <span className="text-white text-sm">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Video Metadata */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
        <div>
          <p className="text-sm font-medium">File Name</p>
          <p className="text-sm text-muted-foreground truncate" title={video.name}>
            {video.name}
          </p>
        </div>
        
        <div>
          <p className="text-sm font-medium">File Size</p>
          <p className="text-sm text-muted-foreground">
            {formatFileSize(video.size)}
          </p>
        </div>

        {metadata && (
          <>
            <div>
              <p className="text-sm font-medium">Resolution</p>
              <p className="text-sm text-muted-foreground">
                {metadata.width} × {metadata.height}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium">Duration</p>
              <p className="text-sm text-muted-foreground">
                {formatTime(metadata.duration)}
              </p>
            </div>
          </>
        )}

        <div>
          <p className="text-sm font-medium">Type</p>
          <p className="text-sm text-muted-foreground">
            {video.type}
          </p>
        </div>

        {video.validationResult && (
          <div>
            <p className="text-sm font-medium">Status</p>
            <Badge variant={video.validationResult.isValid ? "secondary" : "destructive"}>
              {video.validationResult.isValid ? "Valid" : "Invalid"}
            </Badge>
          </div>
        )}
      </div>
    </div>
  )
}

export default VideoUpload