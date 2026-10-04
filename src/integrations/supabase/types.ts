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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          last_used_at: string | null
          name: string
          owner_id: string
          prefix: string
          revoked_at: string | null
          scopes: string[]
        }
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          last_used_at?: string | null
          name: string
          owner_id: string
          prefix: string
          revoked_at?: string | null
          scopes?: string[]
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          last_used_at?: string | null
          name?: string
          owner_id?: string
          prefix?: string
          revoked_at?: string | null
          scopes?: string[]
        }
        Relationships: []
      }
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      domains: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          provider_id: string | null
          records: Json
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          provider_id?: string | null
          records?: Json
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          provider_id?: string | null
          records?: Json
          status?: string
        }
        Relationships: []
      }
      email_attachments: {
        Row: {
          content_type: string | null
          created_at: string
          email_id: string
          filename: string
          id: string
          owner_id: string
          size: number
          storage_path: string
        }
        Insert: {
          content_type?: string | null
          created_at?: string
          email_id: string
          filename: string
          id?: string
          owner_id: string
          size?: number
          storage_path: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          email_id?: string
          filename?: string
          id?: string
          owner_id?: string
          size?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_attachments_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "emails"
            referencedColumns: ["id"]
          },
        ]
      }
      email_category_assignments: {
        Row: {
          category_id: string
          created_at: string
          email_id: string
          owner_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          email_id: string
          owner_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          email_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_category_assignments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "mail_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_category_assignments_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "emails"
            referencedColumns: ["id"]
          },
        ]
      }
      emails: {
        Row: {
          alias_id: string | null
          cc_addresses: string[]
          created_at: string
          delivery_status: string | null
          folder: Database["public"]["Enums"]["mail_folder"]
          from_address: string
          from_name: string | null
          html: string | null
          id: string
          in_reply_to: string | null
          list_id: string | null
          list_unsubscribe: string | null
          list_unsubscribe_post: boolean
          mailbox_id: string | null
          message_id: string | null
          owner_id: string
          read: boolean
          snippet: string | null
          spam_reason: string | null
          starred: boolean
          subject: string
          text_body: string | null
          to_addresses: string[]
          unsubscribed_at: string | null
        }
        Insert: {
          alias_id?: string | null
          cc_addresses?: string[]
          created_at?: string
          delivery_status?: string | null
          folder?: Database["public"]["Enums"]["mail_folder"]
          from_address?: string
          from_name?: string | null
          html?: string | null
          id?: string
          in_reply_to?: string | null
          list_id?: string | null
          list_unsubscribe?: string | null
          list_unsubscribe_post?: boolean
          mailbox_id?: string | null
          message_id?: string | null
          owner_id: string
          read?: boolean
          snippet?: string | null
          spam_reason?: string | null
          starred?: boolean
          subject?: string
          text_body?: string | null
          to_addresses?: string[]
          unsubscribed_at?: string | null
        }
        Update: {
          alias_id?: string | null
          cc_addresses?: string[]
          created_at?: string
          delivery_status?: string | null
          folder?: Database["public"]["Enums"]["mail_folder"]
          from_address?: string
          from_name?: string | null
          html?: string | null
          id?: string
          in_reply_to?: string | null
          list_id?: string | null
          list_unsubscribe?: string | null
          list_unsubscribe_post?: boolean
          mailbox_id?: string | null
          message_id?: string | null
          owner_id?: string
          read?: boolean
          snippet?: string | null
          spam_reason?: string | null
          starred?: boolean
          subject?: string
          text_body?: string | null
          to_addresses?: string[]
          unsubscribed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "emails_alias_id_fkey"
            columns: ["alias_id"]
            isOneToOne: false
            referencedRelation: "mailbox_aliases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emails_mailbox_id_fkey"
            columns: ["mailbox_id"]
            isOneToOne: false
            referencedRelation: "mailboxes"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      mailbox_aliases: {
        Row: {
          address: string
          created_at: string
          domain_id: string
          id: string
          mailbox_id: string
          owner_id: string
        }
        Insert: {
          address: string
          created_at?: string
          domain_id: string
          id?: string
          mailbox_id: string
          owner_id: string
        }
        Update: {
          address?: string
          created_at?: string
          domain_id?: string
          id?: string
          mailbox_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mailbox_aliases_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mailbox_aliases_mailbox_id_fkey"
            columns: ["mailbox_id"]
            isOneToOne: false
            referencedRelation: "mailboxes"
            referencedColumns: ["id"]
          },
        ]
      }
      mailboxes: {
        Row: {
          address: string
          created_at: string
          display_name: string | null
          domain_id: string
          id: string
          owner_id: string
        }
        Insert: {
          address: string
          created_at?: string
          display_name?: string | null
          domain_id: string
          id?: string
          owner_id: string
        }
        Update: {
          address?: string
          created_at?: string
          display_name?: string | null
          domain_id?: string
          id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mailboxes_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "domains"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ai_provider: string
          created_at: string
          default_mailbox_id: string | null
          display_name: string | null
          email: string | null
          id: string
        }
        Insert: {
          ai_provider?: string
          created_at?: string
          default_mailbox_id?: string | null
          display_name?: string | null
          email?: string | null
          id: string
        }
        Update: {
          ai_provider?: string
          created_at?: string
          default_mailbox_id?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      sender_rules: {
        Row: {
          created_at: string
          id: string
          kind: string
          owner_id: string
          pattern: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          owner_id: string
          pattern: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          owner_id?: string
          pattern?: string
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
      apply_mail_organization: {
        Args: { _categories: Json; _moves: Json }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      purge_old_spam: { Args: never; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user"
      mail_folder: "inbox" | "sent" | "drafts" | "archive" | "trash" | "spam"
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
      app_role: ["admin", "user"],
      mail_folder: ["inbox", "sent", "drafts", "archive", "trash", "spam"],
    },
  },
} as const
