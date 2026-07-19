export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["admin_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["admin_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["admin_role"]
          user_id?: string
        }
        Relationships: []
      }
      job_sources: {
        Row: {
          created_at: string
          handle: string | null
          id: string
          is_active: boolean
          last_checked_at: string | null
          last_error: string | null
          title: string
          type: Database["public"]["Enums"]["job_source_type"]
          updated_at: string
          url: string | null
        }
        Insert: {
          created_at?: string
          handle?: string | null
          id?: string
          is_active?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          title: string
          type: Database["public"]["Enums"]["job_source_type"]
          updated_at?: string
          url?: string | null
        }
        Update: {
          created_at?: string
          handle?: string | null
          id?: string
          is_active?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          title?: string
          type?: Database["public"]["Enums"]["job_source_type"]
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      jobs: {
        Row: {
          apply_url: string | null
          budget_currency: string | null
          budget_max: number | null
          budget_min: number | null
          company: string
          created_at: string
          description: string
          employment_type: Database["public"]["Enums"]["employment_type"]
          expires_at: string | null
          id: string
          level: Database["public"]["Enums"]["job_level"]
          location: string | null
          published_at: string | null
          skills: string[]
          slug: string
          source_name: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at: string
          work_format: Database["public"]["Enums"]["work_format"]
        }
        Insert: {
          apply_url?: string | null
          budget_currency?: string | null
          budget_max?: number | null
          budget_min?: number | null
          company: string
          created_at?: string
          description: string
          employment_type: Database["public"]["Enums"]["employment_type"]
          expires_at?: string | null
          id?: string
          level?: Database["public"]["Enums"]["job_level"]
          location?: string | null
          published_at?: string | null
          skills?: string[]
          slug: string
          source_name?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at?: string
          work_format?: Database["public"]["Enums"]["work_format"]
        }
        Update: {
          apply_url?: string | null
          budget_currency?: string | null
          budget_max?: number | null
          budget_min?: number | null
          company?: string
          created_at?: string
          description?: string
          employment_type?: Database["public"]["Enums"]["employment_type"]
          expires_at?: string | null
          id?: string
          level?: Database["public"]["Enums"]["job_level"]
          location?: string | null
          published_at?: string | null
          skills?: string[]
          slug?: string
          source_name?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title?: string
          updated_at?: string
          work_format?: Database["public"]["Enums"]["work_format"]
        }
        Relationships: []
      }
      radar_posts: {
        Row: {
          confidence: number | null
          content_hash: string
          converted_job_id: string | null
          created_at: string
          detected_budget: string | null
          detected_company: string | null
          detected_employment_type:
            | Database["public"]["Enums"]["employment_type"]
            | null
          detected_keywords: string[]
          detected_role: string | null
          external_id: string | null
          id: string
          published_at: string | null
          raw_text: string
          source_id: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["radar_post_status"]
          updated_at: string
        }
        Insert: {
          confidence?: number | null
          content_hash: string
          converted_job_id?: string | null
          created_at?: string
          detected_budget?: string | null
          detected_company?: string | null
          detected_employment_type?:
            | Database["public"]["Enums"]["employment_type"]
            | null
          detected_keywords?: string[]
          detected_role?: string | null
          external_id?: string | null
          id?: string
          published_at?: string | null
          raw_text: string
          source_id?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["radar_post_status"]
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          content_hash?: string
          converted_job_id?: string | null
          created_at?: string
          detected_budget?: string | null
          detected_company?: string | null
          detected_employment_type?:
            | Database["public"]["Enums"]["employment_type"]
            | null
          detected_keywords?: string[]
          detected_role?: string | null
          external_id?: string | null
          id?: string
          published_at?: string | null
          raw_text?: string
          source_id?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["radar_post_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_posts_converted_job_id_fkey"
            columns: ["converted_job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_posts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "job_sources"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      convert_radar_post_to_job: {
        Args: {
          p_apply_url: string
          p_budget_currency: string
          p_budget_max: number
          p_budget_min: number
          p_company: string
          p_description: string
          p_employment_type: Database["public"]["Enums"]["employment_type"]
          p_expires_at: string
          p_level: Database["public"]["Enums"]["job_level"]
          p_location: string
          p_radar_post_id: string
          p_skills: string[]
          p_slug: string
          p_source_name: string
          p_source_url: string
          p_title: string
          p_work_format: Database["public"]["Enums"]["work_format"]
        }
        Returns: string
      }
      current_admin_role: {
        Args: never
        Returns: Database["public"]["Enums"]["admin_role"]
      }
      is_admin: { Args: never; Returns: boolean }
      is_owner: { Args: never; Returns: boolean }
      is_owner_or_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      admin_role: "owner" | "admin" | "editor"
      employment_type:
        | "part_time"
        | "project"
        | "freelance"
        | "contract"
        | "internship"
      job_level: "intern" | "junior" | "middle" | "senior" | "lead" | "any"
      job_source_type: "telegram" | "rss" | "website" | "email" | "manual"
      job_status: "draft" | "published" | "archived"
      radar_post_status: "new" | "skipped" | "converted" | "duplicate"
      work_format: "remote" | "hybrid" | "office" | "unknown"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      admin_role: ["owner", "admin", "editor"],
      employment_type: [
        "part_time",
        "project",
        "freelance",
        "contract",
        "internship",
      ],
      job_level: ["intern", "junior", "middle", "senior", "lead", "any"],
      job_source_type: ["telegram", "rss", "website", "email", "manual"],
      job_status: ["draft", "published", "archived"],
      radar_post_status: ["new", "skipped", "converted", "duplicate"],
      work_format: ["remote", "hybrid", "office", "unknown"],
    },
  },
} as const
