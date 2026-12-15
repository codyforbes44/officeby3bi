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
      api_key_events: {
        Row: {
          action: string
          created_at: string
          id: string
          key_id: string
          key_name: string
          ok: boolean
          owner_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          key_id: string
          key_name: string
          ok: boolean
          owner_id: string
          status: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          key_id?: string
          key_name?: string
          ok?: boolean
          owner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_key_events_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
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
        ComputedFields: never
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
        ComputedFields: never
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
      availability_rules: {
        Row: {
          created_at: string
          end_time: string | null
          id: string
          on_date: string | null
          owner_id: string
          page_id: string
          start_time: string | null
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time?: string | null
          id?: string
          on_date?: string | null
          owner_id: string
          page_id: string
          start_time?: string | null
          weekday?: number | null
        }
        Update: {
          created_at?: string
          end_time?: string | null
          id?: string
          on_date?: string | null
          owner_id?: string
          page_id?: string
          start_time?: string | null
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "availability_rules_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "booking_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_event_types: {
        Row: {
          active: boolean
          add_meet_link: boolean
          buffer_min: number
          created_at: string
          daily_limit: number | null
          description: string
          duration_min: number
          id: string
          location_detail: string
          location_kind: string
          max_days_ahead: number
          min_notice_min: number
          name: string
          owner_id: string
          page_id: string
          questions: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          add_meet_link?: boolean
          buffer_min?: number
          created_at?: string
          daily_limit?: number | null
          description?: string
          duration_min?: number
          id?: string
          location_detail?: string
          location_kind?: string
          max_days_ahead?: number
          min_notice_min?: number
          name: string
          owner_id: string
          page_id: string
          questions?: NonNullable<Json>
          slug: string
        }
        Update: {
          active?: boolean
          add_meet_link?: boolean
          buffer_min?: number
          created_at?: string
          daily_limit?: number | null
          description?: string
          duration_min?: number
          id?: string
          location_detail?: string
          location_kind?: string
          max_days_ahead?: number
          min_notice_min?: number
          name?: string
          owner_id?: string
          page_id?: string
          questions?: NonNullable<Json>
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_event_types_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "booking_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_pages: {
        Row: {
          active: boolean
          calendar_id: string | null
          color: string
          created_at: string
          description: string
          id: string
          mailbox_id: string | null
          name: string
          owner_id: string
          slug: string
          time_zone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          calendar_id?: string | null
          color?: string
          created_at?: string
          description?: string
          id?: string
          mailbox_id?: string | null
          name: string
          owner_id: string
          slug: string
          time_zone?: string
        }
        Update: {
          active?: boolean
          calendar_id?: string | null
          color?: string
          created_at?: string
          description?: string
          id?: string
          mailbox_id?: string | null
          name?: string
          owner_id?: string
          slug?: string
          time_zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_pages_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "calendars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_pages_mailbox_id_fkey"
            columns: ["mailbox_id"]
            isOneToOne: false
            referencedRelation: "mailboxes"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          end_at: string
          event_type_id: string | null
          guest_email: string
          guest_name: string
          guest_phone: string | null
          id: string
          manage_token_hash: string
          notes: string | null
          owner_id: string
          page_id: string
          reminder_sent_at: string | null
          start_at: string
          status: string
          time_zone: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          end_at: string
          event_type_id?: string | null
          guest_email: string
          guest_name: string
          guest_phone?: string | null
          id?: string
          manage_token_hash: string
          notes?: string | null
          owner_id: string
          page_id: string
          reminder_sent_at?: string | null
          start_at: string
          status?: string
          time_zone?: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          end_at?: string
          event_type_id?: string | null
          guest_email?: string
          guest_name?: string
          guest_phone?: string | null
          id?: string
          manage_token_hash?: string
          notes?: string | null
          owner_id?: string
          page_id?: string
          reminder_sent_at?: string | null
          start_at?: string
          status?: string
          time_zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_event_type_id_fkey"
            columns: ["event_type_id"]
            isOneToOne: false
            referencedRelation: "booking_event_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "booking_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          all_day: boolean
          booking_id: string | null
          calendar_id: string
          color: string | null
          created_at: string
          description: string
          end_at: string
          guests: string[]
          id: string
          location: string
          meeting_id: string | null
          owner_id: string
          rrule: string | null
          start_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          booking_id?: string | null
          calendar_id: string
          color?: string | null
          created_at?: string
          description?: string
          end_at: string
          guests?: string[]
          id?: string
          location?: string
          meeting_id?: string | null
          owner_id: string
          rrule?: string | null
          start_at: string
          title?: string
          updated_at?: string
        }
        Update: {
          all_day?: boolean
          booking_id?: string | null
          calendar_id?: string
          color?: string | null
          created_at?: string
          description?: string
          end_at?: string
          guests?: string[]
          id?: string
          location?: string
          meeting_id?: string | null
          owner_id?: string
          rrule?: string | null
          start_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "calendars"
            referencedColumns: ["id"]
          },
        ]
      }
      calendars: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          owner_id: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          owner_id: string
          visible?: boolean
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          visible?: boolean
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
          records: NonNullable<Json>
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          provider_id?: string | null
          records?: NonNullable<Json>
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          provider_id?: string | null
          records?: NonNullable<Json>
          status?: string
        }
        Relationships: []
      }
      drive_items: {
        Row: {
          created_at: string
          created_by: string
          id: string
          kind: string
          mime: string | null
          name: string
          owner_id: string
          parent_id: string | null
          size: number
          starred: boolean
          storage_path: string | null
          trashed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          mime?: string | null
          name: string
          owner_id: string
          parent_id?: string | null
          size?: number
          starred?: boolean
          storage_path?: string | null
          trashed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          mime?: string | null
          name?: string
          owner_id?: string
          parent_id?: string | null
          size?: number
          starred?: boolean
          storage_path?: string | null
          trashed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "drive_items_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "drive_items"
            referencedColumns: ["id"]
          },
        ]
      }
      drive_links: {
        Row: {
          allow_download: boolean
          created_at: string
          expires_at: string | null
          id: string
          item_id: string
          owner_id: string
          password_hash: string | null
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          allow_download?: boolean
          created_at?: string
          expires_at?: string | null
          id?: string
          item_id: string
          owner_id: string
          password_hash?: string | null
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          allow_download?: boolean
          created_at?: string
          expires_at?: string | null
          id?: string
          item_id?: string
          owner_id?: string
          password_hash?: string | null
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "drive_links_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "drive_items"
            referencedColumns: ["id"]
          },
        ]
      }
      drive_shares: {
        Row: {
          created_at: string
          id: string
          item_id: string
          owner_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          owner_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          owner_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drive_shares_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "drive_items"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
          custom_folder_id: string | null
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
        ComputedFields: never
        Insert: {
          alias_id?: string | null
          cc_addresses?: string[]
          created_at?: string
          custom_folder_id?: string | null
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
          custom_folder_id?: string | null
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
            foreignKeyName: "emails_custom_folder_id_fkey"
            columns: ["custom_folder_id"]
            isOneToOne: false
            referencedRelation: "mail_folders"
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
      internal_job_tokens: {
        Row: {
          created_at: string
          name: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          token?: string
        }
        Update: {
          created_at?: string
          name?: string
          token?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          company: string | null
          created_at: string
          email: string
          email_error: string | null
          email_sent: boolean
          id: string
          ip: string | null
          message: string
          name: string
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          email_error?: string | null
          email_sent?: boolean
          id?: string
          ip?: string | null
          message: string
          name: string
          source?: string
          status?: string
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          email_error?: string | null
          email_sent?: boolean
          id?: string
          ip?: string | null
          message?: string
          name?: string
          source?: string
          status?: string
        }
        Relationships: []
      }
      mail_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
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
      mail_domain_registry: {
        Row: {
          checked_at: string
          created_at: string
          domain_id: string | null
          name: string
          owner_id: string
          provider_id: string
          status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          created_at?: string
          domain_id?: string | null
          name: string
          owner_id: string
          provider_id: string
          status?: string
          verified_at?: string | null
        }
        Update: {
          checked_at?: string
          created_at?: string
          domain_id?: string | null
          name?: string
          owner_id?: string
          provider_id?: string
          status?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      mail_folders: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          parent_id: string | null
          parent_system: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          parent_id?: string | null
          parent_system?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          parent_id?: string | null
          parent_system?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_folders_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_folders_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "mail_folders"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
      meeting_participants: {
        Row: {
          created_at: string
          id: string
          identity: string
          meeting_id: string
          name: string
          role: string
          status: string
          ticket_hash: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          identity: string
          meeting_id: string
          name: string
          role?: string
          status?: string
          ticket_hash?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          identity?: string
          meeting_id?: string
          name?: string
          role?: string
          status?: string
          ticket_hash?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_participants_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_recordings: {
        Row: {
          drive_item_id: string | null
          egress_id: string | null
          ended_at: string | null
          id: string
          meeting_id: string
          owner_id: string
          started_at: string
          status: string
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          drive_item_id?: string | null
          egress_id?: string | null
          ended_at?: string | null
          id?: string
          meeting_id: string
          owner_id: string
          started_at?: string
          status?: string
          storage_path?: string | null
        }
        Update: {
          drive_item_id?: string | null
          egress_id?: string | null
          ended_at?: string | null
          id?: string
          meeting_id?: string
          owner_id?: string
          started_at?: string
          status?: string
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_recordings_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_transcripts: {
        Row: {
          action_items: NonNullable<Json>
          created_at: string
          id: string
          meeting_id: string
          owner_id: string
          segments: NonNullable<Json>
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          action_items?: NonNullable<Json>
          created_at?: string
          id?: string
          meeting_id: string
          owner_id: string
          segments?: NonNullable<Json>
          summary?: string | null
        }
        Update: {
          action_items?: NonNullable<Json>
          created_at?: string
          id?: string
          meeting_id?: string
          owner_id?: string
          segments?: NonNullable<Json>
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_transcripts_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          calendar_event_id: string | null
          code: string
          created_at: string
          id: string
          locked: boolean
          owner_id: string
          scheduled_at: string | null
          scheduled_end: string | null
          title: string
          waiting_room: boolean
        }
        ComputedFields: never
        Insert: {
          calendar_event_id?: string | null
          code: string
          created_at?: string
          id?: string
          locked?: boolean
          owner_id: string
          scheduled_at?: string | null
          scheduled_end?: string | null
          title?: string
          waiting_room?: boolean
        }
        Update: {
          calendar_event_id?: string | null
          code?: string
          created_at?: string
          id?: string
          locked?: boolean
          owner_id?: string
          scheduled_at?: string | null
          scheduled_end?: string | null
          title?: string
          waiting_room?: boolean
        }
        Relationships: []
      }
      personal_rooms: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          slug: string
          title: string
          waiting_room: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          slug: string
          title?: string
          waiting_room?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          slug?: string
          title?: string
          waiting_room?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          ai_provider: string
          created_at: string
          default_mailbox_id: string | null
          density: string
          display_name: string | null
          email: string | null
          id: string
          theme: string
        }
        ComputedFields: never
        Insert: {
          ai_provider?: string
          created_at?: string
          default_mailbox_id?: string | null
          density?: string
          display_name?: string | null
          email?: string | null
          id: string
          theme?: string
        }
        Update: {
          ai_provider?: string
          created_at?: string
          default_mailbox_id?: string | null
          density?: string
          display_name?: string | null
          email?: string | null
          id?: string
          theme?: string
        }
        Relationships: []
      }
      public_quota: {
        Row: {
          bucket: string
          calls: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          calls?: number
          window_start: string
        }
        Update: {
          bucket?: string
          calls?: number
          window_start?: string
        }
        Relationships: []
      }
      saved_places: {
        Row: {
          created_at: string
          id: string
          label: string
          lat: number
          lng: number
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string
          lat: number
          lng: number
          name: string
          owner_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          lat?: number
          lng?: number
          name?: string
          owner_id?: string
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
        ComputedFields: never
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
      service_usage: {
        Row: {
          calls: number
          service: string
          user_id: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          calls?: number
          service: string
          user_id: string
          window_start: string
        }
        Update: {
          calls?: number
          service?: string
          user_id?: string
          window_start?: string
        }
        Relationships: []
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
      apply_mail_organization: {
        Args: { _categories: Json; _moves: Json }
        Returns: Json
      }
      consume_public_quota: {
        Args: { _bucket: string; _limit: number; _window_seconds: number }
        Returns: boolean
      }
      consume_service_quota: {
        Args: {
          _per_day: number
          _per_minute: number
          _service: string
          _user_id: string
        }
        Returns: boolean
      }
      create_booking: {
        Args: {
          _answers: Json
          _buffer_min: number
          _end: string
          _event_type_id: string
          _guest_email: string
          _guest_name: string
          _guest_phone: string
          _location: string
          _notes: string
          _page_id: string
          _reschedule_of: string
          _start: string
          _time_zone: string
          _title: string
          _token_hash: string
        }
        Returns: string
      }
      drive_can_access: {
        Args: { _item: string; _min: string }
        Returns: boolean
      }
      drive_file_for_ticket: {
        Args: {
          _download: boolean
          _item: string
          _kind: string
          _subject: string
        }
        Returns: {
          name: string
          storage_path: string
        }[]
      }
      drive_object_access: {
        Args: { _min: string; _name: string }
        Returns: boolean
      }
      drive_object_can_delete: { Args: { _name: string }; Returns: boolean }
      drive_object_can_read: { Args: { _name: string }; Returns: boolean }
      drive_subtree: {
        Args: { _root: string }
        Returns: {
          id: string
          kind: string
          name: string
          parent_id: string
          size: number
          storage_path: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      purge_old_api_key_events: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      purge_old_spam: { Args: Record<PropertyKey, never>; Returns: undefined }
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
