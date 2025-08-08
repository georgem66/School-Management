import { createServerSupabaseClient } from '@/lib/supabase-server'
import { classSchema } from '@/lib/validations'
import { ApiError } from '@/lib/api-utils'
import type { Class } from '@/lib/validations'

export class ClassService {
  private supabase: ReturnType<typeof createServerSupabaseClient>

  constructor() {
    this.supabase = createServerSupabaseClient()
  }

  async createClass(
    schoolId: string,
    classData: Omit<Class, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Class> {
    const supabase = await this.supabase
    
    // Validate class data
    const validatedClass = classSchema.omit({ id: true }).parse({
      ...classData,
      school_id: schoolId
    })
    
    const { data: newClass, error } = await supabase
      .from('classes')
      .insert(validatedClass)
      .select(`
        *,
        teacher:profiles(*)
      `)
      .single()
    
    if (error || !newClass) {
      throw new ApiError('Failed to create class', 400)
    }
    
    // Create notification for assigned teacher
    if (validatedClass.teacher_id) {
      await supabase
        .from('notifications')
        .insert({
          school_id: schoolId,
          recipient_id: validatedClass.teacher_id,
          title: 'New Class Assignment',
          message: `You have been assigned to teach ${validatedClass.name} - ${validatedClass.subject}`,
          type: 'info'
        })
    }
    
    return newClass
  }

  async getClassById(id: string, schoolId: string): Promise<Class | null> {
    const supabase = await this.supabase
    
    const { data: classData, error } = await supabase
      .from('classes')
      .select(`
        *,
        teacher:profiles(*),
        assignments(*),
        students:students(
          *,
          profile:profiles(*)
        )
      `)
      .eq('id', id)
      .eq('school_id', schoolId)
      .single()
    
    if (error || !classData) {
      return null
    }
    
    return classData
  }

  async updateClass(
    id: string,
    schoolId: string,
    updates: Partial<Class>
  ): Promise<Class> {
    const supabase = await this.supabase
    
    // Validate updates
    const validatedUpdates = classSchema.partial().parse(updates)
    
    const { data: updatedClass, error } = await supabase
      .from('classes')
      .update(validatedUpdates)
      .eq('id', id)
      .eq('school_id', schoolId)
      .select(`
        *,
        teacher:profiles(*)
      `)
      .single()
    
    if (error || !updatedClass) {
      throw new ApiError('Failed to update class', 400)
    }
    
    return updatedClass
  }

  async deleteClass(id: string, schoolId: string): Promise<boolean> {
    const supabase = await this.supabase
    
    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', id)
      .eq('school_id', schoolId)
    
    return !error
  }

  async getClassesByTeacher(teacherId: string, schoolId: string): Promise<Class[]> {
    const supabase = await this.supabase
    
    const { data: classes, error } = await supabase
      .from('classes')
      .select(`
        *,
        assignments(id, title, due_date),
        _count:students(count)
      `)
      .eq('teacher_id', teacherId)
      .eq('school_id', schoolId)
    
    if (error) {
      throw new ApiError('Failed to fetch classes', 500)
    }
    
    return classes || []
  }

  async getClassesByGrade(gradeLevel: string, schoolId: string): Promise<Class[]> {
    const supabase = await this.supabase
    
    const { data: classes, error } = await supabase
      .from('classes')
      .select(`
        *,
        teacher:profiles(*)
      `)
      .eq('grade_level', gradeLevel)
      .eq('school_id', schoolId)
    
    if (error) {
      throw new ApiError('Failed to fetch classes', 500)
    }
    
    return classes || []
  }

  async assignTeacher(
    classId: string,
    teacherId: string,
    schoolId: string
  ): Promise<Class> {
    const supabase = await this.supabase
    
    const { data: updatedClass, error } = await supabase
      .from('classes')
      .update({ teacher_id: teacherId })
      .eq('id', classId)
      .eq('school_id', schoolId)
      .select(`
        *,
        teacher:profiles(*)
      `)
      .single()
    
    if (error || !updatedClass) {
      throw new ApiError('Failed to assign teacher', 400)
    }
    
    // Create notification
    await supabase
      .from('notifications')
      .insert({
        school_id: schoolId,
        recipient_id: teacherId,
        title: 'New Class Assignment',
        message: `You have been assigned to teach ${updatedClass.name} - ${updatedClass.subject}`,
        type: 'info'
      })
    
    return updatedClass
  }

  async getClassSchedule(classId: string, schoolId: string): Promise<Record<string, unknown> | null> {
    const supabase = await this.supabase
    
    const { data: classData, error } = await supabase
      .from('classes')
      .select('schedule')
      .eq('id', classId)
      .eq('school_id', schoolId)
      .single()
    
    if (error || !classData) {
      return null
    }
    
    return classData.schedule as Record<string, unknown>
  }

  async updateClassSchedule(
    classId: string,
    schoolId: string,
    schedule: Record<string, unknown>
  ): Promise<Class> {
    const supabase = await this.supabase
    
    const { data: updatedClass, error } = await supabase
      .from('classes')
      .update({ schedule })
      .eq('id', classId)
      .eq('school_id', schoolId)
      .select(`
        *,
        teacher:profiles(*)
      `)
      .single()
    
    if (error || !updatedClass) {
      throw new ApiError('Failed to update class schedule', 400)
    }
    
    return updatedClass
  }

  async getClassAttendanceStats(classId: string, schoolId: string): Promise<Record<string, number>> {
    const supabase = await this.supabase
    
    // This would be more complex in a real implementation
    // For now, returning a placeholder structure
    const { data: attendance, error } = await supabase
      .from('attendance')
      .select(`
        status,
        date,
        student:students(
          profile:profiles(first_name, last_name)
        )
      `)
      .eq('school_id', schoolId)
      .in('student_id', [
        supabase
          .from('students')
          .select('id')
          .eq('school_id', schoolId)
      ])
    
    if (error) {
      return { present: 0, absent: 0, tardy: 0 }
    }
    
    const stats = attendance?.reduce((acc, record) => {
      acc[record.status] = (acc[record.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    
    return {
      present: stats?.present || 0,
      absent: stats?.absent || 0,
      tardy: stats?.tardy || 0
    }
  }
}

export const classService = new ClassService()