import { NextRequest } from 'next/server'
import { createServerSupabaseClient, requireRole } from '@/lib/supabase-server'
import { 
  createSuccessResponse, 
  withErrorHandling,
  ApiError
} from '@/lib/api-utils'

// GET /api/dashboard - Get dashboard statistics and recent activities
async function getDashboardData(_request: NextRequest) {
  const profile = await requireRole(['admin', 'teacher', 'student', 'parent'])
  const supabase = await createServerSupabaseClient()
  
  try {
    // Get school statistics using our database function
    const { data: stats } = await supabase.rpc('get_school_statistics', {
      school_uuid: profile.school_id
    })
    
    // Get recent activities
    const { data: activities } = await supabase.rpc('get_recent_activities', {
      school_uuid: profile.school_id,
      limit_count: 10
    })
    
    // Get user-specific data based on role
    let roleSpecificData = {}
    
    if (profile.role === 'admin' || profile.role === 'teacher') {
      // Get alerts and notifications
      const { data: alerts } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', profile.id)
        .is('read_at', null)
        .order('created_at', { ascending: false })
        .limit(5)
      
      roleSpecificData = { alerts }
    }
    
    if (profile.role === 'student') {
      // Get student-specific data: assignments, classes
      const { data: myClasses } = await supabase
        .from('classes')
        .select(`
          *,
          assignments(id, title, due_date)
        `)
        .eq('school_id', profile.school_id)
        .limit(5)
      
      roleSpecificData = { classes: myClasses }
    }
    
    if (profile.role === 'parent') {
      // Get children data
      const { data: children } = await supabase
        .from('students')
        .select(`
          *,
          profile:profiles(*),
          recent_attendance:attendance(*)
        `)
        .eq('parent_id', profile.id)
        .limit(5)
      
      roleSpecificData = { children }
    }
    
    const dashboardData = {
      statistics: stats?.[0] || {
        total_students: 0,
        total_classes: 0,
        total_teachers: 0,
        attendance_rate: 0,
        pending_fees: 0,
        overdue_fees: 0
      },
      activities: activities || [],
      profile,
      ...roleSpecificData
    }
    
    return createSuccessResponse(dashboardData, 'Dashboard data retrieved successfully')
    
  } catch (error) {
    console.error('Dashboard data error:', error)
    throw new ApiError('Failed to fetch dashboard data', 500)
  }
}

export const GET = withErrorHandling(getDashboardData)