
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "meal_logs": {
                  Row: {
                    "created_at": string,"id": string,"log_date": string,"meal_type": string,"notes": string | null,"nutrition": Json | null,"planned_meal_id": string | null,"portion": number,"recipe_id": string | null,"status": string,"title": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"log_date": string,"meal_type": string,"notes"?: string | null,"nutrition"?: Json | null,"planned_meal_id"?: string | null,"portion"?: number,"recipe_id"?: string | null,"status"?: string,"title"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"log_date"?: string,"meal_type"?: string,"notes"?: string | null,"nutrition"?: Json | null,"planned_meal_id"?: string | null,"portion"?: number,"recipe_id"?: string | null,"status"?: string,"title"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_logs_planned_meal_id_fkey"
      columns: ["planned_meal_id"]
isOneToOne: false
      referencedRelation: "planned_meals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_logs_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_logs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"meal_plans": {
                  Row: {
                    "created_at": string,"end_date": string,"estimated_total_cost": number | null,"household_size": number,"id": string,"owner_id": string,"preferences_snapshot": Json | null,"start_date": string,"status": string,"title": string | null,"updated_at": string,"weekly_budget": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date": string,"estimated_total_cost"?: number | null,"household_size"?: number,"id"?: string,"owner_id"?: string,"preferences_snapshot"?: Json | null,"start_date": string,"status"?: string,"title"?: string | null,"updated_at"?: string,"weekly_budget"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string,"estimated_total_cost"?: number | null,"household_size"?: number,"id"?: string,"owner_id"?: string,"preferences_snapshot"?: Json | null,"start_date"?: string,"status"?: string,"title"?: string | null,"updated_at"?: string,"weekly_budget"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_plans_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "users_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pantry_items": {
                  Row: {
                    "created_at": string,"expiry_date": string | null,"id": string,"is_available": boolean,"location": string | null,"name": string,"quantity": number | null,"unit": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expiry_date"?: string | null,"id"?: string,"is_available"?: boolean,"location"?: string | null,"name": string,"quantity"?: number | null,"unit"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"expiry_date"?: string | null,"id"?: string,"is_available"?: boolean,"location"?: string | null,"name"?: string,"quantity"?: number | null,"unit"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pantry_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"planned_meals": {
                  Row: {
                    "created_at": string,"date": string,"estimated_cost": number | null,"id": string,"meal_plan_id": string,"meal_type": string,"notes": string | null,"recipe_id": string | null,"servings": number,"status": string,"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"estimated_cost"?: number | null,"id"?: string,"meal_plan_id": string,"meal_type": string,"notes"?: string | null,"recipe_id"?: string | null,"servings": number,"status"?: string,"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"estimated_cost"?: number | null,"id"?: string,"meal_plan_id"?: string,"meal_type"?: string,"notes"?: string | null,"recipe_id"?: string | null,"servings"?: number,"status"?: string,"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "planned_meals_meal_plan_id_fkey"
      columns: ["meal_plan_id"]
isOneToOne: false
      referencedRelation: "meal_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "planned_meals_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_ingredients": {
                  Row: {
                    "aisle": string | null,"created_at": string,"estimated_price": number | null,"id": string,"name": string,"optional": boolean,"preparation": string | null,"quantity": number | null,"recipe_id": string,"unit": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aisle"?: string | null,"created_at"?: string,"estimated_price"?: number | null,"id"?: string,"name": string,"optional"?: boolean,"preparation"?: string | null,"quantity"?: number | null,"recipe_id": string,"unit"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "aisle"?: string | null,"created_at"?: string,"estimated_price"?: number | null,"id"?: string,"name"?: string,"optional"?: boolean,"preparation"?: string | null,"quantity"?: number | null,"recipe_id"?: string,"unit"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_ingredients_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"recipes": {
                  Row: {
                    "allergens": (string)[],"cook_minutes": number | null,"created_at": string,"description": string | null,"estimated_cost": number | null,"estimated_cost_per_serving": number | null,"id": string,"image_url": string | null,"instructions": NonNullable<Json>,"is_ai_generated": boolean | null,"meal_type": string | null,"nutrition": Json | null,"owner_id": string,"prep_minutes": number | null,"servings": number,"source_type": string,"source_url": string | null,"tags": (string)[],"title": string,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allergens"?: (string)[],"cook_minutes"?: number | null,"created_at"?: string,"description"?: string | null,"estimated_cost"?: number | null,"estimated_cost_per_serving"?: number | null,"id"?: string,"image_url"?: string | null,"instructions"?: NonNullable<Json>,"is_ai_generated"?: never,"meal_type"?: string | null,"nutrition"?: Json | null,"owner_id"?: string,"prep_minutes"?: number | null,"servings"?: number,"source_type"?: string,"source_url"?: string | null,"tags"?: (string)[],"title": string,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "allergens"?: (string)[],"cook_minutes"?: number | null,"created_at"?: string,"description"?: string | null,"estimated_cost"?: number | null,"estimated_cost_per_serving"?: number | null,"id"?: string,"image_url"?: string | null,"instructions"?: NonNullable<Json>,"is_ai_generated"?: never,"meal_type"?: string | null,"nutrition"?: Json | null,"owner_id"?: string,"prep_minutes"?: number | null,"servings"?: number,"source_type"?: string,"source_url"?: string | null,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipes_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "users_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"shopping_list_items": {
                  Row: {
                    "aisle": string | null,"created_at": string,"estimated_price": number | null,"id": string,"is_pantry_item": boolean,"is_purchased": boolean,"meal_plan_id": string,"name": string,"quantity": number | null,"source_recipe_ids": (string)[],"unit": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aisle"?: string | null,"created_at"?: string,"estimated_price"?: number | null,"id"?: string,"is_pantry_item"?: boolean,"is_purchased"?: boolean,"meal_plan_id": string,"name": string,"quantity"?: number | null,"source_recipe_ids"?: (string)[],"unit"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "aisle"?: string | null,"created_at"?: string,"estimated_price"?: number | null,"id"?: string,"is_pantry_item"?: boolean,"is_purchased"?: boolean,"meal_plan_id"?: string,"name"?: string,"quantity"?: number | null,"source_recipe_ids"?: (string)[],"unit"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_list_items_meal_plan_id_fkey"
      columns: ["meal_plan_id"]
isOneToOne: false
      referencedRelation: "meal_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"users_profiles": {
                  Row: {
                    "allergies": (string)[],"cooking_skill": string | null,"created_at": string,"cuisines": (string)[],"currency": string | null,"dietary_preferences": (string)[],"display_name": string | null,"equipment": (string)[],"household_size": number | null,"id": string,"is_public_profile": boolean,"meal_types": (string)[],"onboarding_completed_at": string | null,"updated_at": string,"weekly_budget": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "allergies"?: (string)[],"cooking_skill"?: string | null,"created_at"?: string,"cuisines"?: (string)[],"currency"?: string | null,"dietary_preferences"?: (string)[],"display_name"?: string | null,"equipment"?: (string)[],"household_size"?: number | null,"id": string,"is_public_profile"?: boolean,"meal_types"?: (string)[],"onboarding_completed_at"?: string | null,"updated_at"?: string,"weekly_budget"?: number | null
                  }
                  Update: {
                    "allergies"?: (string)[],"cooking_skill"?: string | null,"created_at"?: string,"cuisines"?: (string)[],"currency"?: string | null,"dietary_preferences"?: (string)[],"display_name"?: string | null,"equipment"?: (string)[],"household_size"?: number | null,"id"?: string,"is_public_profile"?: boolean,"meal_types"?: (string)[],"onboarding_completed_at"?: string | null,"updated_at"?: string,"weekly_budget"?: number | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "save_recipe":
{ Args: { "p_ingredients": Json,"p_recipe": Json,"p_recipe_id": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
