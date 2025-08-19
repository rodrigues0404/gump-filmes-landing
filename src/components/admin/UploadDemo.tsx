import React from 'react'
import { MultiFileUpload } from './MultiFileUpload'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const UploadDemo: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Multi-File Upload Demo</CardTitle>
        </CardHeader>
        <CardContent>
          <MultiFileUpload
            acceptedTypes="all"
            maxFiles={10}
            maxFileSize={50 * 1024 * 1024} // 50MB
            maxConcurrentUploads={2}
            onUploadComplete={(files) => {
              console.log('Upload completed:', files)
            }}
            onQueueComplete={() => {
              console.log('All uploads completed!')
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default UploadDemo