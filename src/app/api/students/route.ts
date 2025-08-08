import { NextRequest } from 'next/server'
import { createServerSupabaseClient, requireRole } from '@/lib/supabase-server'
import { 
  createSuccessResponse, 
  withErrorHandling,
  validateQueryParams,
  calculatePagination,
  ApiError
} from '@/lib/api-utils'

// GET /api/students - List students with pagination and search
async function getStudents(request: NextRequest) {
  const profile = await requireRole(['admin', 'teacher'])
  const supabase = await createServerSupabaseClient()
  
  const { searchParams } = new URL(request.url)
  const { pagination, sort, filter } = validateQueryParams(searchParams)
  
  let query = supabase
    .from('students')
    .select(`
      *,
      profile:profiles(*),
      parent:profiles!students_parent_id_fkey(*),
      attendance(id)
    `, { count: 'exact' })
    .eq('school_id', profile.school_id)
  
  // Apply search
  if (filter.search) {
    const searchConditions = ['profile.first_name', 'profile.last_name', 'student_id']
      .map(field => `${field}.ilike.%${filter.search}%`)
      .join(',')
    query = query.or(searchConditions)
  }
  
  // Apply filters
  if (filter.grade_level) {
    query = query.eq('grade_level', filter.grade_level)
  }
  
  // Apply sorting
  if (sort.sort_by) {
    query = query.order(sort.sort_by, { ascending: sort.sort_order === 'asc' })
  } else {
    query = query.order('created_at', { ascending: false })
  }
  
  // Apply pagination
  const { offset } = calculatePagination(pagination.page, pagination.limit, 0)
  query = query.range(offset, offset + pagination.limit - 1)
  
  const { data: students, error, count } = await query
  
  if (error) {
    throw new ApiError('Failed to fetch students', 500)
  }
  
  const paginationInfo = calculatePagination(pagination.page, pagination.limit, count || 0)
  
  return createSuccessResponse(students, 'Students retrieved successfully', paginationInfo)
}

export const GET = withErrorHandling(getStudents)