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
      access_application_questions: {
        Row: {
          created_at: string
          helper_text: string
          icon: string
          id: string
          input_type: string
          is_active: boolean
          is_required: boolean
          label: string
          placeholder: string
          question_text: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          helper_text?: string
          icon?: string
          id?: string
          input_type?: string
          is_active?: boolean
          is_required?: boolean
          label: string
          placeholder?: string
          question_text: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          helper_text?: string
          icon?: string
          id?: string
          input_type?: string
          is_active?: boolean
          is_required?: boolean
          label?: string
          placeholder?: string
          question_text?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      access_applications: {
        Row: {
          answers: NonNullable<Json>
          beat_id: string | null
          beat_title: string | null
          created_at: string
          email: string | null
          id: string
          ip: string | null
          music: string | null
          name: string | null
          phone: string | null
          source: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          beat_id?: string | null
          beat_title?: string | null
          created_at?: string
          email?: string | null
          id?: string
          ip?: string | null
          music?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          beat_id?: string | null
          beat_title?: string | null
          created_at?: string
          email?: string | null
          id?: string
          ip?: string | null
          music?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      ad_events: {
        Row: {
          ad_id: string
          created_at: string
          event: string
          id: string
        }
        ComputedFields: never
        Insert: {
          ad_id: string
          created_at?: string
          event: string
          id?: string
        }
        Update: {
          ad_id?: string
          created_at?: string
          event?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_events_ad_id_fkey"
            columns: ["ad_id"]
            isOneToOne: false
            referencedRelation: "ad_spots"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_spots: {
        Row: {
          clicks: number
          cover_url: string | null
          created_at: string
          cta_label: string | null
          cta_url: string | null
          id: string
          impressions: number
          is_active: boolean
          media_type: string
          media_url: string
          skips: number
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          cover_url?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          id?: string
          impressions?: number
          is_active?: boolean
          media_type?: string
          media_url: string
          skips?: number
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          clicks?: number
          cover_url?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          id?: string
          impressions?: number
          is_active?: boolean
          media_type?: string
          media_url?: string
          skips?: number
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_email_drafts: {
        Row: {
          attachments: NonNullable<Json>
          audience: string[]
          body: string
          created_at: string
          created_by: string | null
          id: string
          mode: string
          subject: string
          to_email: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          audience?: string[]
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          mode?: string
          subject?: string
          to_email?: string | null
          updated_at?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          audience?: string[]
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          mode?: string
          subject?: string
          to_email?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      admin_record_trash: {
        Row: {
          deleted_at: string
          deleted_by: string
          id: string
          payload: NonNullable<Json>
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          deleted_by: string
          id?: string
          payload: NonNullable<Json>
          record_id: string
          table_name: string
        }
        Update: {
          deleted_at?: string
          deleted_by?: string
          id?: string
          payload?: NonNullable<Json>
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      agreements: {
        Row: {
          accepted_at: string
          agreement_id: string
          agreement_text: string
          beat_id: string
          beat_title: string
          created_at: string
          credit_snapshot: Json | null
          credits_used: number
          download_id: string | null
          file_type: string
          id: string
          license_type: string
          pdf_url: string | null
          producer_name: string
          user_email: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          agreement_id: string
          agreement_text: string
          beat_id: string
          beat_title: string
          created_at?: string
          credit_snapshot?: Json | null
          credits_used?: number
          download_id?: string | null
          file_type?: string
          id?: string
          license_type?: string
          pdf_url?: string | null
          producer_name?: string
          user_email: string
          user_id: string
          user_name: string
        }
        Update: {
          accepted_at?: string
          agreement_id?: string
          agreement_text?: string
          beat_id?: string
          beat_title?: string
          created_at?: string
          credit_snapshot?: Json | null
          credits_used?: number
          download_id?: string | null
          file_type?: string
          id?: string
          license_type?: string
          pdf_url?: string | null
          producer_name?: string
          user_email?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreements_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_download_id_fkey"
            columns: ["download_id"]
            isOneToOne: false
            referencedRelation: "downloads"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_ballots: {
        Row: {
          created_at: string
          id: string
          period_key: string
          styles: string[]
          suggestion: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          period_key: string
          styles: string[]
          suggestion?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          period_key?: string
          styles?: string[]
          suggestion?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_ballots_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_beat_exclusions: {
        Row: {
          beat_id: string
          created_at: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          created_at?: string
          reason?: string | null
        }
        Update: {
          beat_id?: string
          created_at?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "all_access_beat_exclusions_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: true
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_claims: {
        Row: {
          beat_id: string
          claimed_at: string
          id: string
          purchase_license_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          claimed_at?: string
          id?: string
          purchase_license_id?: string | null
          user_id: string
        }
        Update: {
          beat_id?: string
          claimed_at?: string
          id?: string
          purchase_license_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_claims_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_access_claims_purchase_license_id_fkey"
            columns: ["purchase_license_id"]
            isOneToOne: true
            referencedRelation: "purchase_licenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "all_access_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_memberships: {
        Row: {
          benefits_eligible: boolean
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          last_payment_at: string | null
          payment_environment: string
          payment_kind: string
          plan_id: string
          renewal_amount_cents: number
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          benefits_eligible?: boolean
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          last_payment_at?: string | null
          payment_environment?: string
          payment_kind?: string
          plan_id?: string
          renewal_amount_cents?: number
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          benefits_eligible?: boolean
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          last_payment_at?: string | null
          payment_environment?: string
          payment_kind?: string
          plan_id?: string
          renewal_amount_cents?: number
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_payments: {
        Row: {
          amount_paid_cents: number
          created_at: string
          id: string
          paid_at: string
          payment_environment: string
          payment_kind: string
          stripe_payment_id: string
          stripe_subscription_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid_cents: number
          created_at?: string
          id?: string
          paid_at: string
          payment_environment: string
          payment_kind: string
          stripe_payment_id: string
          stripe_subscription_id?: string | null
          user_id: string
        }
        Update: {
          amount_paid_cents?: number
          created_at?: string
          id?: string
          paid_at?: string
          payment_environment?: string
          payment_kind?: string
          stripe_payment_id?: string
          stripe_subscription_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_pending_claims: {
        Row: {
          amount_paid_cents: number
          claimed_at: string | null
          claimed_by: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          email: string
          payment_environment: string
          payment_kind: string
          stripe_customer_id: string
          stripe_session_id: string
          stripe_subscription_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          amount_paid_cents: number
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          email: string
          payment_environment: string
          payment_kind: string
          stripe_customer_id: string
          stripe_session_id: string
          stripe_subscription_id?: string | null
          token: string
        }
        Update: {
          amount_paid_cents?: number
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          email?: string
          payment_environment?: string
          payment_kind?: string
          stripe_customer_id?: string
          stripe_session_id?: string
          stripe_subscription_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_pending_claims_claimed_by_fkey"
            columns: ["claimed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_polls: {
        Row: {
          period_key: string
          phase: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          period_key: string
          phase?: string
          updated_at?: string
        }
        Update: {
          period_key?: string
          phase?: string
          updated_at?: string
        }
        Relationships: []
      }
      all_access_questions: {
        Row: {
          body: string
          category: string
          created_at: string
          credit_used: boolean
          id: string
          music_link: string | null
          period_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category: string
          created_at?: string
          credit_used?: boolean
          id?: string
          music_link?: string | null
          period_key: string
          user_id: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          credit_used?: boolean
          id?: string
          music_link?: string | null
          period_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_questions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_replies: {
        Row: {
          body: string
          created_at: string
          duration_seconds: number | null
          id: string
          kind: string
          question_id: string
          voice_path: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          kind: string
          question_id: string
          voice_path?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          kind?: string
          question_id?: string
          voice_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "all_access_replies_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "all_access_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_requested_releases: {
        Row: {
          beat_id: string
          created_at: string
          period_key: string
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          created_at?: string
          period_key: string
        }
        Update: {
          beat_id?: string
          created_at?: string
          period_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "all_access_requested_releases_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: true
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_settings: {
        Row: {
          enabled: boolean
          id: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "all_access_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      all_access_webhook_events: {
        Row: {
          created_at: string
          environment: string
          event_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment: string
          event_id: string
        }
        Update: {
          created_at?: string
          environment?: string
          event_id?: string
        }
        Relationships: []
      }
      audio_tag_settings: {
        Row: {
          created_at: string
          id: number
          interval_seconds: number
          is_enabled: boolean
          start_offset_seconds: number
          tag_url: string | null
          updated_at: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          interval_seconds?: number
          is_enabled?: boolean
          start_offset_seconds?: number
          tag_url?: string | null
          updated_at?: string
          volume?: number
        }
        Update: {
          created_at?: string
          id?: number
          interval_seconds?: number
          is_enabled?: boolean
          start_offset_seconds?: number
          tag_url?: string | null
          updated_at?: string
          volume?: number
        }
        Relationships: []
      }
      beat_checkout_fulfillments: {
        Row: {
          environment: string
          lease_token: string | null
          lease_until: string | null
          session_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          environment: string
          lease_token?: string | null
          lease_until?: string | null
          session_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          environment?: string
          lease_token?: string | null
          lease_until?: string | null
          session_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      beat_claims: {
        Row: {
          beat_id: string
          checkout_session_id: string | null
          created_at: string
          device_fingerprint: string | null
          email: string
          expires_at: string
          id: string
          ip_address: string | null
          purchased_at: string | null
          source: string | null
          token: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          checkout_session_id?: string | null
          created_at?: string
          device_fingerprint?: string | null
          email: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          purchased_at?: string | null
          source?: string | null
          token: string
          user_agent?: string | null
        }
        Update: {
          beat_id?: string
          checkout_session_id?: string | null
          created_at?: string
          device_fingerprint?: string | null
          email?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          purchased_at?: string | null
          source?: string | null
          token?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beat_claims_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_credit_configs: {
        Row: {
          admin_notes: string
          beat_id: string
          contributors: NonNullable<Json>
          created_at: string
          production_credit: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string
          beat_id: string
          contributors?: NonNullable<Json>
          created_at?: string
          production_credit?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admin_notes?: string
          beat_id?: string
          contributors?: NonNullable<Json>
          created_at?: string
          production_credit?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beat_credit_configs_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: true
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_free_claims: {
        Row: {
          created_at: string
          email: string
          environment: string
          promo_id: string
          request_data: NonNullable<Json>
          request_id: string
          session_data: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          environment: string
          promo_id: string
          request_data: NonNullable<Json>
          request_id: string
          session_data: NonNullable<Json>
        }
        Update: {
          created_at?: string
          email?: string
          environment?: string
          promo_id?: string
          request_data?: NonNullable<Json>
          request_id?: string
          session_data?: NonNullable<Json>
        }
        Relationships: []
      }
      beat_funnel_leads: {
        Row: {
          captured_at: string
          email: string
          forward_error: string | null
          forwarded_at: string | null
          funnel_id: string
          id: string
          ip: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          email: string
          forward_error?: string | null
          forwarded_at?: string | null
          funnel_id: string
          id?: string
          ip?: string | null
          user_agent?: string | null
        }
        Update: {
          captured_at?: string
          email?: string
          forward_error?: string | null
          forwarded_at?: string | null
          funnel_id?: string
          id?: string
          ip?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beat_funnel_leads_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "beat_funnels"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_funnels: {
        Row: {
          audio_url: string | null
          beat_id: string | null
          content: NonNullable<Json>
          cover_url: string | null
          created_at: string
          download_url: string
          headline: string | null
          id: string
          is_active: boolean
          slug: string
          title: string
          updated_at: string
          video_url: string | null
          view_count: number
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          beat_id?: string | null
          content?: NonNullable<Json>
          cover_url?: string | null
          created_at?: string
          download_url: string
          headline?: string | null
          id?: string
          is_active?: boolean
          slug: string
          title: string
          updated_at?: string
          video_url?: string | null
          view_count?: number
        }
        Update: {
          audio_url?: string | null
          beat_id?: string | null
          content?: NonNullable<Json>
          cover_url?: string | null
          created_at?: string
          download_url?: string
          headline?: string | null
          id?: string
          is_active?: boolean
          slug?: string
          title?: string
          updated_at?: string
          video_url?: string | null
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "beat_funnels_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_landing_attachments: {
        Row: {
          beat_id: string
          created_at: string
          filename: string
          id: string
          mime_type: string | null
          size_bytes: number | null
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          created_at?: string
          filename: string
          id?: string
          mime_type?: string | null
          size_bytes?: number | null
          sort_order?: number
          storage_path: string
        }
        Update: {
          beat_id?: string
          created_at?: string
          filename?: string
          id?: string
          mime_type?: string | null
          size_bytes?: number | null
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "beat_landing_attachments_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_landing_inquiries: {
        Row: {
          answers: NonNullable<Json>
          beat_id: string | null
          created_at: string
          email: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          beat_id?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
        }
        Update: {
          answers?: NonNullable<Json>
          beat_id?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "beat_landing_inquiries_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_landing_inquiry_questions: {
        Row: {
          active: boolean
          created_at: string
          field_type: string
          id: string
          label: string
          placeholder: string | null
          required: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          field_type?: string
          id?: string
          label: string
          placeholder?: string | null
          required?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          field_type?: string
          id?: string
          label?: string
          placeholder?: string | null
          required?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      beat_lead_captures: {
        Row: {
          beat_id: string | null
          created_at: string
          email: string
          first_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          beat_id?: string | null
          created_at?: string
          email: string
          first_name: string
          id?: string
        }
        Update: {
          beat_id?: string | null
          created_at?: string
          email?: string
          first_name?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beat_lead_captures_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_plays: {
        Row: {
          beat_id: string
          created_at: string
          id: string
          is_member: boolean
          session_key: string | null
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          created_at?: string
          id?: string
          is_member?: boolean
          session_key?: string | null
        }
        Update: {
          beat_id?: string
          created_at?: string
          id?: string
          is_member?: boolean
          session_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beat_plays_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      beat_promo_redemptions: {
        Row: {
          created_at: string
          environment: string
          promo_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment: string
          promo_id: string
          session_id: string
        }
        Update: {
          created_at?: string
          environment?: string
          promo_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beat_promo_redemptions_environment_promo_id_fkey"
            columns: ["environment", "promo_id"]
            isOneToOne: false
            referencedRelation: "beat_promo_usage"
            referencedColumns: ["environment", "promo_id"]
          },
        ]
      }
      beat_promo_usage: {
        Row: {
          environment: string
          legacy_count: number
          promo_id: string
        }
        ComputedFields: never
        Insert: {
          environment: string
          legacy_count?: number
          promo_id: string
        }
        Update: {
          environment?: string
          legacy_count?: number
          promo_id?: string
        }
        Relationships: []
      }
      beat_requests: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          reference_artists: string | null
          status: string
          style: string | null
          tempo: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          reference_artists?: string | null
          status?: string
          style?: string | null
          tempo?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          reference_artists?: string | null
          status?: string
          style?: string | null
          tempo?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      beat_tag_assignments: {
        Row: {
          beat_id: string
          created_at: string
          id: string
          tag_slug: string
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          created_at?: string
          id?: string
          tag_slug: string
        }
        Update: {
          beat_id?: string
          created_at?: string
          id?: string
          tag_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "beat_tag_assignments_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beat_tag_assignments_tag_slug_fkey"
            columns: ["tag_slug"]
            isOneToOne: false
            referencedRelation: "beat_tags"
            referencedColumns: ["slug"]
          },
        ]
      }
      beat_tags: {
        Row: {
          created_at: string
          label: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          label: string
          slug: string
        }
        Update: {
          created_at?: string
          label?: string
          slug?: string
        }
        Relationships: []
      }
      beats: {
        Row: {
          application_url: string | null
          audio_url: string | null
          audio_url_tagged: string | null
          audio_url_wav: string | null
          bpm: number
          checkout_url: string | null
          cover_url: string | null
          created_at: string
          custom_video_recorded_at: string | null
          custom_video_url: string | null
          discount_price_cents: number
          duration_seconds: number
          exclusive_price_cents: number | null
          genre: string
          id: string
          is_active: boolean
          is_featured: boolean
          is_landing_published: boolean
          is_member_only: boolean
          landing_slug: string | null
          landing_visibility: string
          mood: string
          music_key: string
          nonexclusive_price_cents: number | null
          price_cents: number
          producer_name: string
          release_at: string | null
          seo_description: string | null
          seo_title: string | null
          single_sale_description: string | null
          single_sale_enabled: boolean
          single_sale_price_cents: number | null
          stems_url: string | null
          title: string
          trackout_price_cents: number | null
        }
        ComputedFields: never
        Insert: {
          application_url?: string | null
          audio_url?: string | null
          audio_url_tagged?: string | null
          audio_url_wav?: string | null
          bpm: number
          checkout_url?: string | null
          cover_url?: string | null
          created_at?: string
          custom_video_recorded_at?: string | null
          custom_video_url?: string | null
          discount_price_cents?: number
          duration_seconds: number
          exclusive_price_cents?: number | null
          genre: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          is_landing_published?: boolean
          is_member_only?: boolean
          landing_slug?: string | null
          landing_visibility?: string
          mood: string
          music_key: string
          nonexclusive_price_cents?: number | null
          price_cents?: number
          producer_name?: string
          release_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          single_sale_description?: string | null
          single_sale_enabled?: boolean
          single_sale_price_cents?: number | null
          stems_url?: string | null
          title: string
          trackout_price_cents?: number | null
        }
        Update: {
          application_url?: string | null
          audio_url?: string | null
          audio_url_tagged?: string | null
          audio_url_wav?: string | null
          bpm?: number
          checkout_url?: string | null
          cover_url?: string | null
          created_at?: string
          custom_video_recorded_at?: string | null
          custom_video_url?: string | null
          discount_price_cents?: number
          duration_seconds?: number
          exclusive_price_cents?: number | null
          genre?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          is_landing_published?: boolean
          is_member_only?: boolean
          landing_slug?: string | null
          landing_visibility?: string
          mood?: string
          music_key?: string
          nonexclusive_price_cents?: number | null
          price_cents?: number
          producer_name?: string
          release_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          single_sale_description?: string | null
          single_sale_enabled?: boolean
          single_sale_price_cents?: number | null
          stems_url?: string | null
          title?: string
          trackout_price_cents?: number | null
        }
        Relationships: []
      }
      catalog_options: {
        Row: {
          created_at: string
          id: string
          sort_order: number
          type: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          sort_order?: number
          type: string
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          sort_order?: number
          type?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          audio_duration_seconds: number | null
          audio_mime: string | null
          audio_url: string | null
          body: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
          sender_role: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          audio_duration_seconds?: number | null
          audio_mime?: string | null
          audio_url?: string | null
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
          sender_role: string
          thread_id: string
        }
        Update: {
          audio_duration_seconds?: number | null
          audio_mime?: string | null
          audio_url?: string | null
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
          sender_role?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          last_message_preview: string | null
          status: string
          unread_for_admin: number
          unread_for_user: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          status?: string
          unread_for_admin?: number
          unread_for_user?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          status?: string
          unread_for_admin?: number
          unread_for_user?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          created_at: string
          description: string | null
          id: string
          sort_order: number
          title: string
          updated_at: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
          video_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: []
      }
      crm_prospects: {
        Row: {
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string | null
          next_follow_up_at: string | null
          notes: string
          phone: string | null
          source: string
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string | null
          next_follow_up_at?: string | null
          notes?: string
          phone?: string | null
          source?: string
          stage?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string | null
          next_follow_up_at?: string | null
          notes?: string
          phone?: string | null
          source?: string
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_email: string | null
          details: string
          due_date: string | null
          id: string
          prospect_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          details?: string
          due_date?: string | null
          id?: string
          prospect_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          details?: string
          due_date?: string | null
          id?: string
          prospect_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_tasks_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "crm_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      downloads: {
        Row: {
          beat_id: string
          created_at: string
          credits_used: number
          file_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          created_at?: string
          credits_used?: number
          file_type?: string
          id?: string
          user_id: string
        }
        Update: {
          beat_id?: string
          created_at?: string
          credits_used?: number
          file_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "downloads_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          created_at: string
          enabled: boolean
          html: string
          id: string
          name: string
          preview_text: string | null
          subject: string
          template_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          html: string
          id?: string
          name: string
          preview_text?: string | null
          subject: string
          template_key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          html?: string
          id?: string
          name?: string
          preview_text?: string | null
          subject?: string
          template_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      exclusive_bids: {
        Row: {
          amount: number
          beat_id: string
          created_at: string
          id: string
          note: string | null
          request_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          beat_id: string
          created_at?: string
          id?: string
          note?: string | null
          request_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          beat_id?: string
          created_at?: string
          id?: string
          note?: string | null
          request_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exclusive_bids_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_bids_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "exclusive_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_bids_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exclusive_requests: {
        Row: {
          beat_id: string
          bid_deadline: string | null
          closed_at: string | null
          created_at: string
          id: string
          intended_use: string | null
          minimum_bid: number | null
          notes: string | null
          opened_at: string | null
          requested_amount: number | null
          requested_by: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          beat_id: string
          bid_deadline?: string | null
          closed_at?: string | null
          created_at?: string
          id?: string
          intended_use?: string | null
          minimum_bid?: number | null
          notes?: string | null
          opened_at?: string | null
          requested_amount?: number | null
          requested_by: string
          status?: string
          updated_at?: string
        }
        Update: {
          beat_id?: string
          bid_deadline?: string | null
          closed_at?: string | null
          created_at?: string
          id?: string
          intended_use?: string | null
          minimum_bid?: number | null
          notes?: string | null
          opened_at?: string | null
          requested_amount?: number | null
          requested_by?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exclusive_requests_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      global_video: {
        Row: {
          contact_email: string | null
          contact_instagram: string | null
          contact_phone: string | null
          id: number
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_instagram?: string | null
          contact_phone?: string | null
          id?: number
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          contact_email?: string | null
          contact_instagram?: string | null
          contact_phone?: string | null
          id?: number
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      home_gallery_images: {
        Row: {
          alt: string | null
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          sort_order: number
          transition: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          created_at?: string
          id?: string
          image_url: string
          is_active?: boolean
          sort_order?: number
          transition?: string
          updated_at?: string
        }
        Update: {
          alt?: string | null
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          sort_order?: number
          transition?: string
          updated_at?: string
        }
        Relationships: []
      }
      homepage_settings: {
        Row: {
          hero_image_filter: NonNullable<Json>
          hero_media_type: string
          hero_media_url: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          hero_image_filter?: NonNullable<Json>
          hero_media_type?: string
          hero_media_url?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          hero_image_filter?: NonNullable<Json>
          hero_media_type?: string
          hero_media_url?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      inquiry_replies: {
        Row: {
          body: string
          created_at: string
          error: string | null
          id: string
          sent_by: string
          source_id: string
          source_table: string
          status: string
          subject: string
          to_email: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          error?: string | null
          id?: string
          sent_by: string
          source_id: string
          source_table: string
          status?: string
          subject: string
          to_email: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          error?: string | null
          id?: string
          sent_by?: string
          source_id?: string
          source_table?: string
          status?: string
          subject?: string
          to_email?: string
          updated_at?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          claimed_by_user_id: string | null
          created_at: string
          created_by: string | null
          email: string | null
          environment: string
          expires_at: string
          id: string
          revoked_at: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          tier: string
          token: string
          updated_at: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          claimed_by_user_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          environment?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: string
          token: string
          updated_at?: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          claimed_by_user_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          environment?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: string
          token?: string
          updated_at?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      lease_orders: {
        Row: {
          amount_cents: number
          beat_id: string | null
          created_at: string
          email: string
          id: string
          license_tier: string | null
          stripe_session_id: string | null
          used_first_time_discount: boolean
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          beat_id?: string | null
          created_at?: string
          email: string
          id?: string
          license_tier?: string | null
          stripe_session_id?: string | null
          used_first_time_discount?: boolean
        }
        Update: {
          amount_cents?: number
          beat_id?: string | null
          created_at?: string
          email?: string
          id?: string
          license_tier?: string | null
          stripe_session_id?: string | null
          used_first_time_discount?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "lease_orders_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          beat_id: string | null
          content: string
          created_at: string
          id: string
          is_pinned: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          beat_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          beat_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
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
          target_url: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          target_url?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          target_url?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      offer_page_settings: {
        Row: {
          beat_title: string | null
          benefits: NonNullable<Json>
          benefits_title: string | null
          checkout_copy: string | null
          eyebrow: string | null
          headline_template: string | null
          id: string
          intro_text: string | null
          price_display: string | null
          section_order: NonNullable<Json>
          show_intro_text: boolean
          show_video_body: boolean
          show_video_cta: boolean
          subheadline: string | null
          updated_at: string
          video_body: string | null
          video_cta_text: string
          video_title: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          beat_title?: string | null
          benefits?: NonNullable<Json>
          benefits_title?: string | null
          checkout_copy?: string | null
          eyebrow?: string | null
          headline_template?: string | null
          id?: string
          intro_text?: string | null
          price_display?: string | null
          section_order?: NonNullable<Json>
          show_intro_text?: boolean
          show_video_body?: boolean
          show_video_cta?: boolean
          subheadline?: string | null
          updated_at?: string
          video_body?: string | null
          video_cta_text?: string
          video_title?: string | null
          video_url?: string | null
        }
        Update: {
          beat_title?: string | null
          benefits?: NonNullable<Json>
          benefits_title?: string | null
          checkout_copy?: string | null
          eyebrow?: string | null
          headline_template?: string | null
          id?: string
          intro_text?: string | null
          price_display?: string | null
          section_order?: NonNullable<Json>
          show_intro_text?: boolean
          show_video_body?: boolean
          show_video_cta?: boolean
          subheadline?: string | null
          updated_at?: string
          video_body?: string | null
          video_cta_text?: string
          video_title?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          birthday: string | null
          created_at: string
          credits_balance: number
          current_period_end: string | null
          display_name: string | null
          email: string | null
          full_name: string | null
          id: string
          music_link: string | null
          signup_source_beat_id: string | null
          store_artwork_url: string | null
          store_bio: string | null
          store_buy_url: string | null
          store_donate_url: string | null
          store_name: string | null
          store_tracks: NonNullable<Json>
          store_username: string | null
          stripe_customer_id: string | null
          subscription_status: string | null
          subscription_tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          created_at?: string
          credits_balance?: number
          current_period_end?: string | null
          display_name?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          music_link?: string | null
          signup_source_beat_id?: string | null
          store_artwork_url?: string | null
          store_bio?: string | null
          store_buy_url?: string | null
          store_donate_url?: string | null
          store_name?: string | null
          store_tracks?: NonNullable<Json>
          store_username?: string | null
          stripe_customer_id?: string | null
          subscription_status?: string | null
          subscription_tier?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          created_at?: string
          credits_balance?: number
          current_period_end?: string | null
          display_name?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          music_link?: string | null
          signup_source_beat_id?: string | null
          store_artwork_url?: string | null
          store_bio?: string | null
          store_buy_url?: string | null
          store_donate_url?: string | null
          store_name?: string | null
          store_tracks?: NonNullable<Json>
          store_username?: string | null
          stripe_customer_id?: string | null
          subscription_status?: string | null
          subscription_tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_signup_source_beat_id_fkey"
            columns: ["signup_source_beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_funnel_events: {
        Row: {
          amount_cents: number | null
          beat_id: string | null
          created_at: string
          event_type: string
          id: string
          license_tier: string | null
          payment_environment: string | null
          session_key: string | null
          stripe_session_id: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          beat_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          license_tier?: string | null
          payment_environment?: string | null
          session_key?: string | null
          stripe_session_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          amount_cents?: number | null
          beat_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          license_tier?: string | null
          payment_environment?: string | null
          session_key?: string | null
          stripe_session_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_funnel_events_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_licenses: {
        Row: {
          agreement_code: string
          amount_cents: number
          beat_id: string | null
          beat_title: string
          buyer_name: string | null
          created_at: string
          credit_snapshot: Json | null
          download_token: string
          email: string
          id: string
          license_label: string
          license_tier: string
          payment_environment: string
          rights_text: string
          short_code: string
          stripe_session_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          agreement_code: string
          amount_cents?: number
          beat_id?: string | null
          beat_title: string
          buyer_name?: string | null
          created_at?: string
          credit_snapshot?: Json | null
          download_token?: string
          email: string
          id?: string
          license_label: string
          license_tier: string
          payment_environment?: string
          rights_text: string
          short_code?: string
          stripe_session_id: string
          user_id?: string | null
        }
        Update: {
          agreement_code?: string
          amount_cents?: number
          beat_id?: string | null
          beat_title?: string
          buyer_name?: string | null
          created_at?: string
          credit_snapshot?: Json | null
          download_token?: string
          email?: string
          id?: string
          license_label?: string
          license_tier?: string
          payment_environment?: string
          rights_text?: string
          short_code?: string
          stripe_session_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_licenses_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_pages: {
        Row: {
          created_at: string
          featured: boolean
          h1: string
          id: string
          intro: string
          is_published: boolean
          meta_description: string
          related_page_slugs: string[]
          sections: NonNullable<Json>
          seo_title: string
          slug: string
          sort_order: number
          tag_slugs: string[]
          target_keyword: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          featured?: boolean
          h1: string
          id?: string
          intro: string
          is_published?: boolean
          meta_description: string
          related_page_slugs?: string[]
          sections?: NonNullable<Json>
          seo_title: string
          slug: string
          sort_order?: number
          tag_slugs?: string[]
          target_keyword: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          featured?: boolean
          h1?: string
          id?: string
          intro?: string
          is_published?: boolean
          meta_description?: string
          related_page_slugs?: string[]
          sections?: NonNullable<Json>
          seo_title?: string
          slug?: string
          sort_order?: number
          tag_slugs?: string[]
          target_keyword?: string
          updated_at?: string
        }
        Relationships: []
      }
      ses_send_log: {
        Row: {
          attachments: NonNullable<Json>
          basis: string | null
          body: string
          created_at: string
          error: string | null
          from_email: string | null
          id: string
          purpose: string
          sent_by: string | null
          ses_message_id: string | null
          status: string
          subject: string
          to_email: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          basis?: string | null
          body: string
          created_at?: string
          error?: string | null
          from_email?: string | null
          id?: string
          purpose: string
          sent_by?: string | null
          ses_message_id?: string | null
          status?: string
          subject: string
          to_email: string
          updated_at?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          basis?: string | null
          body?: string
          created_at?: string
          error?: string | null
          from_email?: string | null
          id?: string
          purpose?: string
          sent_by?: string | null
          ses_message_id?: string | null
          status?: string
          subject?: string
          to_email?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          beat_id: string | null
          created_at: string
          credits_amount: number
          description: string | null
          id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          beat_id?: string | null
          created_at?: string
          credits_amount?: number
          description?: string | null
          id?: string
          type: string
          user_id: string
        }
        Update: {
          beat_id?: string | null
          created_at?: string
          credits_amount?: number
          description?: string | null
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_beat_id_fkey"
            columns: ["beat_id"]
            isOneToOne: false
            referencedRelation: "beats"
            referencedColumns: ["id"]
          },
        ]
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
      whitelist_submissions: {
        Row: {
          admin_notes: string | null
          artist_name: string
          beat_id: string | null
          created_at: string
          id: string
          notes: string | null
          release_date: string | null
          status: string
          streaming_url: string
          track_title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          artist_name: string
          beat_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          release_date?: string | null
          status?: string
          streaming_url: string
          track_title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          artist_name?: string
          beat_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          release_date?: string | null
          status?: string
          streaming_url?: string
          track_title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      global_video_public: {
        Row: {
          contact_email: string | null
          contact_instagram: string | null
          id: number | null
          updated_at: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_instagram?: string | null
          id?: number | null
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          contact_email?: string | null
          contact_instagram?: string | null
          id?: number | null
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _credit_pct: {
        Args: { _field: string; _idx: number; _v: Json }
        Returns: number
      }
      _pct_txt: { Args: { n: number }; Returns: string }
      admin_broadcast_chat_message: {
        Args: {
          _audio_duration_seconds?: number
          _audio_mime?: string
          _audio_url?: string
          _body?: string
          _user_id?: string
        }
        Returns: number
      }
      admin_bulk_update_beats: {
        Args: {
          _bpm?: number
          _genre?: string
          _ids: string[]
          _is_member_only?: boolean
          _mood?: string
          _music_key?: string
        }
        Returns: number
      }
      admin_create_notification: {
        Args: {
          _body?: string
          _target_url?: string
          _title: string
          _type?: string
          _user_id?: string
        }
        Returns: number
      }
      admin_delete_beat_claim: { Args: { _id: string }; Returns: undefined }
      admin_delete_beat_request: { Args: { _id: string }; Returns: undefined }
      admin_gift_credits: {
        Args: { _amount: number; _note?: string; _user_id: string }
        Returns: Json
      }
      admin_import_beat: {
        Args: {
          _audio_url: string
          _bpm: number
          _cover_url: string
          _duration_seconds: number
          _genre: string
          _mood: string
          _music_key: string
          _producer_name: string
          _title: string
        }
        Returns: string
      }
      admin_manage_records: {
        Args: {
          p_action: string
          p_ids?: string[]
          p_page?: number
          p_search?: string
          p_table: string
        }
        Returns: Json
      }
      admin_preview_beat_credit_terms: {
        Args: { _contributors: Json; _production_credit: string }
        Returns: string
      }
      admin_save_beat_credits: {
        Args: {
          _admin_notes: string
          _beat_id: string
          _contributors: Json
          _expected_updated_at: string
          _production_credit: string
        }
        Returns: string
      }
      admin_set_all_access_enabled: {
        Args: { p_enabled: boolean }
        Returns: boolean
      }
      all_access_is_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      beat_audio_access_level: {
        Args: { _object_name: string }
        Returns: string
      }
      beat_credit_snapshot: { Args: { _beat_id: string }; Returns: Json }
      beat_promo_redemption_count: {
        Args: {
          p_environment: string
          p_legacy_count?: number
          p_promo_id: string
        }
        Returns: number
      }
      capture_funnel_lead: {
        Args: { _email: string; _ip?: string; _slug: string; _ua?: string }
        Returns: Json
      }
      claim_all_access_beat: { Args: { p_beat_id: string }; Returns: Json }
      claim_all_access_pending: {
        Args: { p_token: string; p_user_id: string }
        Returns: Json
      }
      claim_beat:
        | {
            Args: { _beat_id: string; _email: string; _source?: string }
            Returns: {
              beat_id: string
              expires_at: string
              reused: boolean
              token: string
            }[]
          }
        | {
            Args: {
              _beat_id: string
              _device_fingerprint?: string
              _email: string
              _ip_address?: string
              _source?: string
              _user_agent?: string
            }
            Returns: {
              beat_id: string
              expires_at: string
              reused: boolean
              token: string
            }[]
          }
      claim_beat_checkout: {
        Args: { p_environment: string; p_session_id: string; p_token: string }
        Returns: string
      }
      claim_invite: {
        Args: { _token: string; _user_id: string }
        Returns: Json
      }
      ensure_chat_thread: { Args: Record<PropertyKey, never>; Returns: string }
      format_beat_credit_terms: {
        Args: { _contributors: Json; _production_credit: string }
        Returns: string
      }
      fulfill_all_access_one_time: {
        Args: {
          p_amount_cents: number
          p_customer_id: string
          p_environment: string
          p_paid_at: string
          p_period_end: string
          p_session_id: string
          p_user_id: string
        }
        Returns: boolean
      }
      get_all_access_poll_results: {
        Args: { p_period: string }
        Returns: {
          style: string
          votes: number
        }[]
      }
      get_beat_credit_terms: { Args: { _beat_id: string }; Returns: string }
      get_beat_offer: {
        Args: { _token: string }
        Returns: {
          audio_url: string
          audio_url_tagged: string
          beat_id: string
          bpm: number
          claim_id: string
          cover_url: string
          created_at: string
          duration_seconds: number
          email: string
          expires_at: string
          genre: string
          mood: string
          music_key: string
          producer_name: string
          purchased_at: string
          title: string
          token: string
        }[]
      }
      get_invite_by_token: {
        Args: { _token: string }
        Returns: {
          id: string
          used_at: string
        }[]
      }
      get_storefront_profile: {
        Args: { _username: string }
        Returns: {
          avatar_url: string
          display_name: string
          store_artwork_url: string
          store_bio: string
          store_buy_url: string
          store_donate_url: string
          store_name: string
          store_tracks: Json
          store_username: string
        }[]
      }
      has_all_access_benefits: { Args: { p_user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_beats_by_tags: {
        Args: { _slugs: string[] }
        Returns: {
          audio_url: string
          audio_url_tagged: string
          bpm: number
          cover_url: string
          created_at: string
          duration_seconds: number
          genre: string
          id: string
          is_featured: boolean
          mood: string
          music_key: string
          producer_name: string
          tag_slugs: string[]
          title: string
        }[]
      }
      list_claimable_beats: {
        Args: Record<PropertyKey, never>
        Returns: {
          audio_url: string
          audio_url_tagged: string
          bpm: number
          cover_url: string
          created_at: string
          duration_seconds: number
          genre: string
          id: string
          mood: string
          music_key: string
          producer_name: string
          title: string
        }[]
      }
      list_my_exclusive_opportunities: {
        Args: Record<PropertyKey, never>
        Returns: {
          beat_id: string
          beat_title: string
          bid_deadline: string
          bidder_count: number
          bpm: number
          cover_url: string
          current_high_bid: number
          genre: string
          minimum_bid: number
          my_bid: number
          request_id: string
          requested_amount: number
        }[]
      }
      make_beat_claim_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      mark_funnel_lead_forwarded: {
        Args: { _error?: string; _lead_id: string }
        Returns: undefined
      }
      mark_thread_read: {
        Args: { _as_admin?: boolean; _thread_id: string }
        Returns: undefined
      }
      place_exclusive_bid: {
        Args: { _amount: number; _note?: string; _request_id: string }
        Returns: Json
      }
      process_beat_download: {
        Args: { _beat_id: string; _file_type?: string }
        Returns: Json
      }
      record_ad_event: {
        Args: { _ad_id: string; _event: string }
        Returns: undefined
      }
      record_all_access_invoice: {
        Args: {
          p_amount_paid_cents: number
          p_environment: string
          p_invoice_id: string
          p_paid_at: string
          p_subscription_id: string
          p_user_id: string
        }
        Returns: boolean
      }
      record_beat_checkout_item: {
        Args: { p_funnel: Json; p_license: Json }
        Returns: Json
      }
      record_beat_play: {
        Args: { _beat_id: string; _session_key?: string }
        Returns: undefined
      }
      record_beat_promo_redemption: {
        Args: {
          p_environment: string
          p_legacy_count?: number
          p_promo_id: string
          p_session_id: string
        }
        Returns: number
      }
      reserve_beat_free_claim: {
        Args: {
          p_email: string
          p_environment: string
          p_first_time: boolean
          p_legacy: number
          p_max: number
          p_promo_id: string
          p_request: Json
          p_request_id: string
          p_session: Json
          p_stripe_used: number
        }
        Returns: Json
      }
      submit_all_access_ballot: {
        Args: { p_styles: string[]; p_suggestion?: string }
        Returns: {
          created_at: string
          id: string
          period_key: string
          styles: string[]
          suggestion: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "all_access_ballots"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      validate_beat_credit_contributors: {
        Args: { _c: Json }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
    },
  },
} as const
