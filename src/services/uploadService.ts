import { supabase, STORAGE_BUCKET, getProjectPath } from '@/lib/supabase'

// Função para sanitizar nomes de arquivos
const sanitizeFileName = (fileName: string): string => {
  // Extrair extensão
  const lastDotIndex = fileName.lastIndexOf('.')
  const name = lastDotIndex > -1 ? fileName.slice(0, lastDotIndex) : fileName
  const extension = lastDotIndex > -1 ? fileName.slice(lastDotIndex) : ''
  
  // Sanitizar o nome
  const sanitizedName = name
    .normalize('NFD') // Decompor caracteres acentuados
    .replace(/[\u0300-\u036f]/g, '') // Remover diacríticos (acentos)
    .replace(/[^a-zA-Z0-9\-_]/g, '-') // Substituir caracteres especiais por hífen
    .replace(/-+/g, '-') // Substituir múltiplos hífens por um só
    .replace(/^-|-$/g, '') // Remover hífens do início e fim
    .toLowerCase()
  
  return sanitizedName + extension.toLowerCase()
}

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}

export interface UploadResult {
  path: string
  publicUrl: string
  size: number
}

export interface UploadOptions {
  projectId?: string
  onProgress?: (progress: UploadProgress) => void
  signal?: AbortSignal
}

/**
 * Upload a file to Supabase Storage
 */
export const uploadFileToStorage = async (
  file: File,
  options: UploadOptions = {}
): Promise<UploadResult> => {
  const { projectId, onProgress, signal } = options
  
  // Generate unique filename with sanitization
  const timestamp = Date.now()
  const randomId = Math.random().toString(36).substr(2, 9)
  const sanitizedName = sanitizeFileName(file.name)
  const filename = `${timestamp}-${randomId}-${sanitizedName}`
  
  // Determine upload path
  let uploadPath: string
  if (projectId) {
    const paths = getProjectPath(projectId)
    const isVideo = file.type.startsWith('video/')
    uploadPath = isVideo ? `${paths.videos}${filename}` : `${paths.root}${filename}`
  } else {
    // Default path for files without project
    uploadPath = `uploads/${filename}`
  }
  
  console.log('📤 Uploading file to:', uploadPath)
  
  // Check if upload was aborted
  if (signal?.aborted) {
    throw new Error('Upload cancelled')
  }
  
  // Start progress tracking
  if (onProgress) {
    onProgress({ loaded: 0, total: file.size, percentage: 0 })
  }
  
  try {
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(uploadPath, file, {
        upsert: false, // Don't overwrite existing files
      })
    
    if (error) {
      console.error('❌ Upload error:', error)
      
      // Handle specific error cases
      if (error.message.includes('Bucket not found')) {
        throw new Error(`Storage bucket "${STORAGE_BUCKET}" not found. Please create it in Supabase Dashboard.`)
      }
      if (error.message.includes('not allowed')) {
        throw new Error('Upload not allowed. Please check your Supabase storage policies.')
      }
      if (error.message.includes('already exists')) {
        throw new Error('File already exists. Please rename the file or enable overwrite.')
      }
      
      throw new Error(`Upload failed: ${error.message}`)
    }
    
    if (!data) {
      throw new Error('Upload failed: No data returned')
    }
    
    console.log('✅ Upload successful:', data)
    
    // Get public URL
    const { data: urlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(uploadPath)
    
    // Final progress update
    if (onProgress) {
      onProgress({ loaded: file.size, total: file.size, percentage: 100 })
    }
    
    return {
      path: data.path,
      publicUrl: urlData.publicUrl,
      size: file.size
    }
    
  } catch (error) {
    console.error('❌ Upload failed:', error)
    throw error
  }
}

/**
 * Upload multiple files with progress tracking
 */
export const uploadMultipleFiles = async (
  files: File[],
  options: UploadOptions = {}
): Promise<UploadResult[]> => {
  const results: UploadResult[] = []
  
  for (const file of files) {
    if (options.signal?.aborted) {
      throw new Error('Upload cancelled')
    }
    
    const result = await uploadFileToStorage(file, options)
    results.push(result)
  }
  
  return results
}

/**
 * Delete a file from storage
 */
export const deleteFileFromStorage = async (path: string): Promise<void> => {
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([path])
  
  if (error) {
    console.error('❌ Delete error:', error)
    throw new Error(`Delete failed: ${error.message}`)
  }
  
  console.log('✅ File deleted:', path)
}

/**
 * Check if the storage bucket exists and is accessible
 */
export const checkStorageAccess = async (): Promise<boolean> => {
  try {
    // Instead of listBuckets (which may require admin permissions),
    // try to list files in the bucket to check if it's accessible
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list('', { limit: 1 })
    
    if (error) {
      console.error('❌ Error checking storage access:', error)
      
      // If the error is about bucket not found, that's definitive
      if (error.message.includes('Bucket not found')) {
        console.error(`❌ Bucket "${STORAGE_BUCKET}" not found`)
        return false
      }
      
      // Other errors might be permission-related but bucket could still exist
      console.warn('⚠️ Storage access check had errors, but bucket might exist:', error.message)
      return true // Assume it exists and let the upload attempt reveal the real issue
    }
    
    console.log('✅ Storage access verified. Bucket is accessible:', STORAGE_BUCKET)
    return true
    
  } catch (error) {
    console.error('❌ Error checking storage access:', error)
    return false
  }
}

/**
 * Create the projects bucket if it doesn't exist
 */
export const createProjectsBucket = async (): Promise<boolean> => {
  try {
    const { data, error } = await supabase.storage.createBucket(STORAGE_BUCKET, {
      public: true,
      allowedMimeTypes: ['image/*', 'video/*'],
      fileSizeLimit: 100 * 1024 * 1024 // 100MB
    })
    
    if (error) {
      console.error('❌ Error creating bucket:', error)
      return false
    }
    
    console.log('✅ Bucket created successfully:', data)
    return true
    
  } catch (error) {
    console.error('❌ Error creating bucket:', error)
    return false
  }
}