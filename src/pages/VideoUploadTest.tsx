import React, { useState } from 'react'
import { VideoUpload } from '@/components/admin/VideoUpload'
import { UploadFile } from '@/hooks/useFileUpload'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const VideoUploadTest: React.FC = () => {
  const [uploadedVideos, setUploadedVideos] = useState<UploadFile[]>([])
  const [selectedVideo, setSelectedVideo] = useState<UploadFile | null>(null)

  const handleUploadComplete = (files: UploadFile[]) => {
    console.log('📹 Videos uploaded:', files)
    setUploadedVideos(prev => [...prev, ...files])
  }

  const handleVideoSelect = (video: UploadFile) => {
    console.log('📹 Video selected:', video.name)
    setSelectedVideo(video)
  }

  const clearAll = () => {
    setUploadedVideos([])
    setSelectedVideo(null)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Video Upload Test</h1>
          <p className="text-muted-foreground">
            Test the video upload component with drag & drop and preview functionality
          </p>
        </div>
        
        {uploadedVideos.length > 0 && (
          <Button variant="outline" onClick={clearAll}>
            Clear All ({uploadedVideos.length})
          </Button>
        )}
      </div>

      {/* Video Upload Component */}
      <VideoUpload
        projectId="test-project"
        maxFiles={5}
        maxFileSize={200 * 1024 * 1024} // 200MB
        onUploadComplete={handleUploadComplete}
        onVideoSelect={handleVideoSelect}
        onProcessingComplete={(results) => {
          console.log('🎬 Processing completed:', results)
        }}
        processingOptions={{
          generateThumbnail: true,
          generatePoster: true,
          optimizeForWeb: true,
          extractMetadata: true,
          quality: 0.8,
          maxWidth: 1920,
          maxHeight: 1080
        }}
      />

      {/* Selected Video Info */}
      {selectedVideo && (
        <Card>
          <CardHeader>
            <CardTitle>Selected Video</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">File Information</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Name:</span>
                    <span className="font-mono">{selectedVideo.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Size:</span>
                    <span>{formatFileSize(selectedVideo.size)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Type:</span>
                    <span>{selectedVideo.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ID:</span>
                    <span className="font-mono text-xs">{selectedVideo.id}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Processing Status</h4>
                <div className="space-y-2">
                  {selectedVideo.validationResult && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Validation:</span>
                      <Badge variant={selectedVideo.validationResult.isValid ? "secondary" : "destructive"}>
                        {selectedVideo.validationResult.isValid ? "Valid" : "Invalid"}
                      </Badge>
                    </div>
                  )}
                  
                  {selectedVideo.optimizationResult && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Optimization:</span>
                      <Badge variant="secondary">
                        {selectedVideo.optimizationResult.optimizedFile ? "Optimized" : "Original"}
                      </Badge>
                    </div>
                  )}

                  {selectedVideo.thumbnail && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Thumbnail:</span>
                      <Badge variant="secondary">Generated</Badge>
                    </div>
                  )}

                  {selectedVideo.poster && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Poster:</span>
                      <Badge variant="secondary">Extracted</Badge>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Summary */}
      {uploadedVideos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-primary">
                  {uploadedVideos.length}
                </div>
                <div className="text-sm text-muted-foreground">Total Videos</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {uploadedVideos.filter(v => v.validationResult?.isValid).length}
                </div>
                <div className="text-sm text-muted-foreground">Valid Videos</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {uploadedVideos.filter(v => v.optimizationResult?.optimizedFile).length}
                </div>
                <div className="text-sm text-muted-foreground">Optimized</div>
              </div>
              
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {formatFileSize(uploadedVideos.reduce((total, video) => total + video.size, 0))}
                </div>
                <div className="text-sm text-muted-foreground">Total Size</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Test Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p>• <strong>Drag & Drop:</strong> Drag video files (MP4, MOV, AVI, MKV) onto the upload area</p>
            <p>• <strong>Click to Select:</strong> Click the upload area to open file browser</p>
            <p>• <strong>Preview:</strong> Click the eye icon on any uploaded video to preview with controls</p>
            <p>• <strong>Select:</strong> Click on a video card to select it and view details</p>
            <p>• <strong>Remove:</strong> Click the trash icon to remove a video from the list</p>
            <p>• <strong>Validation:</strong> Files are automatically validated for type, size, and integrity</p>
            <p>• <strong>Optimization:</strong> Videos are processed for thumbnails and poster frames</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default VideoUploadTest