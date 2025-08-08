import { z } from 'zod'

// Base schemas
export const schoolSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, 'School name is required').max(255),
  subdomain: z.string()
    .min(3, 'Subdomain must be at least 3 characters')
    .max(100, 'Subdomain must not exceed 100 characters')
    .regex(/^[a-z0-9-]+$/, 'Subdomain can only contain lowercase letters, numbers, and hyphens'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
})

export const profileSchema = z.object({
  id: z.string().uuid().optional(),
  school_id: z.string().uuid(),
  email: z.string().email('Valid email is required'),
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  role: z.enum(['admin', 'teacher', 'student', 'parent']),
  avatar_url: z.string().url().optional(),
})

export const studentSchema = z.object({
  id: z.string().uuid().optional(),
  school_id: z.string().uuid(),
  profile_id: z.string().uuid(),
  student_id: z.string().min(1, 'Student ID is required').max(50),
  grade_level: z.string().min(1, 'Grade level is required').max(20),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format').optional(),
  address: z.string().optional(),
  parent_id: z.string().uuid().optional(),
})

export const classSchema = z.object({
  id: z.string().uuid().optional(),
  school_id: z.string().uuid(),
  name: z.string().min(1, 'Class name is required').max(255),
  grade_level: z.string().min(1, 'Grade level is required').max(20),
  subject: z.string().min(1, 'Subject is required').max(100),
  teacher_id: z.string().uuid().optional(),
  schedule: z.record(z.string(), z.unknown()).optional(),
})

export const assignmentSchema = z.object({
  id: z.string().uuid().optional(),
  school_id: z.string().uuid(),
  class_id: z.string().uuid(),
  title: z.string().min(1, 'Assignment title is required').max(255),
  description: z.string().optional(),
  due_date: z.string().datetime('Invalid date format'),
  total_points: z.number().int().min(1, 'Points must be at least 1').default(100),
})

export const attendanceSchema = z.object({
  id: z.string().uuid().optional(),
  school_id: z.string().uuid(),
  student_id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  status: z.enum(['present', 'absent', 'tardy']),
})

export const feeSchema = z.object({
  id: z.string().uuid().optional(),
  school_id: z.string().uuid(),
  student_id: z.string().uuid(),
  fee_type: z.string().min(1, 'Fee type is required').max(100),
  amount: z.number().positive('Amount must be positive').multipleOf(0.01),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  status: z.enum(['paid', 'pending', 'overdue']).default('pending'),
})

export const notificationSchema = z.object({
  id: z.string().uuid().optional(),
  school_id: z.string().uuid(),
  recipient_id: z.string().uuid(),
  title: z.string().min(1, 'Title is required').max(255),
  message: z.string().min(1, 'Message is required'),
  type: z.enum(['info', 'warning', 'error', 'success']).default('info'),
})

// API request schemas
export const createSchoolRequestSchema = z.object({
  school: schoolSchema.omit({ id: true }),
  admin: z.object({
    email: z.string().email(),
    first_name: z.string().min(1).max(100),
    last_name: z.string().min(1).max(100),
    password: z.string().min(8, 'Password must be at least 8 characters'),
  }),
})

export const updateProfileRequestSchema = profileSchema.partial().omit({ id: true, school_id: true })

export const createStudentRequestSchema = z.object({
  profile: z.object({
    email: z.string().email(),
    first_name: z.string().min(1).max(100),
    last_name: z.string().min(1).max(100),
  }),
  student: studentSchema.omit({ id: true, school_id: true, profile_id: true }),
})

export const bulkAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  attendance: z.array(z.object({
    student_id: z.string().uuid(),
    status: z.enum(['present', 'absent', 'tardy']),
  })),
})

// Query parameter schemas
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export const sortSchema = z.object({
  sort_by: z.string().optional(),
  sort_order: z.enum(['asc', 'desc']).default('asc'),
})

export const filterSchema = z.object({
  search: z.string().optional(),
  role: z.enum(['admin', 'teacher', 'student', 'parent']).optional(),
  grade_level: z.string().optional(),
  status: z.string().optional(),
})

// Response schemas
export const apiResponseSchema = z.object({
  data: z.any().optional(),
  error: z.string().optional(),
  message: z.string().optional(),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    pages: z.number(),
  }).optional(),
})

// Type exports
export type School = z.infer<typeof schoolSchema>
export type Profile = z.infer<typeof profileSchema>
export type Student = z.infer<typeof studentSchema>
export type Class = z.infer<typeof classSchema>
export type Assignment = z.infer<typeof assignmentSchema>
export type Attendance = z.infer<typeof attendanceSchema>
export type Fee = z.infer<typeof feeSchema>
export type Notification = z.infer<typeof notificationSchema>

export type CreateSchoolRequest = z.infer<typeof createSchoolRequestSchema>
export type CreateStudentRequest = z.infer<typeof createStudentRequestSchema>
export type BulkAttendance = z.infer<typeof bulkAttendanceSchema>

export type PaginationParams = z.infer<typeof paginationSchema>
export type SortParams = z.infer<typeof sortSchema>
export type FilterParams = z.infer<typeof filterSchema>
export type ApiResponse = z.infer<typeof apiResponseSchema>