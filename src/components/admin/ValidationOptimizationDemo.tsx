import React, { useState } from 'react'
import { validateFile, FileValidationResult } from '@/lib/fileValidation'
import { optimizeFile, OptimizationResult } from '@/lib/fileOptimization'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react'

export const ValidationOptimizationDemo: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [validationResult, setValidationResult] = useState<FileValidationResult | null>(null)
  const [optimizationResult, setOptimizationResult] = useState<OptimizationResult | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setValidationResult(null)
      setOptimizationResult(null)
    }
  }

  const handleValidate = async () => {
    if (!selectedFile) return

    setIsProcessing(true)
    try {
      const result = await validateFile(selectedFile, {
        maxFileSize: 50 * 1024 * 1024, // 50MB
        minResolution: { width: 100, height: 100 },
        maxResolution: { width: 4000, height: 4000 }
      })
      setValidationResult(result)
    } catch (error) {
      console.error('Validation failed:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleOptimize = async () => {
    if (!selectedFile) return

    setIsProcessing(true)
    try {
      const result = await optimizeFile(selectedFile, {
        quality: 0.8,
        maxWidth: 1920,
        maxHeight: 1080
      })
      setOptimizationResult(result)
    } catch (error) {
      console.error('Optimization failed:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>File Validation & Optimization Demo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Input
              type="file"
              accept="image/*,video/*"
              onChange={handleFileSelect}
              className="mb-4"
            />
          </div>

          {selectedFile && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <h3 className="font-medium mb-2">Selected File</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>Name: {selectedFile.name}</div>
                  <div>Size: {formatFileSize(selectedFile.size)}</div>
                  <div>Type: {selectedFile.type}</div>
                  <div>Last Modified: {new Date(selectedFile.lastModified).toLocaleString()}</div>
                </div>
              </div>

              <div className="flex space-x-4">
                <Button 
                  onClick={handleValidate} 
                  disabled={isProcessing}
                  variant="outline"
                >
                  {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Validate File
                </Button>
                <Button 
                  onClick={handleOptimize} 
                  disabled={isProcessing}
                  variant="outline"
                >
                  {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Optimize File
                </Button>
              </div>
            </div>
          )}

          {validationResult && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  {validationResult.isValid ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  )}
                  <span>Validation Result</span>
                  <Badge variant={validationResult.isValid ? "default" : "destructive"}>
                    {validationResult.isValid ? "Valid" : "Invalid"}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {validationResult.errors.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-red-600">Errors:</h4>
                    {validationResult.errors.map((error, index) => (
                      <Alert key={index} variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>{error.code}:</strong> {error.message}
                        </AlertDescription>
                      </Alert>
                    ))}
                  </div>
                )}

                {validationResult.warnings.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-orange-600">Warnings:</h4>
                    {validationResult.warnings.map((warning, index) => (
                      <Alert key={index}>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>{warning.code}:</strong> {warning.message}
                          {warning.suggestion && (
                            <div className="mt-1 text-sm text-muted-foreground">
                              Suggestion: {warning.suggestion}
                            </div>
                          )}
                        </AlertDescription>
                      </Alert>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {optimizationResult && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span>Optimization Result</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">Original File</h4>
                    <div className="text-sm space-y-1">
                      <div>Size: {formatFileSize(optimizationResult.metadata.originalSize)}</div>
                      {optimizationResult.metadata.dimensions && (
                        <div>
                          Dimensions: {optimizationResult.metadata.dimensions.width}x{optimizationResult.metadata.dimensions.height}
                        </div>
                      )}
                    </div>
                  </div>

                  {optimizationResult.optimizedFile && (
                    <div>
                      <h4 className="font-medium mb-2">Optimized File</h4>
                      <div className="text-sm space-y-1">
                        <div>Size: {formatFileSize(optimizationResult.metadata.optimizedSize || 0)}</div>
                        {optimizationResult.metadata.compressionRatio && (
                          <div>
                            Compression: {optimizationResult.metadata.compressionRatio.toFixed(2)}x smaller
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {optimizationResult.thumbnail && (
                  <div>
                    <h4 className="font-medium mb-2">Generated Thumbnail</h4>
                    <div className="text-sm">
                      Size: {formatFileSize(optimizationResult.thumbnail.size)}
                    </div>
                  </div>
                )}

                {optimizationResult.poster && (
                  <div>
                    <h4 className="font-medium mb-2">Extracted Poster</h4>
                    <div className="text-sm">
                      Size: {formatFileSize(optimizationResult.poster.size)}
                    </div>
                  </div>
                )}

                {optimizationResult.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Optimization failed: {optimizationResult.error}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default ValidationOptimizationDemo