import { NextRequest } from 'next/server'
import { createServerSupabaseClient, requireRole } from '@/lib/supabase-server'
import { 
  createSuccessResponse, 
  withErrorHandling, 
  validateQueryParams,
  calculatePagination,
  ApiError
} from '@/lib/api-utils'

// GET /api/assignments - List assignments with pagination and search
async function getAssignments(request: NextRequest) {
  const profile = await requireRole(['admin', 'teacher', 'student'])
  const supabase = await createServerSupabaseClient()
  
  const { searchParams } = new URL(request.url)
  const { pagination, sort, filter } = validateQueryParams(searchParams)
  
  let query = supabase
    .from('assignments')
    .select(`
      *,
      class:classes(*),
      teacher:classes(teacher:profiles(*))
    `, { count: 'exact' })
    .eq('school_id', profile.school_id)
  
  // If user is a teacher, only show assignments for their classes
  if (profile.role === 'teacher') {
    query = query.eq('classes.teacher_id', profile.id)
  }
  
  // Apply search
  if (filter.search) {
    const searchConditions = ['title', 'description']
      .map(field => `${field}.ilike.%${filter.search}%`)
      .join(',')
    query = query.or(searchConditions)
  }
  
  // Apply status filter for due/overdue
  if (filter.status) {
    const now = new Date().toISOString()
    if (filter.status === 'overdue') {
      query = query.lt('due_date', now)
    } else if (filter.status === 'upcoming') {
      query = query.gte('due_date', now)
    }
  }
  
  // Apply sorting
  if (sort.sort_by) {
    query = query.order(sort.sort_by, { ascending: sort.sort_order === 'asc' })
  } else {
    query = query.order('due_date', { ascending: true })
  }
  
  // Apply pagination
  const { offset } = calculatePagination(pagination.page, pagination.limit, 0)
  query = query.range(offset, offset + pagination.limit - 1)
  
  const { data: assignments, error, count } = await query
  
  if (error) {
    throw new ApiError('Failed to fetch assignments', 500)
  }
  
  const paginationInfo = calculatePagination(pagination.page, pagination.limit, count || 0)
  
  return createSuccessResponse(assignments, 'Assignments retrieved successfully', paginationInfo)
}

export const GET = withErrorHandling(getAssignments)