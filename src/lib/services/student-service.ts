import { createServerSupabaseClient } from '@/lib/supabase-server'
import { studentSchema, createStudentRequestSchema } from '@/lib/validations'
import { ApiError } from '@/lib/api-utils'
import type { CreateStudentRequest, Student } from '@/lib/validations'

export class StudentService {
  private supabase: ReturnType<typeof createServerSupabaseClient>

  constructor() {
    this.supabase = createServerSupabaseClient()
  }

  async createStudent(
    schoolId: string, 
    request: CreateStudentRequest
  ): Promise<Student> {
    const supabase = await this.supabase
    
    // Validate request
    const validatedRequest = createStudentRequestSchema.parse(request)
    
    // Start transaction - Note: Supabase doesn't have explicit transactions in the client
    // In a real implementation, you would use database functions or RPC calls
    try {
      // First, create the user profile
      const profileData = {
        school_id: schoolId,
        email: validatedRequest.profile.email,
        first_name: validatedRequest.profile.first_name,
        last_name: validatedRequest.profile.last_name,
        role: 'student' as const,
      }
      
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .insert(profileData)
        .select()
        .single()
      
      if (profileError) {
        throw new ApiError('Failed to create student profile', 400)
      }
      
      // Then create the student record
      const studentData = {
        school_id: schoolId,
        profile_id: profile.id,
        student_id: validatedRequest.student.student_id,
        grade_level: validatedRequest.student.grade_level,
        date_of_birth: validatedRequest.student.date_of_birth,
        address: validatedRequest.student.address,
        parent_id: validatedRequest.student.parent_id,
      }
      
      const { data: student, error: studentError } = await supabase
        .from('students')
        .insert(studentData)
        .select(`
          *,
          profile:profiles(*)
        `)
        .single()
      
      if (studentError) {
        throw new ApiError('Failed to create student record', 400)
      }
      
      // Create welcome notification
      await supabase
        .from('notifications')
        .insert({
          school_id: schoolId,
          recipient_id: profile.id,
          title: 'Welcome to School Management System',
          message: `Welcome ${profile.first_name}! Your student account has been created.`,
          type: 'info'
        })
      
      // Note: In a real implementation with proper transactions, you would commit here
      
      return student
      
    } catch (error) {
      // Note: In a real implementation with proper transactions, you would rollback here
      throw error
    }
  }

  async getStudentById(id: string, schoolId: string): Promise<Student | null> {
    const supabase = await this.supabase
    
    const { data: student, error } = await supabase
      .from('students')
      .select(`
        *,
        profile:profiles(*),
        parent:profiles!students_parent_id_fkey(*),
        classes:classes(*),
        recent_attendance:attendance(*)
      `)
      .eq('id', id)
      .eq('school_id', schoolId)
      .single()
    
    if (error || !student) {
      return null
    }
    
    return student
  }

  async updateStudent(
    id: string,
    schoolId: string,
    updates: Partial<Student>
  ): Promise<Student> {
    const supabase = await this.supabase
    
    // Validate updates
    const validatedUpdates = studentSchema.partial().parse(updates)
    
    const { data: student, error } = await supabase
      .from('students')
      .update(validatedUpdates)
      .eq('id', id)
      .eq('school_id', schoolId)
      .select(`
        *,
        profile:profiles(*)
      `)
      .single()
    
    if (error || !student) {
      throw new ApiError('Failed to update student', 400)
    }
    
    return student
  }

  async deleteStudent(id: string, schoolId: string): Promise<boolean> {
    const supabase = await this.supabase
    
    // Soft delete by updating profile status
    const { error } = await supabase
      .from('profiles')
      .update({ 
        email: `deleted_${Date.now()}_${Math.random().toString(36).substr(2, 9)}@deleted.local`
      })
      .eq('id', id)
      .in('id', [
        supabase
          .from('students')
          .select('profile_id')
          .eq('school_id', schoolId)
          .eq('id', id)
          .single()
          .then(({ data }) => data?.profile_id)
      ])
    
    return !error
  }

  async getStudentAttendanceRate(studentId: string, days: number = 30): Promise<number> {
    const supabase = await this.supabase
    
    const { data: rate } = await supabase.rpc('get_student_attendance_rate', {
      student_uuid: studentId,
      days_back: days
    })
    
    return rate || 0
  }

  async bulkCreateStudents(
    schoolId: string,
    students: CreateStudentRequest[]
  ): Promise<{ success: Student[]; errors: { student: CreateStudentRequest; error: string }[] }> {
    const success: Student[] = []
    const errors: { student: CreateStudentRequest; error: string }[] = []
    
    for (const studentRequest of students) {
      try {
        const student = await this.createStudent(schoolId, studentRequest)
        success.push(student)
      } catch (error) {
        errors.push({
          student: studentRequest,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }
    
    return { success, errors }
  }

  async getStudentsByParent(parentId: string, schoolId: string): Promise<Student[]> {
    const supabase = await this.supabase
    
    const { data: students, error } = await supabase
      .from('students')
      .select(`
        *,
        profile:profiles(*),
        recent_attendance:attendance(*)
      `)
      .eq('parent_id', parentId)
      .eq('school_id', schoolId)
    
    if (error) {
      throw new ApiError('Failed to fetch students', 500)
    }
    
    return students || []
  }

  async promoteStudents(
    studentIds: string[],
    newGradeLevel: string,
    schoolId: string
  ): Promise<Student[]> {
    const supabase = await this.supabase
    
    const { data: students, error } = await supabase
      .from('students')
      .update({ grade_level: newGradeLevel })
      .in('id', studentIds)
      .eq('school_id', schoolId)
      .select(`
        *,
        profile:profiles(*)
      `)
    
    if (error || !students) {
      throw new ApiError('Failed to promote students', 400)
    }
    
    return students
  }
}

export const studentService = new StudentService()