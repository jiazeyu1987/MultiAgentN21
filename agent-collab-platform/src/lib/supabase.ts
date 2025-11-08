import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://yfcsmgqbuacpznklxiux.supabase.co"
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3NtZ3FidWFjcHpua2x4aXV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNDU3NDAsImV4cCI6MjA3NzYyMTc0MH0._byEOY2yeZn36iujnvypuGejzUOpHOCrtSJLSk60PN4"

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
      }
      project_files: {
        Row: {
          id: string
          project_id: string
          file_name: string
          file_url: string
          file_type: string | null
          file_size: number | null
          uploaded_at: string
        }
        Insert: {
          id?: string
          project_id: string
          file_name: string
          file_url: string
          file_type?: string | null
          file_size?: number | null
          uploaded_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          file_name?: string
          file_url?: string
          file_type?: string | null
          file_size?: number | null
          uploaded_at?: string
        }
      }
      task_versions: {
        Row: {
          id: string
          project_id: string
          version_number: number
          content: any
          created_by: string
          created_at: string
          status: string
        }
        Insert: {
          id?: string
          project_id: string
          version_number: number
          content: any
          created_by?: string
          created_at?: string
          status?: string
        }
        Update: {
          id?: string
          project_id?: string
          version_number?: number
          content?: any
          created_by?: string
          created_at?: string
          status?: string
        }
      }
      feedback_records: {
        Row: {
          id: string
          task_version_id: string
          feedback_type: string
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          task_version_id: string
          feedback_type: string
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          task_version_id?: string
          feedback_type?: string
          content?: string
          created_at?: string
        }
      }
      collaboration_sessions: {
        Row: {
          id: string
          project_id: string
          current_step: string
          status: string
          current_version: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          current_step?: string
          status?: string
          current_version?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          current_step?: string
          status?: string
          current_version?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
