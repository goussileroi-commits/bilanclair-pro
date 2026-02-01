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
      access_codes: {
        Row: {
          code: string
          created_at: string
          created_by_user_id: string
          duration_months: number
          expires_at: string | null
          id: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          price_fcfa: number
          status: Database["public"]["Enums"]["access_code_status"]
          used_at: string | null
          used_by_user_id: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by_user_id: string
          duration_months?: number
          expires_at?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          price_fcfa?: number
          status?: Database["public"]["Enums"]["access_code_status"]
          used_at?: string | null
          used_by_user_id?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by_user_id?: string
          duration_months?: number
          expires_at?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          price_fcfa?: number
          status?: Database["public"]["Enums"]["access_code_status"]
          used_at?: string | null
          used_by_user_id?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          couleur: string
          created_at: string
          icone: string | null
          id: string
          nom: string
          organization_id: string | null
          user_id: string
        }
        Insert: {
          couleur?: string
          created_at?: string
          icone?: string | null
          id?: string
          nom: string
          organization_id?: string | null
          user_id: string
        }
        Update: {
          couleur?: string
          created_at?: string
          icone?: string | null
          id?: string
          nom?: string
          organization_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      employee_login_attempts: {
        Row: {
          attempt_time: string
          employee_name: string
          id: string
          ip_address: string | null
          organization_id: string
          success: boolean
        }
        Insert: {
          attempt_time?: string
          employee_name: string
          id?: string
          ip_address?: string | null
          organization_id: string
          success?: boolean
        }
        Update: {
          attempt_time?: string
          employee_name?: string
          id?: string
          ip_address?: string | null
          organization_id?: string
          success?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "employee_login_attempts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_login_attempts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_sessions: {
        Row: {
          created_at: string
          employee_id: string
          expires_at: string
          id: string
          is_valid: boolean
          organization_id: string
          session_token: string
        }
        Insert: {
          created_at?: string
          employee_id: string
          expires_at?: string
          id?: string
          is_valid?: boolean
          organization_id: string
          session_token?: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          expires_at?: string
          id?: string
          is_valid?: boolean
          organization_id?: string
          session_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_sessions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          last_login: string | null
          name: string
          organization_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_login?: string | null
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_login?: string | null
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      frais_globaux: {
        Row: {
          created_at: string
          date: string
          description: string
          id: string
          montant: number
          organization_id: string | null
          type: Database["public"]["Enums"]["type_frais"]
          user_id: string
        }
        Insert: {
          created_at?: string
          date?: string
          description: string
          id?: string
          montant?: number
          organization_id?: string | null
          type?: Database["public"]["Enums"]["type_frais"]
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          description?: string
          id?: string
          montant?: number
          organization_id?: string | null
          type?: Database["public"]["Enums"]["type_frais"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "frais_globaux_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "frais_globaux_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organization_id: string
          status: string
          token: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          organization_id: string
          status?: string
          token?: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organization_id?: string
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_history: {
        Row: {
          body: string
          data: Json | null
          id: string
          organization_id: string | null
          read_at: string | null
          sent_at: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body: string
          data?: Json | null
          id?: string
          organization_id?: string | null
          read_at?: string | null
          sent_at?: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          data?: Json | null
          id?: string
          organization_id?: string | null
          read_at?: string | null
          sent_at?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      organizations: {
        Row: {
          admin_user_id: string
          business_type: Database["public"]["Enums"]["business_type"]
          created_at: string
          employee_code: string
          employee_password: string | null
          id: string
          name: string
          owner_name: string | null
          updated_at: string
        }
        Insert: {
          admin_user_id: string
          business_type?: Database["public"]["Enums"]["business_type"]
          created_at?: string
          employee_code: string
          employee_password?: string | null
          id?: string
          name?: string
          owner_name?: string | null
          updated_at?: string
        }
        Update: {
          admin_user_id?: string
          business_type?: Database["public"]["Enums"]["business_type"]
          created_at?: string
          employee_code?: string
          employee_password?: string | null
          id?: string
          name?: string
          owner_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      password_verification_attempts: {
        Row: {
          attempt_time: string
          id: string
          organization_id: string
          success: boolean
          user_id: string
        }
        Insert: {
          attempt_time?: string
          id?: string
          organization_id: string
          success?: boolean
          user_id: string
        }
        Update: {
          attempt_time?: string
          id?: string
          organization_id?: string
          success?: boolean
          user_id?: string
        }
        Relationships: []
      }
      payment_requests: {
        Row: {
          access_code_id: string | null
          amount_fcfa: number
          business_name: string | null
          created_at: string
          duration_months: number
          id: string
          payment_method: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          receipt_url: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_email: string
          user_id: string
          user_name: string | null
        }
        Insert: {
          access_code_id?: string | null
          amount_fcfa: number
          business_name?: string | null
          created_at?: string
          duration_months?: number
          id?: string
          payment_method: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          receipt_url: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_email: string
          user_id: string
          user_name?: string | null
        }
        Update: {
          access_code_id?: string | null
          amount_fcfa?: number
          business_name?: string | null
          created_at?: string
          duration_months?: number
          id?: string
          payment_method?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          receipt_url?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_email?: string
          user_id?: string
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_requests_access_code_id_fkey"
            columns: ["access_code_id"]
            isOneToOne: false
            referencedRelation: "access_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      produits: {
        Row: {
          a_des_ventes: boolean
          barcode: string | null
          category_id: string | null
          cout_unitaire_reel: number
          date_creation: string
          expiration_date: string | null
          frais_lot: number
          id: string
          image_url: string | null
          nom_produit: string
          organization_id: string | null
          prix_achat_unitaire: number
          prix_vente_prevu: number
          quantite_achetee: number
          updated_at: string
          user_id: string
        }
        Insert: {
          a_des_ventes?: boolean
          barcode?: string | null
          category_id?: string | null
          cout_unitaire_reel?: number
          date_creation?: string
          expiration_date?: string | null
          frais_lot?: number
          id?: string
          image_url?: string | null
          nom_produit: string
          organization_id?: string | null
          prix_achat_unitaire?: number
          prix_vente_prevu?: number
          quantite_achetee?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          a_des_ventes?: boolean
          barcode?: string | null
          category_id?: string | null
          cout_unitaire_reel?: number
          date_creation?: string
          expiration_date?: string | null
          frais_lot?: number
          id?: string
          image_url?: string | null
          nom_produit?: string
          organization_id?: string | null
          prix_achat_unitaire?: number
          prix_vente_prevu?: number
          quantite_achetee?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "produits_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          theme_color: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          theme_color?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          theme_color?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          organization_id: string | null
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          organization_id?: string | null
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          organization_id?: string | null
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_periods: {
        Row: {
          access_code_id: string | null
          created_at: string
          ends_at: string
          id: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          starts_at: string
          user_id: string
        }
        Insert: {
          access_code_id?: string | null
          created_at?: string
          ends_at: string
          id?: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          starts_at?: string
          user_id: string
        }
        Update: {
          access_code_id?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_periods_access_code_id_fkey"
            columns: ["access_code_id"]
            isOneToOne: false
            referencedRelation: "access_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      user_subscriptions: {
        Row: {
          access_code_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          plan: Database["public"]["Enums"]["subscription_plan"]
          starts_at: string
          user_id: string
        }
        Insert: {
          access_code_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          plan?: Database["public"]["Enums"]["subscription_plan"]
          starts_at?: string
          user_id: string
        }
        Update: {
          access_code_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          plan?: Database["public"]["Enums"]["subscription_plan"]
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_access_code_id_fkey"
            columns: ["access_code_id"]
            isOneToOne: false
            referencedRelation: "access_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      ventes: {
        Row: {
          benefice_ligne: number
          chiffre_affaires: number
          cout_unitaire_reel: number
          created_at: string
          date: string
          employee_id: string | null
          employee_name: string | null
          heure: string
          id: string
          nom_produit: string
          organization_id: string | null
          prix_vente_unitaire: number
          produit_id: string | null
          quantite_vendue: number
          user_id: string
        }
        Insert: {
          benefice_ligne?: number
          chiffre_affaires?: number
          cout_unitaire_reel?: number
          created_at?: string
          date?: string
          employee_id?: string | null
          employee_name?: string | null
          heure?: string
          id?: string
          nom_produit: string
          organization_id?: string | null
          prix_vente_unitaire?: number
          produit_id?: string | null
          quantite_vendue?: number
          user_id: string
        }
        Update: {
          benefice_ligne?: number
          chiffre_affaires?: number
          cout_unitaire_reel?: number
          created_at?: string
          date?: string
          employee_id?: string | null
          employee_name?: string | null
          heure?: string
          id?: string
          nom_produit?: string
          organization_id?: string | null
          prix_vente_unitaire?: number
          produit_id?: string | null
          quantite_vendue?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ventes_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventes_produit_id_fkey"
            columns: ["produit_id"]
            isOneToOne: false
            referencedRelation: "produits"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      organizations_public: {
        Row: {
          created_at: string | null
          id: string | null
          name: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          name?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_invitation_by_token: {
        Args: { _token: string; _user_id: string }
        Returns: Json
      }
      approve_payment_request: { Args: { _request_id: string }; Returns: Json }
      belongs_to_organization: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      check_organization_has_password: {
        Args: { _org_id: string }
        Returns: boolean
      }
      create_employee_sale: {
        Args: {
          _benefice_ligne: number
          _chiffre_affaires: number
          _cout_unitaire_reel: number
          _nom_produit: string
          _prix_vente_unitaire: number
          _produit_id: string
          _quantite_vendue: number
          _session_token: string
        }
        Returns: Json
      }
      delete_employee: {
        Args: {
          _delete_sales?: boolean
          _employee_id: string
          _organization_id: string
        }
        Returns: Json
      }
      generate_access_code: {
        Args: {
          _created_by: string
          _duration_months: number
          _plan: Database["public"]["Enums"]["subscription_plan"]
        }
        Returns: Json
      }
      get_active_subscription: { Args: { _user_id: string }; Returns: Json }
      get_employee_password_status: { Args: { _org_id: string }; Returns: Json }
      get_organization_by_code: { Args: { _code: string }; Returns: Json }
      get_organization_products: {
        Args: { _session_token: string }
        Returns: {
          a_des_ventes: boolean
          barcode: string
          category_id: string
          cout_unitaire_reel: number
          date_creation: string
          frais_lot: number
          id: string
          nom_produit: string
          organization_id: string
          prix_achat_unitaire: number
          prix_vente_prevu: number
          quantite_achetee: number
        }[]
      }
      get_organization_sales: {
        Args: { _session_token: string }
        Returns: {
          benefice_ligne: number
          chiffre_affaires: number
          cout_unitaire_reel: number
          created_at: string
          date: string
          employee_id: string
          employee_name: string
          heure: string
          id: string
          nom_produit: string
          organization_id: string
          prix_vente_unitaire: number
          produit_id: string
          quantite_vendue: number
        }[]
      }
      get_product_by_barcode: {
        Args: { _barcode: string; _org_id?: string }
        Returns: {
          barcode: string
          category_id: string
          cout_unitaire_reel: number
          id: string
          nom_produit: string
          prix_vente_prevu: number
          quantite_achetee: number
        }[]
      }
      get_user_organization_id: { Args: { _user_id: string }; Returns: string }
      get_user_subscription: { Args: { _user_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      invalidate_employee_session: {
        Args: { _session_token: string }
        Returns: Json
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      reject_payment_request: {
        Args: { _reason: string; _request_id: string }
        Returns: Json
      }
      set_employee_password: {
        Args: { _org_id: string; _password: string }
        Returns: Json
      }
      validate_access_code: {
        Args: { _code: string; _user_id: string }
        Returns: Json
      }
      validate_employee_session: {
        Args: { _session_token: string }
        Returns: Json
      }
      verify_employee_login: {
        Args: { _code: string; _employee_name: string; _password: string }
        Returns: Json
      }
    }
    Enums: {
      access_code_status: "unused" | "used" | "expired"
      app_role: "admin" | "employee" | "super_admin"
      business_type:
        | "commerce_general"
        | "boutique_vetements"
        | "restaurant_bar"
        | "pharmacie"
        | "services"
        | "poissonnerie"
      subscription_plan: "free" | "pro" | "premium"
      type_frais: "transport" | "taxes" | "divers" | "autre"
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
      access_code_status: ["unused", "used", "expired"],
      app_role: ["admin", "employee", "super_admin"],
      business_type: [
        "commerce_general",
        "boutique_vetements",
        "restaurant_bar",
        "pharmacie",
        "services",
        "poissonnerie",
      ],
      subscription_plan: ["free", "pro", "premium"],
      type_frais: ["transport", "taxes", "divers", "autre"],
    },
  },
} as const
