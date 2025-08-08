'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Plus, Search, Calendar, Clock, Users } from 'lucide-react'

interface Class {
  id: string
  name: string
  subject: string
  grade_level: string
  teacher: {
    first_name: string
    last_name: string
    email: string
  } | null
  schedule: Record<string, unknown>
  assignments: Array<{
    id: string
    title: string
    due_date: string
  }>
  _count?: { students: number }
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    let mounted = true
    const fetchData = async () => {
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: '20',
          search: searchTerm,
          grade_level: gradeFilter,
        })

        const response = await fetch(`/api/classes?${params}`)
        const data = await response.json()

        if (mounted && data.data) {
          setClasses(data.data)
          setTotalPages(data.pagination?.pages || 1)
        }
      } catch (error) {
        if (mounted) {
          console.error('Failed to fetch classes:', error)
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }
    
    fetchData()
    return () => { mounted = false }
  }, [page, searchTerm, gradeFilter])

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setPage(1)
  }

  const handleGradeFilter = (value: string) => {
    setGradeFilter(value)
    setPage(1)
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Classes</h1>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create Class
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex gap-4 items-center">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search classes..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <select
            value={gradeFilter}
            onChange={(e) => handleGradeFilter(e.target.value)}
            className="border rounded px-3 py-2"
          >
            <option value="">All Grades</option>
            <option value="K">Kindergarten</option>
            <option value="1">Grade 1</option>
            <option value="2">Grade 2</option>
            <option value="3">Grade 3</option>
            <option value="4">Grade 4</option>
            <option value="5">Grade 5</option>
            <option value="6">Grade 6</option>
            <option value="7">Grade 7</option>
            <option value="8">Grade 8</option>
            <option value="9">Grade 9</option>
            <option value="10">Grade 10</option>
            <option value="11">Grade 11</option>
            <option value="12">Grade 12</option>
          </select>
        </div>
      </Card>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map((classItem) => (
          <Card key={classItem.id} className="p-6 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{classItem.name}</h3>
                <p className="text-sm text-gray-600">{classItem.subject}</p>
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Grade {classItem.grade_level}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center text-sm text-gray-600">
                <Users className="w-4 h-4 mr-2" />
                <span>{classItem._count?.students || 0} students enrolled</span>
              </div>

              {classItem.teacher && (
                <div className="flex items-center text-sm text-gray-600">
                  <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center mr-2">
                    <span className="text-xs font-medium text-gray-700">
                      {classItem.teacher.first_name[0]}{classItem.teacher.last_name[0]}
                    </span>
                  </div>
                  <span>{classItem.teacher.first_name} {classItem.teacher.last_name}</span>
                </div>
              )}

              <div className="flex items-center text-sm text-gray-600">
                <Calendar className="w-4 h-4 mr-2" />
                <span>{classItem.assignments.length} assignments</span>
              </div>

              {classItem.schedule && (
                <div className="flex items-center text-sm text-gray-600">
                  <Clock className="w-4 h-4 mr-2" />
                  <span>Schedule configured</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between">
              <Button variant="outline" size="sm">
                View Details
              </Button>
              <Button variant="outline" size="sm">
                Manage
              </Button>
            </div>

            {/* Recent Assignments Preview */}
            {classItem.assignments.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Recent Assignments</h4>
                <div className="space-y-1">
                  {classItem.assignments.slice(0, 2).map((assignment) => (
                    <div key={assignment.id} className="flex justify-between items-center text-xs">
                      <span className="text-gray-600 truncate">{assignment.title}</span>
                      <span className="text-gray-500">
                        {new Date(assignment.due_date).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                  {classItem.assignments.length > 2 && (
                    <div className="text-xs text-blue-600">
                      +{classItem.assignments.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {classes.length === 0 && !loading && (
        <Card className="p-12 text-center">
          <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No classes found</h3>
          <p className="text-gray-500 mb-4">
            {searchTerm || gradeFilter 
              ? 'Try adjusting your search filters.' 
              : 'Get started by creating your first class.'
            }
          </p>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Class
          </Button>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Page <span className="font-medium">{page}</span> of{' '}
                <span className="font-medium">{totalPages}</span>
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}