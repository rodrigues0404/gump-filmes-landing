// Tipos gerados automaticamente pelo Supabase CLI
// Para gerar: supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts

export interface Database {
  public: {
    Tables: {
      brands: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          logo_path: string
          website_url: string | null
          description: string | null
          visible: boolean
          order_index: number
          metadata: BrandMetadata | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          name: string
          logo_path: string
          website_url?: string | null
          description?: string | null
          visible?: boolean
          order_index?: number
          metadata?: BrandMetadata | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          name?: string
          logo_path?: string
          website_url?: string | null
          description?: string | null
          visible?: boolean
          order_index?: number
          metadata?: BrandMetadata | null
        }
      }
      projects: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          title: string
          slug: string
          description: string | null
          client: string | null
          category: string
          status: 'draft' | 'published' | 'archived'
          featured: boolean
          order_index: number
          metadata: ProjectMetadata | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          title: string
          slug: string
          description?: string | null
          client?: string | null
          category: string
          status?: 'draft' | 'published' | 'archived'
          featured?: boolean
          order_index?: number
          metadata?: ProjectMetadata | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          title?: string
          slug?: string
          description?: string | null
          client?: string | null
          category?: string
          status?: 'draft' | 'published' | 'archived'
          featured?: boolean
          order_index?: number
          metadata?: ProjectMetadata | null
        }
      }
      project_assets: {
        Row: {
          id: string
          project_id: string
          type: 'video' | 'frame' | 'thumbnail'
          file_path: string
          file_name: string
          file_size: number
          mime_type: string
          order_index: number
          metadata: AssetMetadata | null
          created_at: string
        }
        Insert: {
          id?: string
          project_id: string
          type: 'video' | 'frame' | 'thumbnail'
          file_path: string
          file_name: string
          file_size: number
          mime_type: string
          order_index?: number
          metadata?: AssetMetadata | null
          created_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          type?: 'video' | 'frame' | 'thumbnail'
          file_path?: string
          file_name?: string
          file_size?: number
          mime_type?: string
          order_index?: number
          metadata?: AssetMetadata | null
          created_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          color: string | null
          order_index: number
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          color?: string | null
          order_index?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          color?: string | null
          order_index?: number
          created_at?: string
        }
      }
      site_settings: {
        Row: {
          id: string
          setting_key: string
          setting_value: any
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          setting_key: string
          setting_value: any
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          setting_key?: string
          setting_value?: any
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      budget_requests: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          email: string
          phone: string | null
          company: string | null
          project_type: string
          project_description: string
          budget_range: string | null
          deadline: string | null
          additional_info: string | null
          preferred_contact: 'email' | 'phone' | 'whatsapp'
          status: 'pending' | 'in_progress' | 'sent' | 'approved' | 'rejected'
          source: string | null
          ip_address: string | null
          user_agent: string | null
          response_notes: string | null
          estimated_value: number | null
          responded_at: string | null
          responded_by: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          name: string
          email: string
          phone?: string | null
          company?: string | null
          project_type: string
          project_description: string
          budget_range?: string | null
          deadline?: string | null
          additional_info?: string | null
          preferred_contact?: 'email' | 'phone' | 'whatsapp'
          status?: 'pending' | 'in_progress' | 'sent' | 'approved' | 'rejected'
          source?: string | null
          ip_address?: string | null
          user_agent?: string | null
          response_notes?: string | null
          estimated_value?: number | null
          responded_at?: string | null
          responded_by?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          name?: string
          email?: string
          phone?: string | null
          company?: string | null
          project_type?: string
          project_description?: string
          budget_range?: string | null
          deadline?: string | null
          additional_info?: string | null
          preferred_contact?: 'email' | 'phone' | 'whatsapp'
          status?: 'pending' | 'in_progress' | 'sent' | 'approved' | 'rejected'
          source?: string | null
          ip_address?: string | null
          user_agent?: string | null
          response_notes?: string | null
          estimated_value?: number | null
          responded_at?: string | null
          responded_by?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      project_status: 'draft' | 'published' | 'archived'
      asset_type: 'video' | 'frame' | 'thumbnail'
    }
  }
}

// Tipos auxiliares
export interface ProjectMetadata {
  duration?: number
  resolution?: {
    width: number
    height: number
  }
  fps?: number
  tags?: string[]
  tools_used?: string[]
  year?: number
}

export interface AssetMetadata {
  width?: number
  height?: number
  duration?: number
  fps?: number
  bitrate?: number
  codec?: string
  is_primary?: boolean
}

export interface BrandMetadata {
  industry?: string
  founded_year?: number
  country?: string
  logo_variations?: {
    dark?: string
    light?: string
    monochrome?: string
  }
  colors?: {
    primary?: string
    secondary?: string
  }
  partnership_start?: string
  partnership_type?: 'client' | 'partner' | 'sponsor'
}

// Tipos de conveniência
export type Project = Database['public']['Tables']['projects']['Row']
export type ProjectInsert = Database['public']['Tables']['projects']['Insert']
export type ProjectUpdate = Database['public']['Tables']['projects']['Update']

export type ProjectAsset = Database['public']['Tables']['project_assets']['Row']
export type ProjectAssetInsert = Database['public']['Tables']['project_assets']['Insert']
export type ProjectAssetUpdate = Database['public']['Tables']['project_assets']['Update']

export type Category = Database['public']['Tables']['categories']['Row']
export type CategoryInsert = Database['public']['Tables']['categories']['Insert']
export type CategoryUpdate = Database['public']['Tables']['categories']['Update']

export type SiteSetting = Database['public']['Tables']['site_settings']['Row']
export type SiteSettingInsert = Database['public']['Tables']['site_settings']['Insert']
export type SiteSettingUpdate = Database['public']['Tables']['site_settings']['Update']

export type BudgetRequest = Database['public']['Tables']['budget_requests']['Row']
export type BudgetRequestInsert = Database['public']['Tables']['budget_requests']['Insert']
export type BudgetRequestUpdate = Database['public']['Tables']['budget_requests']['Update']

export type Brand = Database['public']['Tables']['brands']['Row']
export type BrandInsert = Database['public']['Tables']['brands']['Insert']
export type BrandUpdate = Database['public']['Tables']['brands']['Update']