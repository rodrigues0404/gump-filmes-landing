import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { checkStorageAccess, createProjectsBucket } from '@/services/uploadService'

export const StorageTest: React.FC = () => {
  const [isChecking, setIsChecking] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [result, setResult] = useState<{
    type: 'success' | 'error' | 'info'
    message: string
  } | null>(null)

  const handleCheckAccess = async () => {
    setIsChecking(true)
    setResult(null)
    
    try {
      const hasAccess = await checkStorageAccess()
      
      if (hasAccess) {
        setResult({
          type: 'success',
          message: 'Storage access verified! The "projects" bucket exists and is accessible.'
        })
      } else {
        setResult({
          type: 'error',
          message: 'Storage access failed. The "projects" bucket may not exist or is not accessible.'
        })
      }
    } catch (error) {
      setResult({
        type: 'error',
        message: `Error checking storage: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    } finally {
      setIsChecking(false)
    }
  }

  const handleCreateBucket = async () => {
    setIsCreating(true)
    setResult(null)
    
    try {
      const created = await createProjectsBucket()
      
      if (created) {
        setResult({
          type: 'success',
          message: 'Bucket "projects" created successfully!'
        })
      } else {
        setResult({
          type: 'error',
          message: 'Failed to create bucket. Check console for details.'
        })
      }
    } catch (error) {
      setResult({
        type: 'error',
        message: `Error creating bucket: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    } finally {
      setIsCreating(false)
    }
  }

  const getAlertVariant = (type: string) => {
    switch (type) {
      case 'success':
        return 'default'
      case 'error':
        return 'destructive'
      default:
        return 'default'
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-4 w-4" />
      case 'error':
        return <AlertCircle className="h-4 w-4" />
      default:
        return <AlertCircle className="h-4 w-4" />
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Supabase Storage Test</CardTitle>
        <p className="text-sm text-muted-foreground">
          Test your Supabase storage configuration before uploading files
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex space-x-2">
          <Button
            onClick={handleCheckAccess}
            disabled={isChecking}
            variant="outline"
          >
            {isChecking ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Checking...
              </>
            ) : (
              'Check Storage Access'
            )}
          </Button>
          
          <Button
            onClick={handleCreateBucket}
            disabled={isCreating}
            variant="outline"
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              'Create Projects Bucket'
            )}
          </Button>
        </div>

        {result && (
          <Alert variant={getAlertVariant(result.type)}>
            {getIcon(result.type)}
            <AlertDescription>
              {result.message}
            </AlertDescription>
          </Alert>
        )}

        <div className="text-sm text-muted-foreground space-y-2">
          <p><strong>Instructions:</strong></p>
          <ol className="list-decimal list-inside space-y-1">
            <li>First, click "Check Storage Access" to verify your Supabase connection</li>
            <li>If the bucket doesn't exist, click "Create Projects Bucket"</li>
            <li>Make sure your Supabase project has the correct RLS policies for storage</li>
            <li>Check that your environment variables are correctly set</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  )
}

export default StorageTest