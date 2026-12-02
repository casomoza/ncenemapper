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
      courses: {
        Row: {
          category: string
          code: string
          created_at: string
          description: string | null
          id: string
          note: string | null
          optional: boolean
          prerequisite: string | null
          program_id: string
          satisfies: string[]
          semester: string
          sort_order: number
          terms_offered: string[]
          title: string
          units: number
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          code: string
          created_at?: string
          description?: string | null
          id?: string
          note?: string | null
          optional?: boolean
          prerequisite?: string | null
          program_id: string
          satisfies?: string[]
          semester?: string
          sort_order?: number
          terms_offered?: string[]
          title?: string
          units?: number
          updated_at?: string
          year?: number
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          note?: string | null
          optional?: boolean
          prerequisite?: string | null
          program_id?: string
          satisfies?: string[]
          semester?: string
          sort_order?: number
          terms_offered?: string[]
          title?: string
          units?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "courses_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      ge_areas: {
        Row: {
          area_code: string
          course_descriptions: NonNullable<Json>
          courses: string[]
          created_at: string
          id: string
          sort_order: number
          system: string
          title: string
          units_note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_code: string
          course_descriptions?: NonNullable<Json>
          courses?: string[]
          created_at?: string
          id?: string
          sort_order?: number
          system?: string
          title?: string
          units_note?: string
          updated_at?: string
        }
        Update: {
          area_code?: string
          course_descriptions?: NonNullable<Json>
          courses?: string[]
          created_at?: string
          id?: string
          sort_order?: number
          system?: string
          title?: string
          units_note?: string
          updated_at?: string
        }
        Relationships: []
      }
      prereq_concurrency: {
        Row: {
          course_code: string
          created_at: string
          id: string
          prereq_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_code: string
          created_at?: string
          id?: string
          prereq_code: string
          updated_at?: string
        }
        Update: {
          course_code?: string
          created_at?: string
          id?: string
          prereq_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      program_electives: {
        Row: {
          course_descriptions: NonNullable<Json>
          courses: string[]
          created_at: string
          group_code: string
          id: string
          option_terms: NonNullable<Json>
          program_id: string
          sort_order: number
          title: string
          units_note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_descriptions?: NonNullable<Json>
          courses?: string[]
          created_at?: string
          group_code: string
          id?: string
          option_terms?: NonNullable<Json>
          program_id: string
          sort_order?: number
          title?: string
          units_note?: string
          updated_at?: string
        }
        Update: {
          course_descriptions?: NonNullable<Json>
          courses?: string[]
          created_at?: string
          group_code?: string
          id?: string
          option_terms?: NonNullable<Json>
          program_id?: string
          sort_order?: number
          title?: string
          units_note?: string
          updated_at?: string
        }
        Relationships: []
      }
      programs: {
        Row: {
          cluster: string
          created_at: string
          degree_type: string
          description: string
          id: string
          is_public: boolean
          name: string
          outcomes: string[]
          slug: string
          total_units: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cluster?: string
          created_at?: string
          degree_type?: string
          description?: string
          id?: string
          is_public?: boolean
          name: string
          outcomes?: string[]
          slug: string
          total_units?: number
          updated_at?: string
        }
        Update: {
          cluster?: string
          created_at?: string
          degree_type?: string
          description?: string
          id?: string
          is_public?: boolean
          name?: string
          outcomes?: string[]
          slug?: string
          total_units?: number
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          bool_value: boolean
          created_at: string
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bool_value?: boolean
          created_at?: string
          key: string
          updated_at?: string
        }
        Update: {
          bool_value?: boolean
          created_at?: string
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin"],
    },
  },
} as const
