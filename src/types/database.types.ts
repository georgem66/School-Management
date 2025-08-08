export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string
          name: string
          subdomain: string
          address: string | null
          phone: string | null
          email: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          subdomain: string
          address?: string | null
          phone?: string | null
          email?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          subdomain?: string
          address?: string | null
          phone?: string | null
          email?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      profiles: {
        Row: {
          id: string
          school_id: string
          email: string
          first_name: string
          last_name: string
          role: 'admin' | 'teacher' | 'student' | 'parent'
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          school_id: string
          email: string
          first_name: string
          last_name: string
          role: 'admin' | 'teacher' | 'student' | 'parent'
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          school_id?: string
          email?: string
          first_name?: string
          last_name?: string
          role?: 'admin' | 'teacher' | 'student' | 'parent'
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      students: {
        Row: {
          id: string
          school_id: string
          profile_id: string
          student_id: string
          grade_level: string
          date_of_birth: string | null
          address: string | null
          parent_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          school_id: string
          profile_id: string
          student_id: string
          grade_level: string
          date_of_birth?: string | null
          address?: string | null
          parent_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          school_id?: string
          profile_id?: string
          student_id?: string
          grade_level?: string
          date_of_birth?: string | null
          address?: string | null
          parent_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      classes: {
        Row: {
          id: string
          school_id: string
          name: string
          grade_level: string
          subject: string
          teacher_id: string
          schedule: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          school_id: string
          name: string
          grade_level: string
          subject: string
          teacher_id: string
          schedule?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          school_id?: string
          name?: string
          grade_level?: string
          subject?: string
          teacher_id?: string
          schedule?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      assignments: {
        Row: {
          id: string
          school_id: string
          class_id: string
          title: string
          description: string | null
          due_date: string
          total_points: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          school_id: string
          class_id: string
          title: string
          description?: string | null
          due_date: string
          total_points: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          school_id?: string
          class_id?: string
          title?: string
          description?: string | null
          due_date?: string
          total_points?: number
          created_at?: string
          updated_at?: string
        }
      }
      attendance: {
        Row: {
          id: string
          school_id: string
          student_id: string
          date: string
          status: 'present' | 'absent' | 'tardy'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          school_id: string
          student_id: string
          date: string
          status: 'present' | 'absent' | 'tardy'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          school_id?: string
          student_id?: string
          date?: string
          status?: 'present' | 'absent' | 'tardy'
          created_at?: string
          updated_at?: string
        }
      }
      fees: {
        Row: {
          id: string
          school_id: string
          student_id: string
          fee_type: string
          amount: number
          due_date: string
          status: 'paid' | 'pending' | 'overdue'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          school_id: string
          student_id: string
          fee_type: string
          amount: number
          due_date: string
          status: 'paid' | 'pending' | 'overdue'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          school_id?: string
          student_id?: string
          fee_type?: string
          amount?: number
          due_date?: string
          status?: 'paid' | 'pending' | 'overdue'
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}