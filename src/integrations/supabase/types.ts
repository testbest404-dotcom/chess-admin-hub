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
      appearance_prefs: {
        Row: {
          board_style: string
          custom_colors: NonNullable<Json>
          piece_set: string
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          board_style?: string
          custom_colors?: NonNullable<Json>
          piece_set?: string
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          board_style?: string
          custom_colors?: NonNullable<Json>
          piece_set?: string
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      engine_prefs: {
        Row: {
          bot_time: number
          depth: number
          engine_type: string
          mode: string
          move_time: number
          player_time: number
          separate_time: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_time?: number
          depth?: number
          engine_type?: string
          mode?: string
          move_time?: number
          player_time?: number
          separate_time?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_time?: number
          depth?: number
          engine_type?: string
          mode?: string
          move_time?: number
          player_time?: number
          separate_time?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read: boolean
          title: string
          type: Database["public"]["Enums"]["message_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          read?: boolean
          title?: string
          type?: Database["public"]["Enums"]["message_type"]
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read?: boolean
          title?: string
          type?: Database["public"]["Enums"]["message_type"]
          user_id?: string
        }
        Relationships: []
      }
      notification_prefs: {
        Row: {
          daily_tokens: boolean
          email_digest: boolean
          game_summaries: boolean
          product_updates: boolean
          promotions: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          daily_tokens?: boolean
          email_digest?: boolean
          game_summaries?: boolean
          product_updates?: boolean
          promotions?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_tokens?: boolean
          email_digest?: boolean
          game_summaries?: boolean
          product_updates?: boolean
          promotions?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_color: string
          bio: string
          display_name: string
          email: string
          joined_at: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_color?: string
          bio?: string
          display_name?: string
          email?: string
          joined_at?: string
          updated_at?: string
          user_id: string
          username?: string
        }
        Update: {
          avatar_color?: string
          bio?: string
          display_name?: string
          email?: string
          joined_at?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          current_period_end: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_period_end?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          current_period_end?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      token_ledger: {
        Row: {
          balance_after: number
          created_at: string
          delta: number
          id: number
          source: Database["public"]["Enums"]["token_source"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          created_at?: string
          delta: number
          id?: never
          source: Database["public"]["Enums"]["token_source"]
          user_id: string
        }
        Update: {
          balance_after?: number
          created_at?: string
          delta?: number
          id?: never
          source?: Database["public"]["Enums"]["token_source"]
          user_id?: string
        }
        Relationships: []
      }
      token_wallets: {
        Row: {
          balance: number
          last_grant_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          last_grant_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          last_grant_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      daily_grant_for: {
        Args: { p_plan: Database["public"]["Enums"]["plan_tier"] }
        Returns: number
      }
      delete_account: { Args: Record<PropertyKey, never>; Returns: undefined }
      plan_rank: {
        Args: { p_plan: Database["public"]["Enums"]["plan_tier"] }
        Returns: number
      }
      set_plan: {
        Args: {
          p_plan: Database["public"]["Enums"]["plan_tier"]
          p_user_id: string
        }
        Returns: undefined
      }
      token_claim_daily: { Args: { p_amount: number }; Returns: Json }
      token_credit: {
        Args: { p_amount: number; p_source?: string }
        Returns: Json
      }
      token_spend: { Args: { p_cost: number }; Returns: Json }
    }
    Enums: {
      message_type: "info" | "success" | "warning" | "system"
      plan_tier: "Basic" | "Gold" | "Platinum" | "Diamond"
      subscription_status: "active" | "canceled" | "past_due" | "trialing"
      token_source: "spend" | "ad_credit" | "daily_grant"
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
      message_type: ["info", "success", "warning", "system"],
      plan_tier: ["Basic", "Gold", "Platinum", "Diamond"],
      subscription_status: ["active", "canceled", "past_due", "trialing"],
      token_source: ["spend", "ad_credit", "daily_grant"],
    },
  },
} as const
