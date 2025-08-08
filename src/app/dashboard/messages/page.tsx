'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Search,
  Plus,
  MessageSquare,
  Mail,
  Send,
  Users,
  Clock,
  Filter
} from 'lucide-react'

interface Message {
  id: string
  subject: string
  content: string
  recipient_type: 'all' | 'teachers' | 'students' | 'parents'
  sender: {
    first_name: string
    last_name: string
    role: string
  }
  created_at: string
  read_count?: number
  total_recipients?: number
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchMessages()
  }, [searchQuery])

  const fetchMessages = async () => {
    try {
      setLoading(true)
      
      // Simulate API call - replace with actual implementation
      const mockMessages: Message[] = [
        {
          id: '1',
          subject: 'Welcome to the new semester',
          content: 'We hope all students and parents are ready for an exciting new semester...',
          recipient_type: 'all',
          sender: {
            first_name: 'John',
            last_name: 'Smith',
            role: 'admin'
          },
          created_at: new Date().toISOString(),
          read_count: 45,
          total_recipients: 120
        },
        {
          id: '2',
          subject: 'Parent-Teacher Conference Schedule',
          content: 'The parent-teacher conferences are scheduled for next week...',
          recipient_type: 'parents',
          sender: {
            first_name: 'Sarah',
            last_name: 'Johnson',
            role: 'teacher'
          },
          created_at: new Date(Date.now() - 86400000).toISOString(),
          read_count: 28,
          total_recipients: 35
        }
      ]
      
      setMessages(mockMessages.filter(msg => 
        !searchQuery || 
        msg.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        msg.content.toLowerCase().includes(searchQuery.toLowerCase())
      ))
    } catch (error) {
      console.error('Error fetching messages:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getRecipientTypeDisplay = (type: string) => {
    switch(type) {
      case 'all': return 'All Users'
      case 'teachers': return 'Teachers'
      case 'students': return 'Students'
      case 'parents': return 'Parents'
      default: return type
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Messages</h1>
          <p className="text-muted-foreground">
            Communicate with students, parents, and teachers
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Compose Message
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search messages..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Filter className="mr-2 h-4 w-4" />
            Filter
          </Button>
        </div>
      </div>

      {/* Messages List */}
      {loading ? (
        <div className="grid gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : messages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No messages found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery 
                ? 'No messages match your search criteria' 
                : 'Start communicating by sending your first message'}
            </p>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Compose Message
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {messages.map((message) => (
            <Card key={message.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      {message.subject}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Send className="h-3 w-3" />
                        <span>From: {message.sender.first_name} {message.sender.last_name}</span>
                        <span className="capitalize">({message.sender.role})</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        <span>To: {getRecipientTypeDisplay(message.recipient_type)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{formatDate(message.created_at)}</span>
                    </div>
                    {message.read_count !== undefined && message.total_recipients && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {message.read_count}/{message.total_recipients} read
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {message.content}
                  </p>
                  <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        View Details
                      </Button>
                      <Button size="sm" variant="outline">
                        Reply
                      </Button>
                    </div>
                    {message.read_count !== undefined && message.total_recipients && (
                      <div className="text-xs text-muted-foreground">
                        Read rate: {Math.round((message.read_count / message.total_recipients) * 100)}%
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}