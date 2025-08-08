import { NextRequest, NextResponse } from 'next/server'
import { ZodSchema } from 'zod'
import { apiResponseSchema, paginationSchema, sortSchema, filterSchema } from './validations'

export class ApiError extends Error {
  constructor(
    public message: string,
    public status: number = 500,
    public code?: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function createApiResponse(
  data?: unknown,
  message?: string,
  pagination?: Record<string, unknown>
) {
  return apiResponseSchema.parse({
    data,
    message,
    pagination,
  })
}

export function createErrorResponse(
  error: string,
  status: number = 500
) {
  return NextResponse.json(
    { error },
    { status }
  )
}

export function createSuccessResponse(
  data?: unknown,
  message?: string,
  pagination?: Record<string, unknown>,
  status: number = 200
) {
  return NextResponse.json(
    createApiResponse(data, message, pagination),
    { status }
  )
}

export async function validateRequestBody<T>(
  request: NextRequest,
  schema: ZodSchema<T>
): Promise<T> {
  try {
    const body = await request.json()
    return schema.parse(body)
  } catch (error) {
    if (error instanceof Error) {
      throw new ApiError(`Invalid request body: ${error.message}`, 400)
    }
    throw new ApiError('Invalid request body', 400)
  }
}

export function validateQueryParams(searchParams: URLSearchParams) {
  const pagination = paginationSchema.parse({
    page: searchParams.get('page'),
    limit: searchParams.get('limit'),
  })

  const sort = sortSchema.parse({
    sort_by: searchParams.get('sort_by'),
    sort_order: searchParams.get('sort_order'),
  })

  const filter = filterSchema.parse({
    search: searchParams.get('search'),
    role: searchParams.get('role'),
    grade_level: searchParams.get('grade_level'),
    status: searchParams.get('status'),
  })

  return { pagination, sort, filter }
}

export function calculatePagination(
  page: number,
  limit: number,
  total: number
) {
  const pages = Math.ceil(total / limit)
  const offset = (page - 1) * limit

  return {
    page,
    limit,
    total,
    pages,
    offset,
    hasNext: page < pages,
    hasPrev: page > 1,
  }
}

export async function handleApiError(error: unknown) {
  console.error('API Error:', error)

  if (error instanceof ApiError) {
    return createErrorResponse(error.message, error.status)
  }

  if (error instanceof Error) {
    // Check for specific database errors
    if (error.message.includes('duplicate key value')) {
      return createErrorResponse('A record with this information already exists', 409)
    }

    if (error.message.includes('foreign key constraint')) {
      return createErrorResponse('Referenced record does not exist', 400)
    }

    if (error.message.includes('not-null constraint')) {
      return createErrorResponse('Required field is missing', 400)
    }

    return createErrorResponse(error.message, 500)
  }

  return createErrorResponse('Internal server error', 500)
}

export function withErrorHandling(handler: (request: NextRequest) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    try {
      return await handler(request)
    } catch (error) {
      return handleApiError(error)
    }
  }
}

// Rate limiting helper (basic implementation)
const requestCounts = new Map<string, { count: number; resetTime: number }>()

export function checkRateLimit(
  identifier: string,
  limit: number = 100,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): boolean {
  const now = Date.now()
  const record = requestCounts.get(identifier)

  if (!record || now > record.resetTime) {
    requestCounts.set(identifier, { count: 1, resetTime: now + windowMs })
    return true
  }

  if (record.count >= limit) {
    return false
  }

  record.count++
  return true
}

// Search helper
export function buildSearchQuery<T>(
  query: T & { or?: (conditions: string) => T },
  searchTerm?: string,
  searchFields: string[] = ['name', 'email', 'first_name', 'last_name']
): T {
  if (!searchTerm || !query.or) return query

  // For PostgreSQL full-text search
  const searchConditions = searchFields
    .map(field => `${field}.ilike.%${searchTerm}%`)
    .join(',')

  return query.or(searchConditions)
}

// Audit logging helper
export async function logActivity(
  supabase: { from: (table: string) => { insert: (data: Record<string, unknown>) => Promise<unknown> } },
  schoolId: string,
  userId: string,
  action: string,
  resource: string,
  resourceId?: string,
  metadata?: Record<string, unknown>
) {
  try {
    await supabase
      .from('activity_logs')
      .insert({
        school_id: schoolId,
        user_id: userId,
        action,
        resource,
        resource_id: resourceId,
        metadata,
      })
  } catch (error) {
    console.error('Failed to log activity:', error)
    // Don't throw - logging failures shouldn't break the main operation
  }
}