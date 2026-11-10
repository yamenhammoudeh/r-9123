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
      abuse_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          invite_id: string | null
          reason: string
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          invite_id?: string | null
          reason: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          invite_id?: string | null
          reason?: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "abuse_reports_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "invites"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          entity_id: string
          entity_type: string
          id: string
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          entity_id: string
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          entity_id?: string
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          category: string
          created_at: string | null
          id: string
          setting_key: string
          setting_value: Json | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          id?: string
          setting_key: string
          setting_value?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      ai_prompt_templates: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          json_mode: boolean
          max_tokens: number | null
          name: string
          system_prompt: string | null
          temperature: number | null
          template_key: string
          updated_at: string
          updated_by: string | null
          user_prompt: string
          variables: Json
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          json_mode?: boolean
          max_tokens?: number | null
          name: string
          system_prompt?: string | null
          temperature?: number | null
          template_key: string
          updated_at?: string
          updated_by?: string | null
          user_prompt: string
          variables?: Json
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          json_mode?: boolean
          max_tokens?: number | null
          name?: string
          system_prompt?: string | null
          temperature?: number | null
          template_key?: string
          updated_at?: string
          updated_by?: string | null
          user_prompt?: string
          variables?: Json
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          display_order: number
          emoji: string | null
          id: string
          name: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          emoji?: string | null
          id?: string
          name: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          emoji?: string | null
          id?: string
          name?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_transfers: {
        Row: {
          amount: number
          created_at: string
          from_user_id: string
          id: string
          message: string | null
          status: string
          to_user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          from_user_id: string
          id?: string
          message?: string | null
          status?: string
          to_user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          from_user_id?: string
          id?: string
          message?: string | null
          status?: string
          to_user_id?: string
        }
        Relationships: []
      }
      consents: {
        Row: {
          granted_at: string
          id: string
          ip_address: unknown
          legal_basis: string
          parent_verified: boolean | null
          purpose: string
          scope: string
          user_agent: string | null
          user_id: string
          version: string
          withdrawn_at: string | null
        }
        Insert: {
          granted_at?: string
          id?: string
          ip_address?: unknown
          legal_basis?: string
          parent_verified?: boolean | null
          purpose: string
          scope: string
          user_agent?: string | null
          user_id: string
          version: string
          withdrawn_at?: string | null
        }
        Update: {
          granted_at?: string
          id?: string
          ip_address?: unknown
          legal_basis?: string
          parent_verified?: boolean | null
          purpose?: string
          scope?: string
          user_agent?: string | null
          user_id?: string
          version?: string
          withdrawn_at?: string | null
        }
        Relationships: []
      }
      contact_imports: {
        Row: {
          completed_at: string | null
          consent_version: string
          created_at: string
          error_message: string | null
          id: string
          provider: string
          requested_scopes: Json | null
          status: string
          total_fetched: number | null
          total_matched: number | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          consent_version: string
          created_at?: string
          error_message?: string | null
          id?: string
          provider: string
          requested_scopes?: Json | null
          status?: string
          total_fetched?: number | null
          total_matched?: number | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          consent_version?: string
          created_at?: string
          error_message?: string | null
          id?: string
          provider?: string
          requested_scopes?: Json | null
          status?: string
          total_fetched?: number | null
          total_matched?: number | null
          user_id?: string
        }
        Relationships: []
      }
      contacts_raw: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          external_contact_id: string | null
          hashed_email: string | null
          hashed_phone: string | null
          id: string
          import_id: string
          phone: string | null
          source_provider: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          external_contact_id?: string | null
          hashed_email?: string | null
          hashed_phone?: string | null
          id?: string
          import_id: string
          phone?: string | null
          source_provider: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          external_contact_id?: string | null
          hashed_email?: string | null
          hashed_phone?: string | null
          id?: string
          import_id?: string
          phone?: string | null
          source_provider?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_raw_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "contact_imports"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          id: string
          joined_at: string
          user_id: string
        }
        Insert: {
          conversation_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          listing_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          listing_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      currencies: {
        Row: {
          code: string
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          name: string
          symbol: string | null
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name: string
          symbol?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name?: string
          symbol?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      exchange_meetings: {
        Row: {
          created_at: string
          custom_location: string | null
          id: string
          location_type: string
          meeting_date: string | null
          meeting_time: string | null
          offer_id: string
          parent_approved: boolean | null
          shipping_note: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_location?: string | null
          id?: string
          location_type: string
          meeting_date?: string | null
          meeting_time?: string | null
          offer_id: string
          parent_approved?: boolean | null
          shipping_note?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_location?: string | null
          id?: string
          location_type?: string
          meeting_date?: string | null
          meeting_time?: string | null
          offer_id?: string
          parent_approved?: boolean | null
          shipping_note?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_meetings_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      favorite_folders: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          folder_id: string | null
          id: string
          listing_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          folder_id?: string | null
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          folder_id?: string | null
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "favorite_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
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
      fcm_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      friend_matches: {
        Row: {
          confidence_score: number | null
          created_at: string
          id: string
          match_type: string
          matched_user_id: string
          user_id: string
        }
        Insert: {
          confidence_score?: number | null
          created_at?: string
          id?: string
          match_type: string
          matched_user_id: string
          user_id: string
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          id?: string
          match_type?: string
          matched_user_id?: string
          user_id?: string
        }
        Relationships: []
      }
      invite_rate_limits: {
        Row: {
          id: string
          limit_count: number
          period: string
          reset_at: string
          used_count: number | null
          user_id: string
        }
        Insert: {
          id?: string
          limit_count: number
          period: string
          reset_at: string
          used_count?: number | null
          user_id: string
        }
        Update: {
          id?: string
          limit_count?: number
          period?: string
          reset_at?: string
          used_count?: number | null
          user_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          channel: string
          created_at: string
          id: string
          invite_message: string
          invite_token: string
          inviter_id: string
          recipient_email: string | null
          recipient_phone: string | null
          sent_at: string | null
          status: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          channel: string
          created_at?: string
          id?: string
          invite_message: string
          invite_token: string
          inviter_id: string
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          channel?: string
          created_at?: string
          id?: string
          invite_message?: string
          invite_token?: string
          inviter_id?: string
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          additional_option: string | null
          category: string
          condition: string
          created_at: string
          description: string
          extra_categories: string[]
          id: string
          images: string[]
          latitude: number | null
          likes_count: number
          listing_type: string
          location: string
          longitude: number | null
          price: number | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          additional_option?: string | null
          category: string
          condition: string
          created_at?: string
          description: string
          extra_categories?: string[]
          id?: string
          images?: string[]
          latitude?: number | null
          likes_count?: number
          listing_type: string
          location: string
          longitude?: number | null
          price?: number | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          additional_option?: string | null
          category?: string
          condition?: string
          created_at?: string
          description?: string
          extra_categories?: string[]
          id?: string
          images?: string[]
          latitude?: number | null
          likes_count?: number
          listing_type?: string
          location?: string
          longitude?: number | null
          price?: number | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          image_url: string | null
          sender_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          image_url?: string | null
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          image_url?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          image_url: string | null
          link_url: string | null
          message: string
          meta: Json
          read: boolean | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          image_url?: string | null
          link_url?: string | null
          message: string
          meta?: Json
          read?: boolean | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          image_url?: string | null
          link_url?: string | null
          message?: string
          meta?: Json
          read?: boolean | null
          title?: string
          type?: string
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
      offer_items: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          offer_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          offer_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          offer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_items_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          coin_amount: number | null
          counter_offer_id: string | null
          created_at: string
          expires_at: string
          from_user_id: string
          id: string
          listing_id: string | null
          message: string | null
          offer_type: string
          parent_approved: boolean | null
          status: string
          swap_listing_id: string | null
          to_user_id: string
          viewed: boolean | null
        }
        Insert: {
          coin_amount?: number | null
          counter_offer_id?: string | null
          created_at?: string
          expires_at?: string
          from_user_id: string
          id?: string
          listing_id?: string | null
          message?: string | null
          offer_type: string
          parent_approved?: boolean | null
          status?: string
          swap_listing_id?: string | null
          to_user_id: string
          viewed?: boolean | null
        }
        Update: {
          coin_amount?: number | null
          counter_offer_id?: string | null
          created_at?: string
          expires_at?: string
          from_user_id?: string
          id?: string
          listing_id?: string | null
          message?: string | null
          offer_type?: string
          parent_approved?: boolean | null
          status?: string
          swap_listing_id?: string | null
          to_user_id?: string
          viewed?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "offers_counter_offer_id_fkey"
            columns: ["counter_offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_swap_listing_id_fkey"
            columns: ["swap_listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_slides: {
        Row: {
          active: boolean
          button_text: string | null
          created_at: string
          description: string
          id: string
          image_url: string
          slide_order: number
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          button_text?: string | null
          created_at?: string
          description: string
          id?: string
          image_url: string
          slide_order: number
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          button_text?: string | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string
          slide_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      parent_child_links: {
        Row: {
          child_id: string
          id: string
          link_token: string
          linked_at: string
          parent_id: string
          status: string
        }
        Insert: {
          child_id: string
          id?: string
          link_token: string
          linked_at?: string
          parent_id: string
          status?: string
        }
        Update: {
          child_id?: string
          id?: string
          link_token?: string
          linked_at?: string
          parent_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_child_links_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_child_links_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_verification_attempts: {
        Row: {
          attempt_count: number
          created_at: string
          expires_at: string
          id: string
          last_attempt_at: string
          phone_number: string
          user_id: string | null
          verification_code: string
          verified: boolean
        }
        Insert: {
          attempt_count?: number
          created_at?: string
          expires_at: string
          id?: string
          last_attempt_at?: string
          phone_number: string
          user_id?: string | null
          verification_code: string
          verified?: boolean
        }
        Update: {
          attempt_count?: number
          created_at?: string
          expires_at?: string
          id?: string
          last_attempt_at?: string
          phone_number?: string
          user_id?: string | null
          verification_code?: string
          verified?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age_verified: boolean | null
          avatar_url: string | null
          bio: string | null
          coins: number
          cover_image_url: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          full_name: string
          has_seen_product_tour: boolean | null
          hashed_email: string | null
          hashed_phone: string | null
          hide_home_address: boolean | null
          hide_meeting_address: boolean | null
          hide_school_address: boolean | null
          home_address: string | null
          id: string
          location: string | null
          meeting_address: string | null
          notification_messages: boolean | null
          notification_offers: boolean | null
          notification_searches: boolean | null
          parent_approved: boolean | null
          parent_consent_verified: boolean | null
          parent_email: string | null
          phone: string | null
          phone_number: string | null
          phone_verified: boolean | null
          referral_code: string | null
          school_address: string | null
          school_name: string | null
          updated_at: string
        }
        Insert: {
          age_verified?: boolean | null
          avatar_url?: string | null
          bio?: string | null
          coins?: number
          cover_image_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name: string
          has_seen_product_tour?: boolean | null
          hashed_email?: string | null
          hashed_phone?: string | null
          hide_home_address?: boolean | null
          hide_meeting_address?: boolean | null
          hide_school_address?: boolean | null
          home_address?: string | null
          id: string
          location?: string | null
          meeting_address?: string | null
          notification_messages?: boolean | null
          notification_offers?: boolean | null
          notification_searches?: boolean | null
          parent_approved?: boolean | null
          parent_consent_verified?: boolean | null
          parent_email?: string | null
          phone?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          referral_code?: string | null
          school_address?: string | null
          school_name?: string | null
          updated_at?: string
        }
        Update: {
          age_verified?: boolean | null
          avatar_url?: string | null
          bio?: string | null
          coins?: number
          cover_image_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string
          has_seen_product_tour?: boolean | null
          hashed_email?: string | null
          hashed_phone?: string | null
          hide_home_address?: boolean | null
          hide_meeting_address?: boolean | null
          hide_school_address?: boolean | null
          home_address?: string | null
          id?: string
          location?: string | null
          meeting_address?: string | null
          notification_messages?: boolean | null
          notification_offers?: boolean | null
          notification_searches?: boolean | null
          parent_approved?: boolean | null
          parent_consent_verified?: boolean | null
          parent_email?: string | null
          phone?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          referral_code?: string | null
          school_address?: string | null
          school_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      referral_settings: {
        Row: {
          coins_for_referee: number
          coins_for_referrer: number
          id: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          coins_for_referee?: number
          coins_for_referrer?: number
          id?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          coins_for_referee?: number
          coins_for_referrer?: number
          id?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          coins_awarded: boolean | null
          created_at: string | null
          id: string
          referee_id: string
          referrer_id: string
        }
        Insert: {
          coins_awarded?: boolean | null
          created_at?: string | null
          id?: string
          referee_id: string
          referrer_id: string
        }
        Update: {
          coins_awarded?: boolean | null
          created_at?: string | null
          id?: string
          referee_id?: string
          referrer_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          description: string | null
          id: string
          reason: string
          reported_listing_id: string | null
          reported_message_id: string | null
          reported_user_id: string | null
          reporter_id: string
          status: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          reason: string
          reported_listing_id?: string | null
          reported_message_id?: string | null
          reported_user_id?: string | null
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          reason?: string
          reported_listing_id?: string | null
          reported_message_id?: string | null
          reported_user_id?: string | null
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_listing_id_fkey"
            columns: ["reported_listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reported_message_id_fkey"
            columns: ["reported_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          listing_id: string | null
          rating: number
          reviewed_id: string
          reviewer_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          listing_id?: string | null
          rating: number
          reviewed_id: string
          reviewer_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          listing_id?: string | null
          rating?: number
          reviewed_id?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewed_id_fkey"
            columns: ["reviewed_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          categories: string[] | null
          condition: string | null
          created_at: string
          id: string
          last_notified_at: string | null
          listing_types: string[] | null
          max_distance: number | null
          max_price: number | null
          min_price: number | null
          notification_frequency: string | null
          notifications_enabled: boolean | null
          search_name: string
          search_query: string | null
          sort_by: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          categories?: string[] | null
          condition?: string | null
          created_at?: string
          id?: string
          last_notified_at?: string | null
          listing_types?: string[] | null
          max_distance?: number | null
          max_price?: number | null
          min_price?: number | null
          notification_frequency?: string | null
          notifications_enabled?: boolean | null
          search_name: string
          search_query?: string | null
          sort_by?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          categories?: string[] | null
          condition?: string | null
          created_at?: string
          id?: string
          last_notified_at?: string | null
          listing_types?: string[] | null
          max_distance?: number | null
          max_price?: number | null
          min_price?: number | null
          notification_frequency?: string | null
          notifications_enabled?: boolean | null
          search_name?: string
          search_query?: string | null
          sort_by?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      search_notifications: {
        Row: {
          id: string
          listing_id: string
          read: boolean | null
          saved_search_id: string
          sent_at: string
        }
        Insert: {
          id?: string
          listing_id: string
          read?: boolean | null
          saved_search_id: string
          sent_at?: string
        }
        Update: {
          id?: string
          listing_id?: string
          read?: boolean | null
          saved_search_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_notifications_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_notifications_saved_search_id_fkey"
            columns: ["saved_search_id"]
            isOneToOne: false
            referencedRelation: "saved_searches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_bans: {
        Row: {
          ban_end: string | null
          banned_by: string
          created_at: string
          id: string
          is_active: boolean
          reason: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ban_end?: string | null
          banned_by: string
          created_at?: string
          id?: string
          is_active?: boolean
          reason: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ban_end?: string | null
          banned_by?: string
          created_at?: string
          id?: string
          is_active?: boolean
          reason?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
          id?: string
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
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          related_listing_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description: string
          id?: string
          related_listing_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          related_listing_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_related_listing_id_fkey"
            columns: ["related_listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
      is_conversation_participant: {
        Args: { _conversation_id: string; _user_id: string }
        Returns: boolean
      }
      populate_profile_hashes: { Args: never; Returns: undefined }
    }
    Enums: {
      app_role: "child" | "parent" | "admin"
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
      app_role: ["child", "parent", "admin"],
    },
  },
} as const
