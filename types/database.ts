export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string | null;
          display_name: string | null;
          role: Database['public']['Enums']['user_role'];
          created_at: string;
          last_active_at: string | null;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          display_name?: string | null;
          role?: Database['public']['Enums']['user_role'];
          created_at?: string;
          last_active_at?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          display_name?: string | null;
          role?: Database['public']['Enums']['user_role'];
          created_at?: string;
          last_active_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      work_sessions: {
        Row: {
          id: string;
          user_id: string;
          clock_in_at: string;
          clock_out_at: string | null;
          duration_minutes: number | null;
          status: Database['public']['Enums']['work_session_status'];
          source: Database['public']['Enums']['work_session_source'];
          location: Json | null;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          clock_in_at?: string;
          clock_out_at?: string | null;
          duration_minutes?: number | null;
          status?: Database['public']['Enums']['work_session_status'];
          source?: Database['public']['Enums']['work_session_source'];
          location?: Json | null;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          clock_in_at?: string;
          clock_out_at?: string | null;
          duration_minutes?: number | null;
          status?: Database['public']['Enums']['work_session_status'];
          source?: Database['public']['Enums']['work_session_source'];
          location?: Json | null;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'work_sessions_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'users';
            referencedColumns: ['id'];
          }
        ];
      };
      work_logs: {
        Row: {
          id: string;
          session_id: string;
          user_id: string;
          action: Database['public']['Enums']['work_log_action'];
          delta_minutes: number | null;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          action: Database['public']['Enums']['work_log_action'];
          delta_minutes?: number | null;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          user_id?: string;
          action?: Database['public']['Enums']['work_log_action'];
          delta_minutes?: number | null;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'work_logs_session_id_fkey';
            columns: ['session_id'];
            referencedRelation: 'work_sessions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'work_logs_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'work_logs_created_by_fkey';
            columns: ['created_by'];
            referencedRelation: 'users';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: {
      mv_weekly_user_hours: {
        Row: {
          user_id: string | null;
          week_start: string | null;
          total_minutes: number | null;
        };
      };
      v_user_today_sessions: {
        Row: Database['public']['Tables']['work_sessions']['Row'] & {
          display_name: string | null;
          role: Database['public']['Enums']['user_role'];
        };
      };
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_super_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      user_role: 'member' | 'admin' | 'super_admin';
      work_session_status: 'active' | 'completed' | 'needs_review';
      work_session_source: 'app' | 'manual';
      work_log_action: 'clock_in' | 'clock_out' | 'manual_adjust';
    };
  };
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Inserts<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type Updates<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];
