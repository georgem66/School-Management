import { NextRequest } from 'next/server'
import { createServerSupabaseClient, requireRole } from '@/lib/supabase-server'
import { 
  createSuccessResponse, 
  withErrorHandling, 
  validateQueryParams,
  calculatePagination,
  ApiError
} from '@/lib/api-utils'

// GET /api/classes - List classes with pagination and search
async function getClasses(request: NextRequest) {
  const profile = await requireRole(['admin', 'teacher', 'student'])
  const supabase = await createServerSupabaseClient()
  
  const { searchParams } = new URL(request.url)
  const { pagination, sort, filter } = validateQueryParams(searchParams)
  
  let query = supabase
    .from('classes')
    .select(`
      *,
      teacher:profiles(*),
      assignments(id, title, due_date),
      _count:students(count)
    `, { count: 'exact' })
    .eq('school_id', profile.school_id)
  
  // If user is a teacher, only show their classes
  if (profile.role === 'teacher') {
    query = query.eq('teacher_id', profile.id)
  }
  
  // Apply search
  if (filter.search) {
    const searchConditions = ['name', 'subject']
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
    query = query.order('name', { ascending: true })
  }
  
  // Apply pagination
  const { offset } = calculatePagination(pagination.page, pagination.limit, 0)
  query = query.range(offset, offset + pagination.limit - 1)
  
  const { data: classes, error, count } = await query
  
  if (error) {
    throw new ApiError('Failed to fetch classes', 500)
  }
  
  const paginationInfo = calculatePagination(pagination.page, pagination.limit, count || 0)
  
  return createSuccessResponse(classes, 'Classes retrieved successfully', paginationInfo)
}

export const GET = withErrorHandling(getClasses)