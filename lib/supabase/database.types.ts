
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
            "appointments": {
                  Row: {
                    "business_id": string,"client_id": string | null,"created_at": string,"employee_id": string | null,"ends_at": string,"id": string,"notes": string | null,"price": number | null,"service_id": string | null,"source": string,"starts_at": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"client_id"?: string | null,"created_at"?: string,"employee_id"?: string | null,"ends_at": string,"id"?: string,"notes"?: string | null,"price"?: number | null,"service_id"?: string | null,"source"?: string,"starts_at": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"client_id"?: string | null,"created_at"?: string,"employee_id"?: string | null,"ends_at"?: string,"id"?: string,"notes"?: string | null,"price"?: number | null,"service_id"?: string | null,"source"?: string,"starts_at"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"business_hours": {
                  Row: {
                    "break_end": string | null,"break_start": string | null,"business_id": string,"close_time": string,"day_of_week": number,"id": string,"is_open": boolean,"open_time": string
                  }
                  ComputedFields: never
                  Insert: {
                    "break_end"?: string | null,"break_start"?: string | null,"business_id": string,"close_time"?: string,"day_of_week": number,"id"?: string,"is_open"?: boolean,"open_time"?: string
                  }
                  Update: {
                    "break_end"?: string | null,"break_start"?: string | null,"business_id"?: string,"close_time"?: string,"day_of_week"?: number,"id"?: string,"is_open"?: boolean,"open_time"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_hours_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "address": string | null,"brand_color": string | null,"created_at": string,"currency": string,"current_period_end": string | null,"email": string | null,"email_provider": string | null,"enabled_modules": (string)[],"grace_period_ends_at": string | null,"id": string,"logo_url": string | null,"ls_customer_id": string | null,"ls_subscription_id": string | null,"ls_variant_id": string | null,"meta_whatsapp_access_token": string | null,"meta_whatsapp_phone_number_id": string | null,"name": string,"notification_language": string | null,"onboarding_completed": boolean,"owner_id": string,"owner_whatsapp": string | null,"phone": string | null,"plan": string,"plan_expires_at": string | null,"plan_id": string,"resend_api_key": string | null,"slug": string,"smtp_from": string | null,"smtp_host": string | null,"smtp_pass": string | null,"smtp_port": number | null,"smtp_user": string | null,"subscription_status": string | null,"telegram_bot_token": string | null,"telegram_chat_id": string | null,"timezone": string,"trial_ends_at": string | null,"type": string | null,"updated_at": string,"viber_bot_token": string | null,"viber_chat_id": string | null,"wa_template_birthday": string | null,"wa_template_confirmation": string | null,"wa_template_language": string,"wa_template_reactivation": string | null,"wa_template_reminder": string | null,"wa_template_thankyou": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"brand_color"?: string | null,"created_at"?: string,"currency"?: string,"current_period_end"?: string | null,"email"?: string | null,"email_provider"?: string | null,"enabled_modules"?: (string)[],"grace_period_ends_at"?: string | null,"id"?: string,"logo_url"?: string | null,"ls_customer_id"?: string | null,"ls_subscription_id"?: string | null,"ls_variant_id"?: string | null,"meta_whatsapp_access_token"?: string | null,"meta_whatsapp_phone_number_id"?: string | null,"name": string,"notification_language"?: string | null,"onboarding_completed"?: boolean,"owner_id": string,"owner_whatsapp"?: string | null,"phone"?: string | null,"plan"?: string,"plan_expires_at"?: string | null,"plan_id"?: string,"resend_api_key"?: string | null,"slug": string,"smtp_from"?: string | null,"smtp_host"?: string | null,"smtp_pass"?: string | null,"smtp_port"?: number | null,"smtp_user"?: string | null,"subscription_status"?: string | null,"telegram_bot_token"?: string | null,"telegram_chat_id"?: string | null,"timezone"?: string,"trial_ends_at"?: string | null,"type"?: string | null,"updated_at"?: string,"viber_bot_token"?: string | null,"viber_chat_id"?: string | null,"wa_template_birthday"?: string | null,"wa_template_confirmation"?: string | null,"wa_template_language"?: string,"wa_template_reactivation"?: string | null,"wa_template_reminder"?: string | null,"wa_template_thankyou"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"brand_color"?: string | null,"created_at"?: string,"currency"?: string,"current_period_end"?: string | null,"email"?: string | null,"email_provider"?: string | null,"enabled_modules"?: (string)[],"grace_period_ends_at"?: string | null,"id"?: string,"logo_url"?: string | null,"ls_customer_id"?: string | null,"ls_subscription_id"?: string | null,"ls_variant_id"?: string | null,"meta_whatsapp_access_token"?: string | null,"meta_whatsapp_phone_number_id"?: string | null,"name"?: string,"notification_language"?: string | null,"onboarding_completed"?: boolean,"owner_id"?: string,"owner_whatsapp"?: string | null,"phone"?: string | null,"plan"?: string,"plan_expires_at"?: string | null,"plan_id"?: string,"resend_api_key"?: string | null,"slug"?: string,"smtp_from"?: string | null,"smtp_host"?: string | null,"smtp_pass"?: string | null,"smtp_port"?: number | null,"smtp_user"?: string | null,"subscription_status"?: string | null,"telegram_bot_token"?: string | null,"telegram_chat_id"?: string | null,"timezone"?: string,"trial_ends_at"?: string | null,"type"?: string | null,"updated_at"?: string,"viber_bot_token"?: string | null,"viber_chat_id"?: string | null,"wa_template_birthday"?: string | null,"wa_template_confirmation"?: string | null,"wa_template_language"?: string,"wa_template_reactivation"?: string | null,"wa_template_reminder"?: string | null,"wa_template_thankyou"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "businesses_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"clients": {
                  Row: {
                    "birthday": string | null,"business_id": string,"created_at": string,"email": string | null,"id": string,"last_visit_at": string | null,"name": string,"notes": string | null,"phone": string | null,"tags": (string)[],"telegram_id": string | null,"total_spent": number,"total_visits": number,"viber_user_id": string | null,"whatsapp_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "birthday"?: string | null,"business_id": string,"created_at"?: string,"email"?: string | null,"id"?: string,"last_visit_at"?: string | null,"name": string,"notes"?: string | null,"phone"?: string | null,"tags"?: (string)[],"telegram_id"?: string | null,"total_spent"?: number,"total_visits"?: number,"viber_user_id"?: string | null,"whatsapp_number"?: string | null
                  }
                  Update: {
                    "birthday"?: string | null,"business_id"?: string,"created_at"?: string,"email"?: string | null,"id"?: string,"last_visit_at"?: string | null,"name"?: string,"notes"?: string | null,"phone"?: string | null,"tags"?: (string)[],"telegram_id"?: string | null,"total_spent"?: number,"total_visits"?: number,"viber_user_id"?: string | null,"whatsapp_number"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clients_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },
                 "commission_rates": {
                   Row: {
                     "business_id": string,"created_at": string,"employee_id": string | null,"id": string,"is_active": boolean,"rate_pct": number,"service_id": string | null
                   }
                   ComputedFields: never
                   Insert: {
                     "business_id": string,"created_at"?: string,"employee_id"?: string | null,"id"?: string,"is_active"?: boolean,"rate_pct"?: number,"service_id"?: string | null
                   }
                   Update: {
                     "business_id"?: string,"created_at"?: string,"employee_id"?: string | null,"id"?: string,"is_active"?: boolean,"rate_pct"?: number,"service_id"?: string | null
                   }
                   Relationships: [
                     {
       foreignKeyName: "commission_rates_business_id_fkey"
       columns: ["business_id"]
 isOneToOne: false
       referencedRelation: "businesses"
       referencedColumns: ["id"]
     },
                     {
       foreignKeyName: "commission_rates_employee_id_fkey"
       columns: ["employee_id"]
 isOneToOne: false
       referencedRelation: "employees"
       referencedColumns: ["id"]
     },
                     {
       foreignKeyName: "commission_rates_service_id_fkey"
       columns: ["service_id"]
 isOneToOne: false
       referencedRelation: "services"
       referencedColumns: ["id"]
     }
                   ]
                 },
                 "commissions": {
                   Row: {
                     "base_amount": number,"business_id": string,"commission_value": number,"created_at": string,"employee_id": string,"id": string,"notes": string | null,"period": string,"rate_pct": number,"service_id": string | null,"source": string,"status": string,"transaction_id": string | null,"updated_at": string
                   }
                   ComputedFields: never
                   Insert: {
                     "base_amount"?: number,"business_id": string,"commission_value"?: number,"created_at"?: string,"employee_id": string,"id"?: string,"notes"?: string | null,"period"?: string,"rate_pct"?: number,"service_id"?: string | null,"source"?: string,"status"?: string,"transaction_id"?: string | null,"updated_at"?: string
                   }
                   Update: {
                     "base_amount"?: number,"business_id"?: string,"commission_value"?: number,"created_at"?: string,"employee_id"?: string,"id"?: string,"notes"?: string | null,"period"?: string,"rate_pct"?: number,"service_id"?: string | null,"source"?: string,"status"?: string,"transaction_id"?: string | null,"updated_at"?: string
                   }
                   Relationships: [
                     {
       foreignKeyName: "commissions_business_id_fkey"
       columns: ["business_id"]
 isOneToOne: false
       referencedRelation: "businesses"
       referencedColumns: ["id"]
     },
                     {
       foreignKeyName: "commissions_employee_id_fkey"
       columns: ["employee_id"]
 isOneToOne: false
       referencedRelation: "employees"
       referencedColumns: ["id"]
     },
                     {
       foreignKeyName: "commissions_service_id_fkey"
       columns: ["service_id"]
 isOneToOne: false
       referencedRelation: "services"
       referencedColumns: ["id"]
     },
                     {
       foreignKeyName: "commissions_transaction_id_fkey"
       columns: ["transaction_id"]
 isOneToOne: false
       referencedRelation: "transactions"
       referencedColumns: ["id"]
     }
                   ]
                 },
                 "employees": {
                  Row: {
                    "avatar_url": string | null,"business_id": string,"created_at": string,"email": string | null,"id": string,"is_active": boolean,"name": string,"phone": string | null,"role": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"business_id": string,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"phone"?: string | null,"role"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "avatar_url"?: string | null,"business_id"?: string,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"phone"?: string | null,"role"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "employees_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_items": {
                  Row: {
                    "barcode": string | null,"business_id": string,"category": string | null,"cost_price": number | null,"created_at": string,"description": string | null,"id": string,"low_stock_threshold": number,"name": string,"photo_url": string | null,"quantity": number,"sell_price": number | null,"sku": string | null,"unit": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barcode"?: string | null,"business_id": string,"category"?: string | null,"cost_price"?: number | null,"created_at"?: string,"description"?: string | null,"id"?: string,"low_stock_threshold"?: number,"name": string,"photo_url"?: string | null,"quantity"?: number,"sell_price"?: number | null,"sku"?: string | null,"unit"?: string,"updated_at"?: string
                  }
                  Update: {
                    "barcode"?: string | null,"business_id"?: string,"category"?: string | null,"cost_price"?: number | null,"created_at"?: string,"description"?: string | null,"id"?: string,"low_stock_threshold"?: number,"name"?: string,"photo_url"?: string | null,"quantity"?: number,"sell_price"?: number | null,"sku"?: string | null,"unit"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_movements": {
                  Row: {
                    "business_id": string,"created_at": string,"created_by": string | null,"id": string,"item_id": string,"note": string | null,"quantity": number,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"item_id": string,"note"?: string | null,"quantity": number,"type": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"item_id"?: string,"note"?: string | null,"quantity"?: number,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_movements_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "inventory_items"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_log": {
                  Row: {
                    "business_id": string,"channel": string,"id": string,"ref_id": string,"sent_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"channel"?: string,"id"?: string,"ref_id": string,"sent_at"?: string,"type": string
                  }
                  Update: {
                    "business_id"?: string,"channel"?: string,"id"?: string,"ref_id"?: string,"sent_at"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_log_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "features": NonNullable<Json>,"id": string,"ls_variant_id": string | null,"name": string,"price_brl_cents": number,"sort_order": number,"trial_days": number
                  }
                  ComputedFields: never
                  Insert: {
                    "features"?: NonNullable<Json>,"id": string,"ls_variant_id"?: string | null,"name": string,"price_brl_cents": number,"sort_order"?: number,"trial_days"?: number
                  }
                  Update: {
                    "features"?: NonNullable<Json>,"id"?: string,"ls_variant_id"?: string | null,"name"?: string,"price_brl_cents"?: number,"sort_order"?: number,"trial_days"?: number
                  }
                  Relationships: [

                  ]
                },"schema_migrations": {
                  Row: {
                    "applied_at": string,"filename": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applied_at"?: string,"filename": string
                  }
                  Update: {
                    "applied_at"?: string,"filename"?: string
                  }
                  Relationships: [

                  ]
                },"services": {
                  Row: {
                    "business_id": string,"capacity": number,"category": string | null,"created_at": string,"description": string | null,"duration_min": number,"id": string,"is_active": boolean,"name": string,"price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"capacity"?: number,"category"?: string | null,"created_at"?: string,"description"?: string | null,"duration_min"?: number,"id"?: string,"is_active"?: boolean,"name": string,"price"?: number
                  }
                  Update: {
                    "business_id"?: string,"capacity"?: number,"category"?: string | null,"created_at"?: string,"description"?: string | null,"duration_min"?: number,"id"?: string,"is_active"?: boolean,"name"?: string,"price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"transactions": {
                  Row: {
                    "amount": number,"appointment_id": string | null,"business_id": string,"client_id": string | null,"created_at": string,"employee_id": string | null,"id": string,"items": NonNullable<Json>,"payment_method": string,"receipt_number": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"appointment_id"?: string | null,"business_id": string,"client_id"?: string | null,"created_at"?: string,"employee_id"?: string | null,"id"?: string,"items"?: NonNullable<Json>,"payment_method"?: string,"receipt_number"?: string | null,"status"?: string
                  }
                  Update: {
                    "amount"?: number,"appointment_id"?: string | null,"business_id"?: string,"client_id"?: string | null,"created_at"?: string,"employee_id"?: string | null,"id"?: string,"items"?: NonNullable<Json>,"payment_method"?: string,"receipt_number"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transactions_appointment_id_fkey"
      columns: ["appointment_id"]
isOneToOne: false
      referencedRelation: "appointments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    }
                  ]
                },"time_off": {
                  Row: {
                    "business_id": string,"created_at": string,"employee_id": string,"end_date": string,"id": string,"is_confirmed": boolean,"reason": string | null,"start_date": string,"type": "other" | "vacation" | "sick" | "personal" | "unpaid","updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"employee_id": string,"end_date": string,"id"?: string,"is_confirmed"?: boolean,"reason"?: string | null,"start_date": string,"type"?: "other" | "vacation" | "sick" | "personal" | "unpaid","updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"employee_id"?: string,"end_date"?: string,"id"?: string,"is_confirmed"?: boolean,"reason"?: string | null,"start_date"?: string,"type"?: "other" | "vacation" | "sick" | "personal" | "unpaid","updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "time_off_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "time_off_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "v_revenue_monthly": {
                  Row: {
                    "avg_ticket": number,"business_id": string,"gross_revenue": number,"net_revenue": number,"period": string,"total_discounts": number,"total_transactions": number,"unique_clients": number
                  }
                  Relationships: [
                    {
      foreignKeyName: "v_revenue_monthly_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_revenue_daily": {
                  Row: {
                    "avg_ticket": number,"business_id": string,"day": string,"discounts": number,"gross_revenue": number,"net_revenue": number,"transactions": number
                  }
                  Relationships: [
                    {
      foreignKeyName: "v_revenue_daily_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_revenue_by_service": {
                  Row: {
                    "business_id": string,"period": string,"revenue": number,"service_id": string | null,"service_name": string | null,"times_sold": number
                  }
                  Relationships: [
                    {
      foreignKeyName: "v_revenue_by_service_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"v_revenue_by_employee": {
                  Row: {
                    "business_id": string,"employee_id": string | null,"employee_name": string | null,"period": string,"revenue": number,"transactions": number
                  }
                  Relationships: [
                    {
      foreignKeyName: "v_revenue_by_employee_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "get_booked_slots":
{ Args: { "p_business_id": string,"p_date": string }; Returns: {
              "ends_at": string,"starts_at": string
            }[]
                           } |
{ Args: { "p_business_id": string,"p_date": string,"p_employee_id"?: string }; Returns: {
              "ends_at": string,"starts_at": string
            }[]
                           },
"get_tx_ids_by_item_name":
{ Args: { "p_business_id": string,"p_query": string }; Returns: {
              "id": string
            }[]
                           },
"my_business_ids":
{ Args: Record<PropertyKey, never>; Returns: string[]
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
