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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      notification_logs: {
        Row: {
          id: string
          user_id: string
          order_id: string | null
          type: 'order_confirmed' | 'order_assigned' | 'out_for_delivery' | 'delivered' | 'delivery_failed' | 'delivery_delayed'
          success: boolean
          email_sent: boolean | null
          sms_sent: boolean | null
          push_sent: boolean | null
          error_message: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          order_id?: string | null
          type: 'order_confirmed' | 'order_assigned' | 'out_for_delivery' | 'delivered' | 'delivery_failed' | 'delivery_delayed'
          success?: boolean
          email_sent?: boolean | null
          sms_sent?: boolean | null
          push_sent?: boolean | null
          error_message?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          order_id?: string | null
          type?: 'order_confirmed' | 'order_assigned' | 'out_for_delivery' | 'delivered' | 'delivery_failed' | 'delivery_delayed'
          success?: boolean
          email_sent?: boolean | null
          sms_sent?: boolean | null
          push_sent?: boolean | null
          error_message?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          }
        ]
      }
      user_notification_preferences: {
        Row: {
          id: string
          user_id: string
          email_enabled: boolean
          sms_enabled: boolean
          push_enabled: boolean
          order_updates: boolean
          delivery_alerts: boolean
          promotions: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          email_enabled?: boolean
          sms_enabled?: boolean
          push_enabled?: boolean
          order_updates?: boolean
          delivery_alerts?: boolean
          promotions?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          email_enabled?: boolean
          sms_enabled?: boolean
          push_enabled?: boolean
          order_updates?: boolean
          delivery_alerts?: boolean
          promotions?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          price: number
          product_id: string
          quantity: number
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          price: number
          product_id: string
          quantity: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          price?: number
          product_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          id: string
          payment_method: string
          status: Database["public"]["Enums"]["order_status"]
          total_price: number
          user_id: string
          address: string | null
          digipin: string | null
          mobile_number: string | null
          delivery_notes: string | null
          delivery_time_slot: string | null
          estimated_delivery_time: string | null
          actual_delivery_time: string | null
          delivery_rating: number | null
          delivery_feedback: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          payment_method: string
          status?: Database["public"]["Enums"]["order_status"]
          total_price: number
          user_id: string
          address?: string | null
          digipin?: string | null
          mobile_number?: string | null
          delivery_notes?: string | null
          delivery_time_slot?: string | null
          estimated_delivery_time?: string | null
          actual_delivery_time?: string | null
          delivery_rating?: number | null
          delivery_feedback?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          payment_method?: string
          status?: Database["public"]["Enums"]["order_status"]
          total_price?: number
          user_id?: string
          address?: string | null
          digipin?: string | null
          mobile_number?: string | null
          delivery_notes?: string | null
          delivery_time_slot?: string | null
          estimated_delivery_time?: string | null
          actual_delivery_time?: string | null
          delivery_rating?: number | null
          delivery_feedback?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_boys: {
        Row: {
          id: string
          user_id: string | null
          name: string
          mobile_number: string
          vehicle_type: string | null
          vehicle_number: string | null
          is_active: boolean | null
          current_location_lat: number | null
          current_location_lng: number | null
          max_orders_per_trip: number | null
          rating: number | null
          total_deliveries: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          mobile_number: string
          vehicle_type?: string | null
          vehicle_number?: string | null
          is_active?: boolean | null
          current_location_lat?: number | null
          current_location_lng?: number | null
          max_orders_per_trip?: number | null
          rating?: number | null
          total_deliveries?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          mobile_number?: string
          vehicle_type?: string | null
          vehicle_number?: string | null
          is_active?: boolean | null
          current_location_lat?: number | null
          current_location_lng?: number | null
          max_orders_per_trip?: number | null
          rating?: number | null
          total_deliveries?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_boys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_assignments: {
        Row: {
          id: string
          order_id: string
          delivery_boy_id: string
          assigned_at: string
          pickup_time: string | null
          delivery_time: string | null
          delivery_notes: string | null
          customer_rating: number | null
          customer_feedback: string | null
          delivery_boy_notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          delivery_boy_id: string
          assigned_at?: string
          pickup_time?: string | null
          delivery_time?: string | null
          delivery_notes?: string | null
          customer_rating?: number | null
          customer_feedback?: string | null
          delivery_boy_notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          delivery_boy_id?: string
          assigned_at?: string
          pickup_time?: string | null
          delivery_time?: string | null
          delivery_notes?: string | null
          customer_rating?: number | null
          customer_feedback?: string | null
          delivery_boy_notes?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_assignments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_assignments_delivery_boy_id_fkey"
            columns: ["delivery_boy_id"]
            isOneToOne: false
            referencedRelation: "delivery_boys"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_tracking: {
        Row: {
          id: string
          delivery_assignment_id: string
          latitude: number
          longitude: number
          timestamp: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          delivery_assignment_id: string
          latitude: number
          longitude: number
          timestamp?: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          delivery_assignment_id?: string
          latitude?: number
          longitude?: number
          timestamp?: string
          notes?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_tracking_delivery_assignment_id_fkey"
            columns: ["delivery_assignment_id"]
            isOneToOne: false
            referencedRelation: "delivery_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_routes: {
        Row: {
          id: string
          delivery_boy_id: string
          route_date: string
          order_ids: string[]
          estimated_distance_km: number | null
          estimated_duration_minutes: number | null
          actual_distance_km: number | null
          actual_duration_minutes: number | null
          route_status: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          delivery_boy_id: string
          route_date: string
          order_ids: string[]
          estimated_distance_km?: number | null
          estimated_duration_minutes?: number | null
          actual_distance_km?: number | null
          actual_duration_minutes?: number | null
          route_status?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          delivery_boy_id?: string
          route_date?: string
          order_ids?: string[]
          estimated_distance_km?: number | null
          estimated_duration_minutes?: number | null
          actual_distance_km?: number | null
          actual_duration_minutes?: number | null
          route_status?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_routes_delivery_boy_id_fkey"
            columns: ["delivery_boy_id"]
            isOneToOne: false
            referencedRelation: "delivery_boys"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          name: string
          price: number
          stock: number
          category: string | null
          available: boolean | null
          pincode: string | null // Pincode for pincode-based filtering
          pincodes: string[] | null // Multiple pincodes for pincode-based filtering
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          price: number
          stock?: number
          category?: string | null
          available?: boolean | null
          pincode?: string | null
          pincodes?: string[] | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          price?: number
          stock?: number
          category?: string | null
          available?: boolean | null
          pincode?: string | null
          pincodes?: string[] | null
        }
        Relationships: []
      }
      service_areas: {
        Row: {
          id: string
          pincode: string
          place: string
          city: string | null
          state: string | null
          active: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          pincode: string
          place: string
          city?: string | null
          state?: string | null
          active?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          pincode?: string
          place?: string
          city?: string | null
          state?: string | null
          active?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string
          id: string
          mobile_number: string
          name: string
          email: string | null
          phone: string | null
        }
        Insert: {
          created_at?: string
          id: string
          mobile_number: string
          name: string
          email?: string | null
          phone?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          mobile_number?: string
          name?: string
          email?: string | null
          phone?: string | null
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
      app_role: "admin" | "user" | "delivery_boy"
      order_status: "pending" | "confirmed" | "preparing" | "assigned" | "out_for_delivery" | "delivered" | "cancelled" | "delivery_failed"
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
      app_role: ["admin", "user", "delivery_boy"],
      order_status: ["pending", "confirmed", "preparing", "assigned", "out_for_delivery", "delivered", "cancelled", "delivery_failed"],
    },
  },
} as const
