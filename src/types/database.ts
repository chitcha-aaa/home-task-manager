export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
        }
      }
      households: {
        Row: {
          id: string
          name: string
          owner_id: string
          invite_code: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          owner_id: string
          invite_code?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          invite_code?: string | null
          created_at?: string
        }
      }
      household_members: {
        Row: {
          id: string
          household_id: string
          user_id: string
          role: string
          joined_at: string
        }
        Insert: {
          id?: string
          household_id: string
          user_id: string
          role?: string
          joined_at?: string
        }
        Update: {
          id?: string
          household_id?: string
          user_id?: string
          role?: string
          joined_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          household_id: string
          title: string
          description: string | null
          category: string | null
          priority: string
          status: string
          due_date: string | null
          is_recurring: boolean
          recurrence_rule: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          household_id: string
          title: string
          description?: string | null
          category?: string | null
          priority?: string
          status?: string
          due_date?: string | null
          is_recurring?: boolean
          recurrence_rule?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          household_id?: string
          title?: string
          description?: string | null
          category?: string | null
          priority?: string
          status?: string
          due_date?: string | null
          is_recurring?: boolean
          recurrence_rule?: string | null
          created_by?: string | null
          created_at?: string
        }
      }
      task_assignees: {
        Row: { id: string; task_id: string; user_id: string }
        Insert: { id?: string; task_id: string; user_id: string }
        Update: { id?: string; task_id?: string; user_id?: string }
      }
      subtasks: {
        Row: { id: string; task_id: string; title: string; is_done: boolean }
        Insert: { id?: string; task_id: string; title: string; is_done?: boolean }
        Update: { id?: string; task_id?: string; title?: string; is_done?: boolean }
      }
      comments: {
        Row: { id: string; task_id: string; user_id: string; content: string; created_at: string }
        Insert: { id?: string; task_id: string; user_id: string; content: string; created_at?: string }
        Update: { id?: string; task_id?: string; user_id?: string; content?: string; created_at?: string }
      }
      notifications: {
        Row: { id: string; user_id: string; task_id: string | null; type: string; is_read: boolean; created_at: string }
        Insert: { id?: string; user_id: string; task_id?: string | null; type: string; is_read?: boolean; created_at?: string }
        Update: { id?: string; user_id?: string; task_id?: string | null; type?: string; is_read?: boolean; created_at?: string }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
