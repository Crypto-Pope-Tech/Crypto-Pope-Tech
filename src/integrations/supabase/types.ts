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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          starts_at: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          starts_at?: string
          title: string
          type?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          starts_at?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      balances: {
        Row: {
          amount: number | null
          id: string
          last_updated: string
          token: string
          usd_value: number | null
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          id?: string
          last_updated?: string
          token: string
          usd_value?: number | null
          wallet_id: string
        }
        Update: {
          amount?: number | null
          id?: string
          last_updated?: string
          token?: string
          usd_value?: number | null
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "balances_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "portfolio_summary"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "balances_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      biometric_credentials: {
        Row: {
          counter: number
          created_at: string
          credential_id: string
          device_name: string | null
          id: string
          last_used_at: string | null
          public_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          counter?: number
          created_at?: string
          credential_id: string
          device_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key: string
          user_id: string
        }
        Update: {
          counter?: number
          created_at?: string
          credential_id?: string
          device_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key?: string
          user_id?: string
        }
        Relationships: []
      }
      bug_reports: {
        Row: {
          browser_info: Json | null
          created_at: string
          description: string
          id: string
          severity: Database["public"]["Enums"]["bug_severity"]
          status: Database["public"]["Enums"]["bug_status"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          browser_info?: Json | null
          created_at?: string
          description: string
          id?: string
          severity?: Database["public"]["Enums"]["bug_severity"]
          status?: Database["public"]["Enums"]["bug_status"]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          browser_info?: Json | null
          created_at?: string
          description?: string
          id?: string
          severity?: Database["public"]["Enums"]["bug_severity"]
          status?: Database["public"]["Enums"]["bug_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      copy_subscriptions: {
        Row: {
          copy_amount: number
          copy_ratio: number
          created_at: string
          follower_wallet_id: string
          id: string
          is_active: boolean | null
          total_copied_profit: number | null
          trader_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          copy_amount?: number
          copy_ratio?: number
          created_at?: string
          follower_wallet_id: string
          id?: string
          is_active?: boolean | null
          total_copied_profit?: number | null
          trader_id: string
          updated_at?: string
        }
        Update: {
          copy_amount?: number
          copy_ratio?: number
          created_at?: string
          follower_wallet_id?: string
          id?: string
          is_active?: boolean | null
          total_copied_profit?: number | null
          trader_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "copy_subscriptions_trader_id_fkey"
            columns: ["trader_id"]
            isOneToOne: false
            referencedRelation: "copy_traders"
            referencedColumns: ["id"]
          },
        ]
      }
      copy_traders: {
        Row: {
          created_at: string
          display_name: string | null
          followers_count: number | null
          id: string
          is_active: boolean | null
          total_profit: number | null
          total_trades: number | null
          updated_at: string
          user_id: string
          win_rate: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          followers_count?: number | null
          id?: string
          is_active?: boolean | null
          total_profit?: number | null
          total_trades?: number | null
          updated_at?: string
          user_id: string
          win_rate?: number | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          followers_count?: number | null
          id?: string
          is_active?: boolean | null
          total_profit?: number | null
          total_trades?: number | null
          updated_at?: string
          user_id?: string
          win_rate?: number | null
        }
        Relationships: []
      }
      earn_subscriptions: {
        Row: {
          created_at: string
          id: string
          last_yield_at: string | null
          platform_yield_rate: number
          principal_qty: number
          status: string
          token: string
          total_platform_earned: number
          total_user_earned: number
          updated_at: string
          user_yield_rate: number
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_yield_at?: string | null
          platform_yield_rate?: number
          principal_qty?: number
          status?: string
          token: string
          total_platform_earned?: number
          total_user_earned?: number
          updated_at?: string
          user_yield_rate?: number
          wallet_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_yield_at?: string | null
          platform_yield_rate?: number
          principal_qty?: number
          status?: string
          token?: string
          total_platform_earned?: number
          total_user_earned?: number
          updated_at?: string
          user_yield_rate?: number
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "earn_subscriptions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "portfolio_summary"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "earn_subscriptions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      earn_yields: {
        Row: {
          created_at: string
          id: string
          platform_yield_amount: number
          principal_at_time: number
          subscription_id: string
          token: string
          user_yield_amount: number
          wallet_id: string
          yield_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform_yield_amount: number
          principal_at_time: number
          subscription_id: string
          token: string
          user_yield_amount: number
          wallet_id: string
          yield_date?: string
        }
        Update: {
          created_at?: string
          id?: string
          platform_yield_amount?: number
          principal_at_time?: number
          subscription_id?: string
          token?: string
          user_yield_amount?: number
          wallet_id?: string
          yield_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "earn_yields_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "earn_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      followers: {
        Row: {
          created_at: string
          follower_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_history: {
        Row: {
          body: string
          created_at: string | null
          data: Json | null
          id: string
          read: boolean | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string | null
          data?: Json | null
          id?: string
          read?: boolean | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string | null
          data?: Json | null
          id?: string
          read?: boolean | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_webhooks: {
        Row: {
          actually_paid: number | null
          created_at: string
          id: string
          order_id: string | null
          outcome_amount: number | null
          outcome_currency: string | null
          pay_address: string | null
          pay_amount: number | null
          pay_currency: string | null
          payment_id: string
          payment_status: string
          processed_at: string | null
          raw_payload: Json | null
          signature_valid: boolean | null
        }
        ComputedFields: never
        Insert: {
          actually_paid?: number | null
          created_at?: string
          id?: string
          order_id?: string | null
          outcome_amount?: number | null
          outcome_currency?: string | null
          pay_address?: string | null
          pay_amount?: number | null
          pay_currency?: string | null
          payment_id: string
          payment_status: string
          processed_at?: string | null
          raw_payload?: Json | null
          signature_valid?: boolean | null
        }
        Update: {
          actually_paid?: number | null
          created_at?: string
          id?: string
          order_id?: string | null
          outcome_amount?: number | null
          outcome_currency?: string | null
          pay_address?: string | null
          pay_amount?: number | null
          pay_currency?: string | null
          payment_id?: string
          payment_status?: string
          processed_at?: string | null
          raw_payload?: Json | null
          signature_valid?: boolean | null
        }
        Relationships: []
      }
      positions: {
        Row: {
          acquired_at: string
          created_at: string
          fiat_value_at_purchase: number | null
          id: string
          lot_reference: string | null
          qty: number
          token: string
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          created_at?: string
          fiat_value_at_purchase?: number | null
          id?: string
          lot_reference?: string | null
          qty?: number
          token: string
          wallet_id: string
        }
        Update: {
          acquired_at?: string
          created_at?: string
          fiat_value_at_purchase?: number | null
          id?: string
          lot_reference?: string | null
          qty?: number
          token?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "positions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "portfolio_summary"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "positions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          attachments: Json | null
          comments_count: number | null
          content: string
          created_at: string
          id: string
          image_url: string | null
          likes_count: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          comments_count?: number | null
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attachments?: Json | null
          comments_count?: number | null
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      price_alerts: {
        Row: {
          condition: string
          created_at: string | null
          id: string
          is_active: boolean | null
          target_price: number
          token: string
          triggered_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          condition: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          target_price: number
          token: string
          triggered_at?: string | null
          user_id: string
        }
        Update: {
          condition?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          target_price?: number
          token?: string
          triggered_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      price_cache: {
        Row: {
          change_24h: number | null
          id: string
          price_ts: string
          price_usd: number
          token: string
        }
        ComputedFields: never
        Insert: {
          change_24h?: number | null
          id?: string
          price_ts?: string
          price_usd: number
          token: string
        }
        Update: {
          change_24h?: number | null
          id?: string
          price_ts?: string
          price_usd?: number
          token?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          kyc_status: Database["public"]["Enums"]["kyc_status"] | null
          last_seen: string | null
          pin_attempts: number | null
          pin_locked_until: string | null
          referral_code: string | null
          transaction_pin_hash: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          last_seen?: string | null
          pin_attempts?: number | null
          pin_locked_until?: string | null
          referral_code?: string | null
          transaction_pin_hash?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          last_seen?: string | null
          pin_attempts?: number | null
          pin_locked_until?: string | null
          referral_code?: string | null
          transaction_pin_hash?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string | null
          endpoint: string
          id: string
          p256dh_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth_key: string
          created_at?: string | null
          endpoint: string
          id?: string
          p256dh_key: string
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          p256dh_key?: string
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          endpoint: string
          id: string
          request_count: number | null
          user_id: string
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          endpoint: string
          id?: string
          request_count?: number | null
          user_id: string
          window_start?: string | null
        }
        Update: {
          endpoint?: string
          id?: string
          request_count?: number | null
          user_id?: string
          window_start?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          bonus_earned: number
          completed_at: string | null
          created_at: string
          id: string
          referral_code: string
          referred_id: string | null
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          bonus_earned?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          referral_code: string
          referred_id?: string | null
          referrer_id: string
          status?: string
        }
        Update: {
          bonus_earned?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          referral_code?: string
          referred_id?: string | null
          referrer_id?: string
          status?: string
        }
        Relationships: []
      }
      saved_addresses: {
        Row: {
          address: string
          created_at: string | null
          id: string
          label: string
          last_used: string | null
          network: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string | null
          id?: string
          label: string
          last_used?: string | null
          network?: string | null
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string | null
          id?: string
          label?: string
          last_used?: string | null
          network?: string | null
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          external_txid: string | null
          fee: number | null
          id: string
          metadata: Json | null
          nowpayments_id: string | null
          payment_address: string | null
          provider: string | null
          status: Database["public"]["Enums"]["transaction_status"] | null
          token: string
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          external_txid?: string | null
          fee?: number | null
          id?: string
          metadata?: Json | null
          nowpayments_id?: string | null
          payment_address?: string | null
          provider?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          token: string
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          external_txid?: string | null
          fee?: number | null
          id?: string
          metadata?: Json | null
          nowpayments_id?: string | null
          payment_address?: string | null
          provider?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          token?: string
          type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "portfolio_summary"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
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
          role?: Database["public"]["Enums"]["app_role"]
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
      user_themes: {
        Row: {
          created_at: string
          id: string
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_widget_layouts: {
        Row: {
          created_at: string | null
          enabled_widgets: string[] | null
          id: string
          layout: Json | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          enabled_widgets?: string[] | null
          id?: string
          layout?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          enabled_widgets?: string[] | null
          id?: string
          layout?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number | null
          created_at: string
          currency: string | null
          id: string
          type: Database["public"]["Enums"]["wallet_type"] | null
          updated_at: string
          user_id: string
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          created_at?: string
          currency?: string | null
          id?: string
          type?: Database["public"]["Enums"]["wallet_type"] | null
          updated_at?: string
          user_id: string
          wallet_address?: string | null
        }
        Update: {
          balance?: number | null
          created_at?: string
          currency?: string | null
          id?: string
          type?: Database["public"]["Enums"]["wallet_type"] | null
          updated_at?: string
          user_id?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      watchlists: {
        Row: {
          created_at: string
          id: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      withdrawal_approvals: {
        Row: {
          approved: boolean
          approver_id: string
          created_at: string
          id: string
          note: string | null
          withdrawal_id: string
        }
        ComputedFields: never
        Insert: {
          approved: boolean
          approver_id: string
          created_at?: string
          id?: string
          note?: string | null
          withdrawal_id: string
        }
        Update: {
          approved?: boolean
          approver_id?: string
          created_at?: string
          id?: string
          note?: string | null
          withdrawal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_approvals_withdrawal_id_fkey"
            columns: ["withdrawal_id"]
            isOneToOne: false
            referencedRelation: "pending_withdrawals_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "withdrawal_approvals_withdrawal_id_fkey"
            columns: ["withdrawal_id"]
            isOneToOne: false
            referencedRelation: "withdrawals"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawals: {
        Row: {
          admin_note: string | null
          amount: number
          approvals_received: number | null
          approvals_required: number | null
          created_at: string
          destination: string
          external_wallet: string | null
          id: string
          status: Database["public"]["Enums"]["transaction_status"] | null
          token: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          approvals_received?: number | null
          approvals_required?: number | null
          created_at?: string
          destination: string
          external_wallet?: string | null
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          token?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          approvals_received?: number | null
          approvals_required?: number | null
          created_at?: string
          destination?: string
          external_wallet?: string | null
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          token?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      earn_summary: {
        Row: {
          created_at: string | null
          current_price: number | null
          last_yield_at: string | null
          platform_yield_rate: number | null
          principal_qty: number | null
          principal_value_usd: number | null
          status: string | null
          token: string | null
          total_earned_usd: number | null
          total_platform_earned: number | null
          total_user_earned: number | null
          user_yield_rate: number | null
          wallet_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "earn_subscriptions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "portfolio_summary"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "earn_subscriptions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_withdrawals_view: {
        Row: {
          amount: number | null
          approvals_received: number | null
          approvals_required: number | null
          created_at: string | null
          destination: string | null
          display_name: string | null
          email: string | null
          id: string | null
          status: Database["public"]["Enums"]["transaction_status"] | null
          token: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      portfolio_summary: {
        Row: {
          token_count: number | null
          top_token: string | null
          total_usd: number | null
          user_id: string | null
          wallet_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      wallet_token_holding: {
        Row: {
          days_held: number | null
          earliest_acquired_at: string | null
          token: string | null
          total_qty: number | null
          wallet_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "positions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "portfolio_summary"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "positions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      compute_days_held: {
        Args: { _token: string; _wallet_id: string }
        Returns: number
      }
      create_withdrawal_request: {
        Args: {
          _amount: number
          _destination: string
          _token: string
          _user_id: string
        }
        Returns: Json
      }
      execute_internal_transfer: {
        Args: {
          _amount: number
          _recipient_address: string
          _token: string
          _user_id: string
        }
        Returns: Json
      }
      execute_token_swap: {
        Args: {
          _from_amount: number
          _from_token: string
          _to_token: string
          _user_id: string
        }
        Returns: Json
      }
      get_user_wallet_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "user" | "admin" | "auditor"
      bug_severity: "low" | "medium" | "high"
      bug_status: "open" | "in-progress" | "resolved"
      kyc_status: "none" | "pending" | "approved" | "rejected"
      transaction_status:
        | "pending"
        | "processing"
        | "completed"
        | "failed"
        | "cancelled"
      transaction_type:
        | "deposit"
        | "withdrawal"
        | "trade"
        | "transfer"
        | "send"
        | "receive"
      wallet_type: "custodial" | "noncustodial"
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
      app_role: ["user", "admin", "auditor"],
      bug_severity: ["low", "medium", "high"],
      bug_status: ["open", "in-progress", "resolved"],
      kyc_status: ["none", "pending", "approved", "rejected"],
      transaction_status: [
        "pending",
        "processing",
        "completed",
        "failed",
        "cancelled",
      ],
      transaction_type: [
        "deposit",
        "withdrawal",
        "trade",
        "transfer",
        "send",
        "receive",
      ],
      wallet_type: ["custodial", "noncustodial"],
    },
  },
} as const
