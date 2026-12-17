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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admin_calendar_tasks: {
        Row: {
          all_day: boolean
          assigned_to: string | null
          category: string
          color: string | null
          created_at: string
          created_by: string | null
          created_by_name: string | null
          date: string
          description: string | null
          end_time: string | null
          id: string
          priority: string
          reservation_id: string | null
          start_time: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          assigned_to?: string | null
          category?: string
          color?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          date: string
          description?: string | null
          end_time?: string | null
          id?: string
          priority?: string
          reservation_id?: string | null
          start_time?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          all_day?: boolean
          assigned_to?: string | null
          category?: string
          color?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          date?: string
          description?: string | null
          end_time?: string | null
          id?: string
          priority?: string
          reservation_id?: string | null
          start_time?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_calendar_tasks_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_history: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          description_en: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          description_en?: string | null
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          description_en?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_ai_secrets: {
        Row: {
          created_at: string
          encrypted_openai_key: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          encrypted_openai_key: string
          id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          encrypted_openai_key?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_ai_settings: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          last_error: string | null
          last_success_at: string | null
          model: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          last_error?: string | null
          last_success_at?: string | null
          model?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          last_error?: string | null
          last_success_at?: string | null
          model?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_automation_jobs: {
        Row: {
          claim_token: string | null
          created_at: string
          customer_id: string
          due_at: string
          event_key: string
          expected_message_id: string | null
          flow_id: string
          flow_snapshot: NonNullable<Json>
          id: string
          last_error: string | null
          lease_until: string | null
          provider_message_id: string | null
          status: string
          step_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          claim_token?: string | null
          created_at?: string
          customer_id: string
          due_at?: string
          event_key: string
          expected_message_id?: string | null
          flow_id: string
          flow_snapshot: NonNullable<Json>
          id?: string
          last_error?: string | null
          lease_until?: string | null
          provider_message_id?: string | null
          status?: string
          step_id?: string | null
          updated_at?: string
        }
        Update: {
          claim_token?: string | null
          created_at?: string
          customer_id?: string
          due_at?: string
          event_key?: string
          expected_message_id?: string | null
          flow_id?: string
          flow_snapshot?: NonNullable<Json>
          id?: string
          last_error?: string | null
          lease_until?: string | null
          provider_message_id?: string | null
          status?: string
          step_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_automation_jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "crm_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_automation_jobs_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "crm_flows"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_customers: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          phone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_dispatch_logs: {
        Row: {
          created_at: string
          customer_id: string
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_dispatch_logs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "crm_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_evolution_secrets: {
        Row: {
          created_at: string
          encrypted_key: string
          encrypted_webhook_token: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          encrypted_key: string
          encrypted_webhook_token: string
          id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          encrypted_key?: string
          encrypted_webhook_token?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_evolution_settings: {
        Row: {
          created_at: string
          id: string
          instance: string
          server_url: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          instance: string
          server_url: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          instance?: string
          server_url?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_flows: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_team_invitations: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_by: string
          role: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_by: string
          role: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_by?: string
          role?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_team_members: {
        Row: {
          created_at: string
          email: string
          id: string
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          role?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      crm_tours: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_webhook_receipts: {
        Row: {
          created_at: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      lodgings: {
        Row: {
          active: boolean | null
          amenities: string[] | null
          available_in: string | null
          banner_image: string | null
          bed_types: string[] | null
          boarding_location: string | null
          category: string
          checkin: string | null
          checkout: string | null
          color: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          extras: Json | null
          full_description: string | null
          id: string
          is_top: boolean
          itinerary: string | null
          itinerary_intro: string | null
          itinerary_tabs: Json | null
          language: string | null
          location: string | null
          max_guests: number | null
          name: string
          photos: string[] | null
          price_per_night: number | null
          rating: number | null
          room_type: string | null
          updated_at: string | null
          videos: string[] | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          amenities?: string[] | null
          available_in?: string | null
          banner_image?: string | null
          bed_types?: string[] | null
          boarding_location?: string | null
          category?: string
          checkin?: string | null
          checkout?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          extras?: Json | null
          full_description?: string | null
          id?: string
          is_top?: boolean
          itinerary?: string | null
          itinerary_intro?: string | null
          itinerary_tabs?: Json | null
          language?: string | null
          location?: string | null
          max_guests?: number | null
          name: string
          photos?: string[] | null
          price_per_night?: number | null
          rating?: number | null
          room_type?: string | null
          updated_at?: string | null
          videos?: string[] | null
        }
        Update: {
          active?: boolean | null
          amenities?: string[] | null
          available_in?: string | null
          banner_image?: string | null
          bed_types?: string[] | null
          boarding_location?: string | null
          category?: string
          checkin?: string | null
          checkout?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          extras?: Json | null
          full_description?: string | null
          id?: string
          is_top?: boolean
          itinerary?: string | null
          itinerary_intro?: string | null
          itinerary_tabs?: Json | null
          language?: string | null
          location?: string | null
          max_guests?: number | null
          name?: string
          photos?: string[] | null
          price_per_night?: number | null
          rating?: number | null
          room_type?: string | null
          updated_at?: string | null
          videos?: string[] | null
        }
        Relationships: []
      }
      pages: {
        Row: {
          active: boolean
          blocks: NonNullable<Json>
          created_at: string
          display_order: number
          id: string
          slug: string
          title: string
          title_en: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          blocks?: NonNullable<Json>
          created_at?: string
          display_order?: number
          id?: string
          slug: string
          title: string
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          blocks?: NonNullable<Json>
          created_at?: string
          display_order?: number
          id?: string
          slug?: string
          title?: string
          title_en?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      partner_categories: {
        Row: {
          created_at: string
          display_order: number
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_commissions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          description: string
          entry_date: string
          entry_type: string
          id: string
          partner_id: string
          reservation_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string
          entry_date?: string
          entry_type?: string
          id?: string
          partner_id: string
          reservation_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string
          entry_date?: string
          entry_type?: string
          id?: string
          partner_id?: string
          reservation_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_commissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_commissions_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_withdrawals: {
        Row: {
          admin_notes: string | null
          amount: number
          created_at: string
          id: string
          method: string
          notes: string | null
          partner_id: string
          requested_by: string | null
          resolved_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          notes?: string | null
          partner_id: string
          requested_by?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          notes?: string | null
          partner_id?: string
          requested_by?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_withdrawals_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          address: string | null
          category: string | null
          commission: number | null
          contact: string | null
          created_at: string | null
          description: string | null
          display_order: number
          email: string | null
          id: string
          logo_url: string | null
          name: string
          notes: string | null
          opening_hours: string | null
          phone: string | null
          photos: string[] | null
          since: string | null
          status: string | null
          type: string | null
          updated_at: string | null
          user_id: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          commission?: number | null
          contact?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number
          email?: string | null
          id?: string
          logo_url?: string | null
          name: string
          notes?: string | null
          opening_hours?: string | null
          phone?: string | null
          photos?: string[] | null
          since?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          category?: string | null
          commission?: number | null
          contact?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number
          email?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          notes?: string | null
          opening_hours?: string | null
          phone?: string | null
          photos?: string[] | null
          since?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          cpf: string | null
          created_at: string | null
          credits: number | null
          email: string | null
          full_name: string | null
          id: string
          last_trip: string | null
          notes: string | null
          phone: string | null
          preferences: string[] | null
          status: string | null
          total_spent: number | null
          total_trips: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avatar_url?: string | null
          cpf?: string | null
          created_at?: string | null
          credits?: number | null
          email?: string | null
          full_name?: string | null
          id: string
          last_trip?: string | null
          notes?: string | null
          phone?: string | null
          preferences?: string[] | null
          status?: string | null
          total_spent?: number | null
          total_trips?: number | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          cpf?: string | null
          created_at?: string | null
          credits?: number | null
          email?: string | null
          full_name?: string | null
          id?: string
          last_trip?: string | null
          notes?: string | null
          phone?: string | null
          preferences?: string[] | null
          status?: string | null
          total_spent?: number | null
          total_trips?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      reservation_history: {
        Row: {
          action: string
          changed_at: string
          changed_by_name: string | null
          changed_by_type: string
          changed_by_user_id: string | null
          changes: NonNullable<Json>
          id: string
          note: string | null
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by_name?: string | null
          changed_by_type?: string
          changed_by_user_id?: string | null
          changes?: NonNullable<Json>
          id?: string
          note?: string | null
          reservation_id: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by_name?: string | null
          changed_by_type?: string
          changed_by_user_id?: string | null
          changes?: NonNullable<Json>
          id?: string
          note?: string | null
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservation_history_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      reservation_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          notes: string | null
          paid_at: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          notes?: string | null
          paid_at?: string
          reservation_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          notes?: string | null
          paid_at?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservation_payments_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          adults: number | null
          agency_name: string | null
          amount: number | null
          amount_paid: number | null
          check_out: string | null
          children: number | null
          children_free: number | null
          color: string | null
          created_at: string | null
          created_by_name: string | null
          created_by_type: string | null
          created_by_user_id: string | null
          customer_id: string | null
          date: string
          days_chosen: number | null
          discount: number | null
          extras: Json | null
          google_event_id: string | null
          guests: number | null
          hide_from_search: boolean
          id: string
          installments: number | null
          is_private: boolean
          lodging_id: string | null
          notes: string | null
          payment_method: string | null
          reservation_type: string | null
          service_name: string | null
          service_type: string | null
          source: string | null
          status: string | null
          time: string | null
          tour_id: string | null
          transfer_info: Json | null
          unit_price: number | null
          updated_at: string | null
          vessel_chosen: string | null
        }
        ComputedFields: never
        Insert: {
          adults?: number | null
          agency_name?: string | null
          amount?: number | null
          amount_paid?: number | null
          check_out?: string | null
          children?: number | null
          children_free?: number | null
          color?: string | null
          created_at?: string | null
          created_by_name?: string | null
          created_by_type?: string | null
          created_by_user_id?: string | null
          customer_id?: string | null
          date: string
          days_chosen?: number | null
          discount?: number | null
          extras?: Json | null
          google_event_id?: string | null
          guests?: number | null
          hide_from_search?: boolean
          id?: string
          installments?: number | null
          is_private?: boolean
          lodging_id?: string | null
          notes?: string | null
          payment_method?: string | null
          reservation_type?: string | null
          service_name?: string | null
          service_type?: string | null
          source?: string | null
          status?: string | null
          time?: string | null
          tour_id?: string | null
          transfer_info?: Json | null
          unit_price?: number | null
          updated_at?: string | null
          vessel_chosen?: string | null
        }
        Update: {
          adults?: number | null
          agency_name?: string | null
          amount?: number | null
          amount_paid?: number | null
          check_out?: string | null
          children?: number | null
          children_free?: number | null
          color?: string | null
          created_at?: string | null
          created_by_name?: string | null
          created_by_type?: string | null
          created_by_user_id?: string | null
          customer_id?: string | null
          date?: string
          days_chosen?: number | null
          discount?: number | null
          extras?: Json | null
          google_event_id?: string | null
          guests?: number | null
          hide_from_search?: boolean
          id?: string
          installments?: number | null
          is_private?: boolean
          lodging_id?: string | null
          notes?: string | null
          payment_method?: string | null
          reservation_type?: string | null
          service_name?: string | null
          service_type?: string | null
          source?: string | null
          status?: string | null
          time?: string | null
          tour_id?: string | null
          transfer_info?: Json | null
          unit_price?: number | null
          updated_at?: string | null
          vessel_chosen?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_lodging_id_fkey"
            columns: ["lodging_id"]
            isOneToOne: false
            referencedRelation: "lodgings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          created_at: string | null
          id: string
          key: string
          updated_at: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value?: string
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: []
      }
      team_invites: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_by: string | null
          name: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          name: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          name?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      tours: {
        Row: {
          active: boolean | null
          attractions: string[]
          available_in: string | null
          boarding_location: string | null
          category: string | null
          checkin: string | null
          checkout: string | null
          color: string | null
          created_at: string | null
          description: string | null
          description_en: string | null
          display_order: number | null
          duration: string | null
          extras: Json | null
          full_description: string | null
          full_description_en: string | null
          id: string
          image_url: string | null
          is_top: boolean
          itinerary: string | null
          language: string | null
          location: string | null
          mode: string | null
          name: string
          name_en: string | null
          photos: string[] | null
          price: number | null
          rating: number | null
          section_order: Json | null
          slug: string | null
          updated_at: string | null
          vessels: Json | null
          videos: string[] | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          attractions?: string[]
          available_in?: string | null
          boarding_location?: string | null
          category?: string | null
          checkin?: string | null
          checkout?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          description_en?: string | null
          display_order?: number | null
          duration?: string | null
          extras?: Json | null
          full_description?: string | null
          full_description_en?: string | null
          id?: string
          image_url?: string | null
          is_top?: boolean
          itinerary?: string | null
          language?: string | null
          location?: string | null
          mode?: string | null
          name: string
          name_en?: string | null
          photos?: string[] | null
          price?: number | null
          rating?: number | null
          section_order?: Json | null
          slug?: string | null
          updated_at?: string | null
          vessels?: Json | null
          videos?: string[] | null
        }
        Update: {
          active?: boolean | null
          attractions?: string[]
          available_in?: string | null
          boarding_location?: string | null
          category?: string | null
          checkin?: string | null
          checkout?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          description_en?: string | null
          display_order?: number | null
          duration?: string | null
          extras?: Json | null
          full_description?: string | null
          full_description_en?: string | null
          id?: string
          image_url?: string | null
          is_top?: boolean
          itinerary?: string | null
          language?: string | null
          location?: string | null
          mode?: string | null
          name?: string
          name_en?: string | null
          photos?: string[] | null
          price?: number | null
          rating?: number | null
          section_order?: Json | null
          slug?: string | null
          updated_at?: string | null
          vessels?: Json | null
          videos?: string[] | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          category: string | null
          created_at: string | null
          date: string
          description: string
          id: string
          reservation_id: string | null
          status: string | null
          tour_name: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string | null
          date: string
          description: string
          id?: string
          reservation_id?: string | null
          status?: string | null
          tour_name?: string | null
          type: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string | null
          date?: string
          description?: string
          id?: string
          reservation_id?: string | null
          status?: string | null
          tour_name?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_payment_methods: {
        Row: {
          created_at: string | null
          id: string
          is_default: boolean | null
          label: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          label: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          label?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_payment_methods_user_id_fkey"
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
      admin_update_partner: {
        Args: { p_changes: Json; p_partner_id: string }
        Returns: Json
      }
      crm_ai_configured: { Args: Record<PropertyKey, never>; Returns: boolean }
      crm_append_message: {
        Args: {
          _message: Json
          _name: string
          _phone: string
          _receipt_id?: string
        }
        Returns: Json
      }
      crm_apply_ai_result: {
        Args: { _expected_message_id: string; _id: string; _patch: Json }
        Returns: boolean
      }
      crm_begin_automation_send: {
        Args: { _id: string; _token: string }
        Returns: boolean
      }
      crm_claim_automation: {
        Args: Record<PropertyKey, never>
        Returns: {
          claim_token: string | null
          created_at: string
          customer_id: string
          due_at: string
          event_key: string
          expected_message_id: string | null
          flow_id: string
          flow_snapshot: NonNullable<Json>
          id: string
          last_error: string | null
          lease_until: string | null
          provider_message_id: string | null
          status: string
          step_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "crm_automation_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      crm_delete_all_customers: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      crm_delete_customer: {
        Args: { _id: string; _mode: string }
        Returns: boolean
      }
      crm_finish_automation: {
        Args: {
          _due_at: string
          _error?: string
          _id: string
          _log?: Json
          _message?: Json
          _next_step: string
          _provider_id?: string
          _status: string
          _tags?: Json
          _token: string
        }
        Returns: boolean
      }
      crm_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      crm_is_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      crm_patch_customer: { Args: { _id: string; _patch: Json }; Returns: Json }
      crm_phone_key: { Args: { _phone: string }; Returns: string }
      crm_reservation_sales: {
        Args: { _customer_ids: string[] }
        Returns: {
          customer_id: string
          purchases: Json
          reservation_count: number
          total_sales: number
        }[]
      }
      find_email_by_phone: { Args: { _digits: string }; Returns: string }
      generate_unique_tour_slug: {
        Args: { _base: string; _id: string }
        Returns: string
      }
      get_reservation_payment_view: {
        Args: { p_id: string }
        Returns: {
          amount: number
          amount_paid: number
          client_email: string
          client_name: string
          customer_id: string
          date: string
          extras: Json
          guests: number
          id: string
          paid_sum: number
          service_name: string
          status: string
          time: string
          tour_id: string
          tour_image: string
        }[]
      }
      get_tour_availability: {
        Args: { _from: string; _to: string }
        Returns: {
          date: string
          is_private: boolean
          time: string
          total_guests: number
          tour_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      phone_exists: { Args: { _digits: string }; Returns: boolean }
      slugify: { Args: { _txt: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user" | "partner" | "comercial"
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
      app_role: ["admin", "user", "partner", "comercial"],
    },
  },
} as const
