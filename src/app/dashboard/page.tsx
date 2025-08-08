'use client'

import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, BookOpen, Calendar, DollarSign, TrendingUp, AlertCircle } from 'lucide-react'

// Mock user data - in a real app, this would come from authentication
const mockUser = {
  name: 'John Smith',
  email: 'admin@demo.com',
  role: 'admin' as const,
  school: 'Demo High School'
}

const stats = [
  {
    title: 'Total Students',
    value: '1,234',
    change: '+12%',
    changeType: 'positive',
    icon: Users,
  },
  {
    title: 'Active Classes',
    value: '45',
    change: '+3%',
    changeType: 'positive',
    icon: BookOpen,
  },
  {
    title: 'Attendance Rate',
    value: '94.2%',
    change: '+2.1%',
    changeType: 'positive',
    icon: Calendar,
  },
  {
    title: 'Fee Collection',
    value: '$45,670',
    change: '-5%',
    changeType: 'negative',
    icon: DollarSign,
  },
]

const recentActivities = [
  {
    title: 'New student enrollment',
    description: 'Sarah Johnson enrolled in Grade 10',
    time: '2 minutes ago',
  },
  {
    title: 'Assignment submitted',
    description: 'Math Quiz - 23 submissions received',
    time: '1 hour ago',
  },
  {
    title: 'Fee payment received',
    description: 'John Doe - Tuition payment of $500',
    time: '3 hours ago',
  },
  {
    title: 'Parent meeting scheduled',
    description: 'Parent-teacher conference for Grade 8',
    time: '5 hours ago',
  },
]

const alerts = [
  {
    title: 'Low attendance alert',
    description: 'Grade 9B has 78% attendance this week',
    type: 'warning',
  },
  {
    title: 'Overdue fees',
    description: '12 students have pending fee payments',
    type: 'error',
  },
  {
    title: 'Exam schedule pending',
    description: 'Mid-term exam schedule needs approval',
    type: 'info',
  },
]

export default function DashboardPage() {
  return (
    <DashboardLayout user={mockUser}>
      <div className="space-y-8">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome back, {mockUser.name}. Here&apos;s what&apos;s happening at your school today.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {stat.title}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className={`text-xs flex items-center mt-1 ${
                  stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                }`}>
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {stat.change} from last month
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activities */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activities</CardTitle>
                <CardDescription>Latest updates from your school</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentActivities.map((activity, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50">
                      <div className="w-2 h-2 rounded-full bg-blue-500 mt-2"></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {activity.title}
                        </p>
                        <p className="text-sm text-gray-600">
                          {activity.description}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {activity.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Alerts */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Alerts & Notifications</CardTitle>
                <CardDescription>Important items requiring attention</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {alerts.map((alert, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 rounded-lg border border-gray-200">
                      <AlertCircle className={`h-4 w-4 mt-0.5 ${
                        alert.type === 'error' ? 'text-red-500' : 
                        alert.type === 'warning' ? 'text-yellow-500' : 'text-blue-500'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {alert.title}
                        </p>
                        <p className="text-xs text-gray-600">
                          {alert.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks you might want to perform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
                <Users className="h-8 w-8 text-blue-600 mb-2" />
                <span className="text-sm font-medium">Add Student</span>
              </button>
              <button className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
                <Calendar className="h-8 w-8 text-green-600 mb-2" />
                <span className="text-sm font-medium">Create Class</span>
              </button>
              <button className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
                <BookOpen className="h-8 w-8 text-purple-600 mb-2" />
                <span className="text-sm font-medium">New Assignment</span>
              </button>
              <button className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
                <DollarSign className="h-8 w-8 text-yellow-600 mb-2" />
                <span className="text-sm font-medium">Record Payment</span>
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}