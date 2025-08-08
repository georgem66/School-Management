import { NextRequest } from 'next/server'
import { createServerSupabaseClient, requireRole } from '@/lib/supabase-server'
import { 
  createSuccessResponse, 
  withErrorHandling, 
  ApiError
} from '@/lib/api-utils'

// POST /api/files/upload - Handle file uploads
async function uploadFile(request: NextRequest) {
  const profile = await requireRole(['admin', 'teacher'])
  const supabase = await createServerSupabaseClient()
  
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const type = formData.get('type') as string // 'avatar', 'document', 'assignment', etc.
    
    if (!file) {
      throw new ApiError('No file provided', 400)
    }
    
    // Validate file type and size
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      throw new ApiError('File too large. Maximum size is 10MB', 400)
    }
    
    // Create file path
    const fileExtension = file.name.split('.').pop()
    const fileName = `${profile.school_id}/${type}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExtension}`
    
    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('school-files')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      })
    
    if (uploadError) {
      throw new ApiError('Failed to upload file', 500)
    }
    
    // Get public URL
    const { data: urlData } = supabase.storage
      .from('school-files')
      .getPublicUrl(fileName)
    
    // Log the upload activity
    await supabase
      .from('activity_logs')
      .insert({
        school_id: profile.school_id,
        user_id: profile.id,
        action: 'file_upload',
        resource: 'files',
        metadata: {
          file_name: file.name,
          file_size: file.size,
          file_type: file.type,
          upload_path: fileName
        }
      })
    
    return createSuccessResponse({
      path: uploadData.path,
      url: urlData.publicUrl,
      size: file.size,
      type: file.type,
      name: file.name
    }, 'File uploaded successfully')
    
  } catch (error) {
    console.error('Upload error:', error)
    throw new ApiError('Failed to upload file', 500)
  }
}

export const POST = withErrorHandling(uploadFile)