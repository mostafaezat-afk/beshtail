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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      complaints: {
        Row: {
          area: string
          created_at: string
          description: string
          id: string
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area: string
          created_at?: string
          description: string
          id?: string
          status?: string
          title: string
          user_id: string
        }
        Update: {
          area?: string
          created_at?: string
          description?: string
          id?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      emergencies: {
        Row: {
          address: string
          area: string
          created_at: string
          description: string
          id: string
          latitude: number | null
          longitude: number | null
          public_phone: string | null
          severity: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          area: string
          created_at?: string
          description: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          public_phone?: string | null
          severity: string
          status?: string
          user_id: string
        }
        Update: {
          address?: string
          area?: string
          created_at?: string
          description?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          public_phone?: string | null
          severity?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergencies_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_contacts: {
        Row: {
          emergency_id: string
          phone: string
          show_phone: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          emergency_id: string
          phone: string
          show_phone?: boolean
          user_id: string
        }
        Update: {
          emergency_id?: string
          phone?: string
          show_phone?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_contacts_emergency_id_fkey"
            columns: ["emergency_id"]
            isOneToOne: true
            referencedRelation: "emergencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          provider_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          provider_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          provider_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lost_found: {
        Row: {
          area: string
          contact: string
          created_at: string
          description: string
          id: string
          kind: string
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area: string
          contact: string
          created_at?: string
          description: string
          id?: string
          kind: string
          status?: string
          title: string
          user_id: string
        }
        Update: {
          area?: string
          contact?: string
          created_at?: string
          description?: string
          id?: string
          kind?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lost_found_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news: {
        Row: {
          area: string
          author_id: string
          content: string
          created_at: string
          id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          area: string
          author_id: string
          content: string
          created_at?: string
          id?: string
          status?: string
          title: string
        }
        Update: {
          area?: string
          author_id?: string
          content?: string
          created_at?: string
          id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          area: string
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
          price: number
          provider_id: string
          status: string
          stock: number
        }
        ComputedFields: never
        Insert: {
          area: string
          created_at?: string
          description?: string
          id?: string
          name: string
          owner_id: string
          price?: number
          provider_id: string
          status?: string
          stock?: number
        }
        Update: {
          area?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          owner_id?: string
          price?: number
          provider_id?: string
          status?: string
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          area: string
          created_at: string
          full_name: string
          id: string
          phone: string | null
          preferences: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          area?: string
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          preferences?: NonNullable<Json>
        }
        Update: {
          area?: string
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          preferences?: NonNullable<Json>
        }
        Relationships: []
      }
      providers: {
        Row: {
          address: string
          approved_at: string | null
          area: string
          category: string
          created_at: string
          description: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          owner_id: string
          phone: string
          price: number
          role_label: string
          schedule: string
          service: string
          status: string
          vehicle_type: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string
          approved_at?: string | null
          area: string
          category: string
          created_at?: string
          description?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          owner_id: string
          phone: string
          price?: number
          role_label: string
          schedule?: string
          service: string
          status?: string
          vehicle_type?: string | null
        }
        Update: {
          address?: string
          approved_at?: string | null
          area?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          owner_id?: string
          phone?: string
          price?: number
          role_label?: string
          schedule?: string
          service?: string
          status?: string
          vehicle_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "providers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      report_confirmations: {
        Row: {
          created_at: string
          report_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          report_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          report_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_confirmations_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_confirmations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          area: string
          confirmations_count: number
          created_at: string
          description: string
          id: string
          latitude: number
          longitude: number
          moderation_status: string
          report_type: string
          reporter_id: string
          severity: string
          status: string
          street: string
        }
        ComputedFields: never
        Insert: {
          area: string
          confirmations_count?: number
          created_at?: string
          description?: string
          id?: string
          latitude: number
          longitude: number
          moderation_status?: string
          report_type: string
          reporter_id: string
          severity: string
          status?: string
          street: string
        }
        Update: {
          area?: string
          confirmations_count?: number
          created_at?: string
          description?: string
          id?: string
          latitude?: number
          longitude?: number
          moderation_status?: string
          report_type?: string
          reporter_id?: string
          severity?: string
          status?: string
          street?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          address: string
          area: string
          category: string
          contact_phone: string
          created_at: string
          destination: string | null
          destination_lat: number | null
          destination_lng: number | null
          details: NonNullable<Json>
          id: string
          pickup: string | null
          pickup_lat: number | null
          pickup_lng: number | null
          provider_id: string | null
          requester_id: string
          scheduled_at: string | null
          status: string
          subtype: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          area: string
          category: string
          contact_phone: string
          created_at?: string
          destination?: string | null
          destination_lat?: number | null
          destination_lng?: number | null
          details?: NonNullable<Json>
          id?: string
          pickup?: string | null
          pickup_lat?: number | null
          pickup_lng?: number | null
          provider_id?: string | null
          requester_id: string
          scheduled_at?: string | null
          status?: string
          subtype?: string
          total?: number
          updated_at?: string
        }
        Update: {
          address?: string
          area?: string
          category?: string
          contact_phone?: string
          created_at?: string
          destination?: string | null
          destination_lat?: number | null
          destination_lng?: number | null
          details?: NonNullable<Json>
          id?: string
          pickup?: string | null
          pickup_lat?: number | null
          pickup_lng?: number | null
          provider_id?: string | null
          requester_id?: string
          scheduled_at?: string | null
          status?: string
          subtype?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_records: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          title: string
          tool_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          title: string
          tool_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          title?: string
          tool_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      app_role:
        | "admin"
        | "user"
        | "driver"
        | "doctor"
        | "teacher"
        | "craftsman"
        | "shop_owner"
        | "delivery"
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
      app_role: [
        "admin",
        "user",
        "driver",
        "doctor",
        "teacher",
        "craftsman",
        "shop_owner",
        "delivery",
      ],
    },
  },
} as const
