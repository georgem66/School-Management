import { NextRequest } from 'next/server'
import { createServerSupabaseClient, requireRole } from '@/lib/supabase-server'
import { 
  createSuccessResponse, 
  withErrorHandling, 
  ApiError
} from '@/lib/api-utils'

// GET /api/students/export - Export students data
async function exportStudents(_request: NextRequest) {
  const profile = await requireRole(['admin', 'teacher'])
  const supabase = await createServerSupabaseClient()
  
  interface StudentExportData {
    student_id: string
    grade_level: string
    date_of_birth?: string
    address?: string
    profile: Array<{
      first_name: string
      last_name: string
      email: string
    }>
    parent: Array<{
      first_name: string
      last_name: string
      email: string
    }>
  }
  
  try {
    // Fetch all students for the school
    const { data: students, error } = await supabase
      .from('students')
      .select(`
        student_id,
        grade_level,
        date_of_birth,
        address,
        profile:profiles!students_profile_id_fkey(first_name, last_name, email),
        parent:profiles!students_parent_id_fkey(first_name, last_name, email)
      `)
      .eq('school_id', profile.school_id)
      .order('grade_level', { ascending: true })
      .order('student_id', { ascending: true })
    
    if (error) {
      throw new ApiError('Failed to fetch students for export', 500)
    }
    
    // Transform data for Excel export
    const exportData = (students as StudentExportData[])?.map(student => ({
      'Student ID': student.student_id,
      'First Name': student.profile?.[0]?.first_name || '',
      'Last Name': student.profile?.[0]?.last_name || '',
      'Email': student.profile?.[0]?.email || '',
      'Grade Level': student.grade_level,
      'Date of Birth': student.date_of_birth || '',
      'Address': student.address || '',
      'Parent Name': student.parent?.[0] 
        ? `${student.parent[0].first_name} ${student.parent[0].last_name}` 
        : '',
      'Parent Email': student.parent?.[0]?.email || '',
    })) || []
    
    // In a real implementation, you'd use a library like xlsx to create the file
    // For now, return JSON data that can be processed by the frontend
    
    return createSuccessResponse(exportData, 'Students data exported successfully')
    
  } catch (error) {
    console.error('Export error:', error)
    throw new ApiError('Failed to export students data', 500)
  }
}

export const GET = withErrorHandling(exportStudents)