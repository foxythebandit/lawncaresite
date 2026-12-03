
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
            "agreement_schedule_revisions": {
                  Row: {
                    "agreement_id": string,"created_at": string,"definition": NonNullable<Json>,"ends_before": string | null,"id": string,"items_template": NonNullable<Json>,"operation_id": string | null,"service_label_id": string | null,"staff_user_id": string | null,"starts_on": string,"visit_time": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agreement_id": string,"created_at"?: string,"definition": NonNullable<Json>,"ends_before"?: string | null,"id"?: string,"items_template": NonNullable<Json>,"operation_id"?: string | null,"service_label_id"?: string | null,"staff_user_id"?: string | null,"starts_on": string,"visit_time"?: string | null
                  }
                  Update: {
                    "agreement_id"?: string,"created_at"?: string,"definition"?: NonNullable<Json>,"ends_before"?: string | null,"id"?: string,"items_template"?: NonNullable<Json>,"operation_id"?: string | null,"service_label_id"?: string | null,"staff_user_id"?: string | null,"starts_on"?: string,"visit_time"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "agreement_schedule_revisions_agreement_id_fkey"
      columns: ["agreement_id"]
isOneToOne: false
      referencedRelation: "recurring_agreements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agreement_schedule_revisions_service_label_id_fkey"
      columns: ["service_label_id"]
isOneToOne: false
      referencedRelation: "service_labels"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "accepted_quote_snapshot": Json | null,"addon_interest": Json | null,"address": string,"agreement_id": string | null,"amount_charged": number | null,"attribution": NonNullable<Json>,"completed_at": string | null,"completion_operation_id": string | null,"confirmed_at": string | null,"confirmed_date": string | null,"confirmed_time": string | null,"created_at": string,"creation_operation_id": string | null,"creation_request": Json | null,"customer_id": string | null,"customer_notes": string | null,"date_override": boolean,"email": string | null,"extra_for_agreement_id": string | null,"first_visit_price": number | null,"frequency": string | null,"gbraid": string | null,"gclid": string | null,"google_ad_id": string | null,"google_adgroup_id": string | null,"google_campaign_id": string | null,"id": string,"intro_parked_price": Json | null,"job_total": number | null,"last_mow": string | null,"last_reminder_sent_at": string | null,"lawn_size_bucket": string | null,"lead_id": string | null,"lifecycle_note": string | null,"manual_quote": boolean,"map_screenshot_url": string | null,"name": string,"next_visit_date": string | null,"notes": string | null,"notify_failed": boolean,"occurrence_on": string | null,"one_time": boolean,"original_occurrence_on": string | null,"overgrowth_fee": number | null,"payment_link": string | null,"payment_method": string | null,"payment_recorded_at": string | null,"phone": string,"preferred_date": string | null,"preferred_time": string | null,"price_override": boolean,"price_per_visit": number | null,"property_id": string | null,"pushover_receipt": string | null,"retain_visit": boolean,"schedule_cancellation": string | null,"schedule_revision_id": string | null,"schedule_state": string | null,"service_label_id": string | null,"sq_ft": number | null,"status": string,"time_override": boolean,"updated_at": string,"utm_campaign": string | null,"utm_content": string | null,"utm_medium": string | null,"utm_source": string | null,"utm_term": string | null,"wbraid": string | null,"crm_calendar_search_date": string | null
                  }
                  ComputedFields: "crm_calendar_search_date"
                  Insert: {
                    "accepted_quote_snapshot"?: Json | null,"addon_interest"?: Json | null,"address": string,"agreement_id"?: string | null,"amount_charged"?: number | null,"attribution"?: NonNullable<Json>,"completed_at"?: string | null,"completion_operation_id"?: string | null,"confirmed_at"?: string | null,"confirmed_date"?: string | null,"confirmed_time"?: string | null,"created_at"?: string,"creation_operation_id"?: string | null,"creation_request"?: Json | null,"customer_id"?: string | null,"customer_notes"?: string | null,"date_override"?: boolean,"email"?: string | null,"extra_for_agreement_id"?: string | null,"first_visit_price"?: number | null,"frequency"?: string | null,"gbraid"?: string | null,"gclid"?: string | null,"google_ad_id"?: string | null,"google_adgroup_id"?: string | null,"google_campaign_id"?: string | null,"id"?: string,"intro_parked_price"?: Json | null,"job_total"?: number | null,"last_mow"?: string | null,"last_reminder_sent_at"?: string | null,"lawn_size_bucket"?: string | null,"lead_id"?: string | null,"lifecycle_note"?: string | null,"manual_quote"?: boolean,"map_screenshot_url"?: string | null,"name": string,"next_visit_date"?: string | null,"notes"?: string | null,"notify_failed"?: boolean,"occurrence_on"?: string | null,"one_time"?: boolean,"original_occurrence_on"?: string | null,"overgrowth_fee"?: number | null,"payment_link"?: string | null,"payment_method"?: string | null,"payment_recorded_at"?: string | null,"phone": string,"preferred_date"?: string | null,"preferred_time"?: string | null,"price_override"?: boolean,"price_per_visit"?: number | null,"property_id"?: string | null,"pushover_receipt"?: string | null,"retain_visit"?: boolean,"schedule_cancellation"?: string | null,"schedule_revision_id"?: string | null,"schedule_state"?: string | null,"service_label_id"?: string | null,"sq_ft"?: number | null,"status"?: string,"time_override"?: boolean,"updated_at"?: string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null
                  }
                  Update: {
                    "accepted_quote_snapshot"?: Json | null,"addon_interest"?: Json | null,"address"?: string,"agreement_id"?: string | null,"amount_charged"?: number | null,"attribution"?: NonNullable<Json>,"completed_at"?: string | null,"completion_operation_id"?: string | null,"confirmed_at"?: string | null,"confirmed_date"?: string | null,"confirmed_time"?: string | null,"created_at"?: string,"creation_operation_id"?: string | null,"creation_request"?: Json | null,"customer_id"?: string | null,"customer_notes"?: string | null,"date_override"?: boolean,"email"?: string | null,"extra_for_agreement_id"?: string | null,"first_visit_price"?: number | null,"frequency"?: string | null,"gbraid"?: string | null,"gclid"?: string | null,"google_ad_id"?: string | null,"google_adgroup_id"?: string | null,"google_campaign_id"?: string | null,"id"?: string,"intro_parked_price"?: Json | null,"job_total"?: number | null,"last_mow"?: string | null,"last_reminder_sent_at"?: string | null,"lawn_size_bucket"?: string | null,"lead_id"?: string | null,"lifecycle_note"?: string | null,"manual_quote"?: boolean,"map_screenshot_url"?: string | null,"name"?: string,"next_visit_date"?: string | null,"notes"?: string | null,"notify_failed"?: boolean,"occurrence_on"?: string | null,"one_time"?: boolean,"original_occurrence_on"?: string | null,"overgrowth_fee"?: number | null,"payment_link"?: string | null,"payment_method"?: string | null,"payment_recorded_at"?: string | null,"phone"?: string,"preferred_date"?: string | null,"preferred_time"?: string | null,"price_override"?: boolean,"price_per_visit"?: number | null,"property_id"?: string | null,"pushover_receipt"?: string | null,"retain_visit"?: boolean,"schedule_cancellation"?: string | null,"schedule_revision_id"?: string | null,"schedule_state"?: string | null,"service_label_id"?: string | null,"sq_ft"?: number | null,"status"?: string,"time_override"?: boolean,"updated_at"?: string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_agreement_id_fkey"
      columns: ["agreement_id"]
isOneToOne: false
      referencedRelation: "recurring_agreements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_agreement_identity_fk"
      columns: ["agreement_id","customer_id","property_id"]
isOneToOne: false
      referencedRelation: "recurring_agreements"
      referencedColumns: ["id","customer_id","property_id"]
    },{
      foreignKeyName: "bookings_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_extra_for_agreement_id_fkey"
      columns: ["extra_for_agreement_id"]
isOneToOne: false
      referencedRelation: "recurring_agreements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_property_customer_fk"
      columns: ["property_id","customer_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","customer_id"]
    },{
      foreignKeyName: "bookings_schedule_revision_fk"
      columns: ["schedule_revision_id","agreement_id"]
isOneToOne: false
      referencedRelation: "agreement_schedule_revisions"
      referencedColumns: ["id","agreement_id"]
    },{
      foreignKeyName: "bookings_service_label_id_fkey"
      columns: ["service_label_id"]
isOneToOne: false
      referencedRelation: "service_labels"
      referencedColumns: ["id"]
    }
                  ]
                },"card_charges": {
                  Row: {
                    "amount": number,"booking_id": string,"card_id": string,"created_at": string,"failure": string | null,"id": string,"payment_id": string | null,"payment_intent_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"booking_id": string,"card_id": string,"created_at"?: string,"failure"?: string | null,"id": string,"payment_id"?: string | null,"payment_intent_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"booking_id"?: string,"card_id"?: string,"created_at"?: string,"failure"?: string | null,"id"?: string,"payment_id"?: string | null,"payment_intent_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_charges_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "card_charges_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "customer_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "card_charges_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "job_payments"
      referencedColumns: ["id"]
    }
                  ]
                },"card_setup_links": {
                  Row: {
                    "created_at": string,"customer_id": string,"emailed_at": string | null,"emailed_to": string | null,"id": string,"saved_at": string | null,"status": string,"stripe_customer_id": string | null,"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"emailed_at"?: string | null,"emailed_to"?: string | null,"id"?: string,"saved_at"?: string | null,"status"?: string,"stripe_customer_id"?: string | null,"token": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"emailed_at"?: string | null,"emailed_to"?: string | null,"id"?: string,"saved_at"?: string | null,"status"?: string,"stripe_customer_id"?: string | null,"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_setup_links_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"crm_intro_grants": {
                  Row: {
                    "allocated_booking_id": string,"consumed_on": string | null,"customer_id": string,"first_items": NonNullable<Json>,"replaced_by_booking_id": string | null,"source_booking_id": string,"standard_items": NonNullable<Json>,"standard_price_override": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "allocated_booking_id": string,"consumed_on"?: string | null,"customer_id": string,"first_items": NonNullable<Json>,"replaced_by_booking_id"?: string | null,"source_booking_id": string,"standard_items": NonNullable<Json>,"standard_price_override": boolean
                  }
                  Update: {
                    "allocated_booking_id"?: string,"consumed_on"?: string | null,"customer_id"?: string,"first_items"?: NonNullable<Json>,"replaced_by_booking_id"?: string | null,"source_booking_id"?: string,"standard_items"?: NonNullable<Json>,"standard_price_override"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "crm_intro_grants_allocated_booking_id_fkey"
      columns: ["allocated_booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crm_intro_grants_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: true
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crm_intro_grants_replaced_by_booking_id_fkey"
      columns: ["replaced_by_booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crm_intro_grants_source_booking_id_fkey"
      columns: ["source_booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"crm_operations": {
                  Row: {
                    "action": string,"created_at": string,"id": string,"request": NonNullable<Json>,"result": NonNullable<Json>,"target_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"id": string,"request": NonNullable<Json>,"result": NonNullable<Json>,"target_id": string
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"id"?: string,"request"?: NonNullable<Json>,"result"?: NonNullable<Json>,"target_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_cards": {
                  Row: {
                    "brand": string | null,"customer_id": string,"exp_month": number | null,"exp_year": number | null,"id": string,"last4": string | null,"payment_method_id": string,"removed_at": string | null,"saved_at": string,"setup_link_id": string | null,"stripe_customer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "brand"?: string | null,"customer_id": string,"exp_month"?: number | null,"exp_year"?: number | null,"id"?: string,"last4"?: string | null,"payment_method_id": string,"removed_at"?: string | null,"saved_at"?: string,"setup_link_id"?: string | null,"stripe_customer_id": string
                  }
                  Update: {
                    "brand"?: string | null,"customer_id"?: string,"exp_month"?: number | null,"exp_year"?: number | null,"id"?: string,"last4"?: string | null,"payment_method_id"?: string,"removed_at"?: string | null,"saved_at"?: string,"setup_link_id"?: string | null,"stripe_customer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_cards_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_cards_setup_link_id_fkey"
      columns: ["setup_link_id"]
isOneToOne: false
      referencedRelation: "card_setup_links"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"email": string | null,"id": string,"name": string | null,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"extra_charges": {
                  Row: {
                    "amount": number,"charged_on": string,"client_name": string,"created_at": string,"description": string,"id": string,"payment_method": string | null,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"charged_on"?: string,"client_name": string,"created_at"?: string,"description": string,"id"?: string,"payment_method"?: string | null,"phone"?: string | null
                  }
                  Update: {
                    "amount"?: number,"charged_on"?: string,"client_name"?: string,"created_at"?: string,"description"?: string,"id"?: string,"payment_method"?: string | null,"phone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"intake_events": {
                  Row: {
                    "alert_version": number,"booking_id": string | null,"created_at": string,"id": string,"lead_id": string,"payload_hash": string,"source": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_version"?: number,"booking_id"?: string | null,"created_at"?: string,"id"?: string,"lead_id": string,"payload_hash": string,"source": string,"submission_id": string
                  }
                  Update: {
                    "alert_version"?: number,"booking_id"?: string | null,"created_at"?: string,"id"?: string,"lead_id"?: string,"payload_hash"?: string,"source"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "intake_events_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "intake_events_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"job_items": {
                  Row: {
                    "amount": number,"booking_id": string,"created_at": string,"description": string,"id": string,"kind": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"booking_id": string,"created_at"?: string,"description": string,"id"?: string,"kind": string
                  }
                  Update: {
                    "amount"?: number,"booking_id"?: string,"created_at"?: string,"description"?: string,"id"?: string,"kind"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_items_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"job_payments": {
                  Row: {
                    "amount": number,"booking_id": string,"created_at": string,"currency": string,"id": string,"method": string,"operation_id": string,"paid_on": string,"provenance": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"booking_id": string,"created_at"?: string,"currency"?: string,"id"?: string,"method": string,"operation_id": string,"paid_on": string,"provenance": string
                  }
                  Update: {
                    "amount"?: number,"booking_id"?: string,"created_at"?: string,"currency"?: string,"id"?: string,"method"?: string,"operation_id"?: string,"paid_on"?: string,"provenance"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_payments_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"lead_activities": {
                  Row: {
                    "actor_email": string | null,"body": string | null,"data": Json | null,"id": string,"kind": string,"lead_id": string,"occurred_at": string,"operation_id": string | null,"outcome": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_email"?: string | null,"body"?: string | null,"data"?: Json | null,"id"?: string,"kind": string,"lead_id": string,"occurred_at"?: string,"operation_id"?: string | null,"outcome"?: string | null
                  }
                  Update: {
                    "actor_email"?: string | null,"body"?: string | null,"data"?: Json | null,"id"?: string,"kind"?: string,"lead_id"?: string,"occurred_at"?: string,"operation_id"?: string | null,"outcome"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_activities_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"lead_calls": {
                  Row: {
                    "answered_at": string | null,"call_sid": string | null,"caller_id": string | null,"created_at": string,"digits": string | null,"duration_seconds": number | null,"ended_at": string | null,"error_code": string | null,"event_id": string | null,"id": string,"lead_id": string,"leg": string,"parent_call_sid": string | null,"recording_duration_seconds": number | null,"recording_sid": string | null,"result": string | null,"staff_name": string | null,"staff_phone": string,"status": string,"to_phone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string | null,"call_sid"?: string | null,"caller_id"?: string | null,"created_at"?: string,"digits"?: string | null,"duration_seconds"?: number | null,"ended_at"?: string | null,"error_code"?: string | null,"event_id"?: string | null,"id"?: string,"lead_id": string,"leg": string,"parent_call_sid"?: string | null,"recording_duration_seconds"?: number | null,"recording_sid"?: string | null,"result"?: string | null,"staff_name"?: string | null,"staff_phone": string,"status"?: string,"to_phone": string,"updated_at"?: string
                  }
                  Update: {
                    "answered_at"?: string | null,"call_sid"?: string | null,"caller_id"?: string | null,"created_at"?: string,"digits"?: string | null,"duration_seconds"?: number | null,"ended_at"?: string | null,"error_code"?: string | null,"event_id"?: string | null,"id"?: string,"lead_id"?: string,"leg"?: string,"parent_call_sid"?: string | null,"recording_duration_seconds"?: number | null,"recording_sid"?: string | null,"result"?: string | null,"staff_name"?: string | null,"staff_phone"?: string,"status"?: string,"to_phone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_calls_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "intake_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lead_calls_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "accepted_quote_snapshot": Json | null,"address": string | null,"answers": NonNullable<Json>,"attribution": NonNullable<Json>,"board_column": string,"board_moved_at": string | null,"call_attempts": number,"call_log_reminded_at": string | null,"check_back_on": string | null,"closed_reason": string | null,"consent": boolean,"consent_text": string | null,"consent_version": string | null,"consented_at": string | null,"contact_outcome": string | null,"created_at": string,"customer_canceled_at": string | null,"customer_dial_call_sid": string | null,"customer_id": string | null,"email": string | null,"estimated_value": number | null,"external_submission_id": string | null,"first_visit_on": string | null,"follow_up_at": string | null,"form_version": string | null,"frequency": string | null,"gbraid": string | null,"gclid": string | null,"google_ad_id": string | null,"google_adgroup_id": string | null,"google_campaign_id": string | null,"id": string,"lawn_tracing": Json | null,"map_screenshot_url": string | null,"name": string | null,"needs_call_log_at": string | null,"not_taken_at": string | null,"phone": string,"phone_frequency": string | null,"phone_price_at": string | null,"phone_price_cents": number | null,"property_id": string | null,"pushover_receipt": string | null,"quote_accepted_at": string | null,"quote_confirmed_at": string | null,"quote_draft": Json | null,"quote_emailed_at": string | null,"quote_saved_at": string | null,"quote_status": string,"quoted_reason": string | null,"score": number | null,"services": NonNullable<Json>,"short_code": string,"source": string,"sq_ft": number | null,"stage": string,"taken_at": string | null,"taken_by": string | null,"taken_by_phone": string | null,"timing": string | null,"updated_at": string,"utm_campaign": string | null,"utm_content": string | null,"utm_medium": string | null,"utm_source": string | null,"utm_term": string | null,"wbraid": string | null,"website_first_visit_cents": number | null,"website_frequency": string | null,"website_price_at": string | null,"website_price_cents": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_quote_snapshot"?: Json | null,"address"?: string | null,"answers"?: NonNullable<Json>,"attribution"?: NonNullable<Json>,"board_column"?: string,"board_moved_at"?: string | null,"call_attempts"?: number,"call_log_reminded_at"?: string | null,"check_back_on"?: string | null,"closed_reason"?: string | null,"consent"?: boolean,"consent_text"?: string | null,"consent_version"?: string | null,"consented_at"?: string | null,"contact_outcome"?: string | null,"created_at"?: string,"customer_canceled_at"?: string | null,"customer_dial_call_sid"?: string | null,"customer_id"?: string | null,"email"?: string | null,"estimated_value"?: number | null,"external_submission_id"?: string | null,"first_visit_on"?: string | null,"follow_up_at"?: string | null,"form_version"?: string | null,"frequency"?: string | null,"gbraid"?: string | null,"gclid"?: string | null,"google_ad_id"?: string | null,"google_adgroup_id"?: string | null,"google_campaign_id"?: string | null,"id"?: string,"lawn_tracing"?: Json | null,"map_screenshot_url"?: string | null,"name"?: string | null,"needs_call_log_at"?: string | null,"not_taken_at"?: string | null,"phone": string,"phone_frequency"?: string | null,"phone_price_at"?: string | null,"phone_price_cents"?: number | null,"property_id"?: string | null,"pushover_receipt"?: string | null,"quote_accepted_at"?: string | null,"quote_confirmed_at"?: string | null,"quote_draft"?: Json | null,"quote_emailed_at"?: string | null,"quote_saved_at"?: string | null,"quote_status"?: string,"quoted_reason"?: string | null,"score"?: number | null,"services"?: NonNullable<Json>,"short_code": string,"source"?: string,"sq_ft"?: number | null,"stage"?: string,"taken_at"?: string | null,"taken_by"?: string | null,"taken_by_phone"?: string | null,"timing"?: string | null,"updated_at"?: string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null,"website_first_visit_cents"?: number | null,"website_frequency"?: string | null,"website_price_at"?: string | null,"website_price_cents"?: number | null
                  }
                  Update: {
                    "accepted_quote_snapshot"?: Json | null,"address"?: string | null,"answers"?: NonNullable<Json>,"attribution"?: NonNullable<Json>,"board_column"?: string,"board_moved_at"?: string | null,"call_attempts"?: number,"call_log_reminded_at"?: string | null,"check_back_on"?: string | null,"closed_reason"?: string | null,"consent"?: boolean,"consent_text"?: string | null,"consent_version"?: string | null,"consented_at"?: string | null,"contact_outcome"?: string | null,"created_at"?: string,"customer_canceled_at"?: string | null,"customer_dial_call_sid"?: string | null,"customer_id"?: string | null,"email"?: string | null,"estimated_value"?: number | null,"external_submission_id"?: string | null,"first_visit_on"?: string | null,"follow_up_at"?: string | null,"form_version"?: string | null,"frequency"?: string | null,"gbraid"?: string | null,"gclid"?: string | null,"google_ad_id"?: string | null,"google_adgroup_id"?: string | null,"google_campaign_id"?: string | null,"id"?: string,"lawn_tracing"?: Json | null,"map_screenshot_url"?: string | null,"name"?: string | null,"needs_call_log_at"?: string | null,"not_taken_at"?: string | null,"phone"?: string,"phone_frequency"?: string | null,"phone_price_at"?: string | null,"phone_price_cents"?: number | null,"property_id"?: string | null,"pushover_receipt"?: string | null,"quote_accepted_at"?: string | null,"quote_confirmed_at"?: string | null,"quote_draft"?: Json | null,"quote_emailed_at"?: string | null,"quote_saved_at"?: string | null,"quote_status"?: string,"quoted_reason"?: string | null,"score"?: number | null,"services"?: NonNullable<Json>,"short_code"?: string,"source"?: string,"sq_ft"?: number | null,"stage"?: string,"taken_at"?: string | null,"taken_by"?: string | null,"taken_by_phone"?: string | null,"timing"?: string | null,"updated_at"?: string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null,"website_first_visit_cents"?: number | null,"website_frequency"?: string | null,"website_price_at"?: string | null,"website_price_cents"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_property_customer_fk"
      columns: ["property_id","customer_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","customer_id"]
    }
                  ]
                },"properties": {
                  Row: {
                    "address": string,"created_at": string,"customer_id": string,"id": string,"latitude": number | null,"longitude": number | null,"measured_at": string | null,"measurement_context": Json | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"created_at"?: string,"customer_id": string,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"measured_at"?: string | null,"measurement_context"?: Json | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"created_at"?: string,"customer_id"?: string,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"measured_at"?: string | null,"measurement_context"?: Json | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "properties_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"quotes": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"phone": string,"postcode": string,"yard_size": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"phone": string,"postcode": string,"yard_size": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"phone"?: string,"postcode"?: string,"yard_size"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recurring_agreements": {
                  Row: {
                    "anchor_on": string,"created_at": string,"customer_id": string,"end_on": string | null,"generated_through": string | null,"generation_starts_on": string | null,"id": string,"interval_count": number,"interval_unit": string,"intro_source_booking_id": string | null,"items_template": NonNullable<Json>,"next_on": string,"paused_on": string | null,"price_per_visit": number | null,"property_id": string,"schedule_review_reason": string | null,"schedule_source_booking_id": string | null,"service_label_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anchor_on": string,"created_at"?: string,"customer_id": string,"end_on"?: string | null,"generated_through"?: string | null,"generation_starts_on"?: string | null,"id"?: string,"interval_count": number,"interval_unit": string,"intro_source_booking_id"?: string | null,"items_template"?: NonNullable<Json>,"next_on": string,"paused_on"?: string | null,"price_per_visit"?: number | null,"property_id": string,"schedule_review_reason"?: string | null,"schedule_source_booking_id"?: string | null,"service_label_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "anchor_on"?: string,"created_at"?: string,"customer_id"?: string,"end_on"?: string | null,"generated_through"?: string | null,"generation_starts_on"?: string | null,"id"?: string,"interval_count"?: number,"interval_unit"?: string,"intro_source_booking_id"?: string | null,"items_template"?: NonNullable<Json>,"next_on"?: string,"paused_on"?: string | null,"price_per_visit"?: number | null,"property_id"?: string,"schedule_review_reason"?: string | null,"schedule_source_booking_id"?: string | null,"service_label_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agreements_property_customer_fk"
      columns: ["property_id","customer_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","customer_id"]
    },{
      foreignKeyName: "recurring_agreements_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recurring_agreements_intro_source_booking_id_fkey"
      columns: ["intro_source_booking_id"]
isOneToOne: false
      referencedRelation: "crm_intro_grants"
      referencedColumns: ["source_booking_id"]
    },{
      foreignKeyName: "recurring_agreements_schedule_source_booking_id_fkey"
      columns: ["schedule_source_booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recurring_agreements_service_label_id_fkey"
      columns: ["service_label_id"]
isOneToOne: false
      referencedRelation: "service_labels"
      referencedColumns: ["id"]
    }
                  ]
                },"sent_offers": {
                  Row: {
                    "accepted_booking_id": string | null,"channel": string,"created_at": string,"id": string,"lead_id": string,"message": NonNullable<Json>,"provider_id": string | null,"recipient": string,"replaced_by": string | null,"replaces_id": string | null,"sent_at": string | null,"state": string,"terms": NonNullable<Json>,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_booking_id"?: string | null,"channel"?: string,"created_at"?: string,"id": string,"lead_id": string,"message": NonNullable<Json>,"provider_id"?: string | null,"recipient": string,"replaced_by"?: string | null,"replaces_id"?: string | null,"sent_at"?: string | null,"state"?: string,"terms": NonNullable<Json>,"version": number
                  }
                  Update: {
                    "accepted_booking_id"?: string | null,"channel"?: string,"created_at"?: string,"id"?: string,"lead_id"?: string,"message"?: NonNullable<Json>,"provider_id"?: string | null,"recipient"?: string,"replaced_by"?: string | null,"replaces_id"?: string | null,"sent_at"?: string | null,"state"?: string,"terms"?: NonNullable<Json>,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "sent_offers_accepted_booking_id_fkey"
      columns: ["accepted_booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sent_offers_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sent_offers_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "sent_offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sent_offers_replaces_id_fkey"
      columns: ["replaces_id"]
isOneToOne: false
      referencedRelation: "sent_offers"
      referencedColumns: ["id"]
    }
                  ]
                },"service_labels": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"retired_at": string | null,"semantic_key": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"retired_at"?: string | null,"semantic_key"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"retired_at"?: string | null,"semantic_key"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff_alerts": {
                  Row: {
                    "attempts": number,"channel": string,"error_code": string | null,"event_id": string,"id": string,"provider_sid": string | null,"provider_status": string | null,"recipient": string,"state": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"channel"?: string,"error_code"?: string | null,"event_id": string,"id"?: string,"provider_sid"?: string | null,"provider_status"?: string | null,"recipient"?: string,"state"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"channel"?: string,"error_code"?: string | null,"event_id"?: string,"id"?: string,"provider_sid"?: string | null,"provider_status"?: string | null,"recipient"?: string,"state"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_alerts_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "intake_events"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_texts": {
                  Row: {
                    "attempts": number,"body": string,"created_at": string,"dedupe_key": string,"error_code": string | null,"event_id": string | null,"has_media": boolean,"id": string,"kind": string,"lead_id": string,"provider_sid": string | null,"provider_status": string | null,"recipient": string,"state": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"body"?: string,"created_at"?: string,"dedupe_key": string,"error_code"?: string | null,"event_id"?: string | null,"has_media"?: boolean,"id"?: string,"kind": string,"lead_id": string,"provider_sid"?: string | null,"provider_status"?: string | null,"recipient": string,"state"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"body"?: string,"created_at"?: string,"dedupe_key"?: string,"error_code"?: string | null,"event_id"?: string | null,"has_media"?: boolean,"id"?: string,"kind"?: string,"lead_id"?: string,"provider_sid"?: string | null,"provider_status"?: string | null,"recipient"?: string,"state"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_texts_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "intake_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_texts_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"visit_invoices": {
                  Row: {
                    "amount": number,"booking_id": string,"closed_at": string | null,"created_at": string,"due_on": string,"email": string,"hosted_url": string | null,"id": string,"lines": NonNullable<Json>,"number": string | null,"operation_id": string,"paid_at": string | null,"paid_off_stripe": number | null,"payment_id": string | null,"payment_operation_id": string,"sent_at": string | null,"status": string,"stripe_customer_id": string | null,"stripe_invoice_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"booking_id": string,"closed_at"?: string | null,"created_at"?: string,"due_on": string,"email": string,"hosted_url"?: string | null,"id"?: string,"lines": NonNullable<Json>,"number"?: string | null,"operation_id": string,"paid_at"?: string | null,"paid_off_stripe"?: number | null,"payment_id"?: string | null,"payment_operation_id"?: string,"sent_at"?: string | null,"status"?: string,"stripe_customer_id"?: string | null,"stripe_invoice_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"booking_id"?: string,"closed_at"?: string | null,"created_at"?: string,"due_on"?: string,"email"?: string,"hosted_url"?: string | null,"id"?: string,"lines"?: NonNullable<Json>,"number"?: string | null,"operation_id"?: string,"paid_at"?: string | null,"paid_off_stripe"?: number | null,"payment_id"?: string | null,"payment_operation_id"?: string,"sent_at"?: string | null,"status"?: string,"stripe_customer_id"?: string | null,"stripe_invoice_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visit_invoices_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_invoices_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "job_payments"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "complete_job":
{ Args: { "p_booking_id": string,"p_expected_updated_at": string,"p_operation_id": string }; Returns: Json
                           } |
{ Args: { "p_booking_id": string,"p_completed_on": string,"p_expected_updated_at": string,"p_operation_id": string }; Returns: Json
                           } |
{ Args: { "p_booking_id": string,"p_completed_on": string,"p_expected_updated_at": string,"p_intro_review": string,"p_operation_id": string }; Returns: Json
                           } |
{ Args: { "p_booking_id": string,"p_completed_on": string,"p_expected_updated_at": string,"p_intro_review": string,"p_operation_id": string,"p_staff_user_id": string }; Returns: Json
                           },
"completed_job_count":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"create_job_from_quote":
{ Args: { "p_expected_updated_at": string,"p_items": Json,"p_job": Json,"p_lead_id": string,"p_operation_id": string }; Returns: Json
                           },
"crm_accept_sent_offer":
{ Args: { "p_hash": string,"p_lead_id": string,"p_offer_id": string,"p_recipients": (string)[],"p_request": Json }; Returns: Json
                           },
"crm_activate_schedule":
{ Args: { "p_agreement_id": string,"p_legacy"?: boolean,"p_source_id": string }; Returns: undefined
                           },
"crm_agreement_command":
{ Args: { "p_action": string,"p_agreement_id": string,"p_expected_updated_at": string,"p_operation_id": string,"p_payload": Json }; Returns: Json
                           },
"crm_alert_leg_start":
{ Args: { "p_event_id": string,"p_lead_id": string,"p_staff_name": string,"p_staff_phone": string }; Returns: Json
                           },
"crm_alert_leg_status":
{ Args: { "p_call_id": string,"p_call_sid": string,"p_duration": number,"p_status": string }; Returns: Json
                           },
"crm_alert_press":
{ Args: { "p_call_id": string,"p_call_sid": string,"p_caller_id": string,"p_digit": string }; Returns: Json
                           },
"crm_apply_schedule_shift":
{ Args: { "p_booking_id": string,"p_date": string,"p_expected_updated_at": string,"p_operation_id": string,"p_schedule_operation_id": string,"p_staff_user_id": string,"p_time": string }; Returns: Json
                           },
"crm_attach_to_agreement":
{ Args: { "p_agreement_id": string,"p_booking_id": string,"p_expected_updated_at": string,"p_operation_id": string }; Returns: Json
                           },
"crm_calendar_attention":
{ Args: { "p_today"?: string }; Returns: Json
                           },
"crm_calendar_attention_page":
{ Args: { "p_kind"?: string,"p_limit"?: number,"p_offset"?: number,"p_today": string }; Returns: Json
                           },
"crm_calendar_edit_occurrence":
{ Args: { "p_action": string,"p_agreement_id": string,"p_on": string,"p_operation_id": string,"p_payload": Json,"p_revision_id": string }; Returns: Json
                           },
"crm_calendar_entries":
{ Args: { "p_from": string,"p_through": string }; Returns: {
              "address": string,"agreement_id": string,"booking_id": string,"cadence_on": string,"customer_id": string,"job_total": number,"name": string,"property_id": string,"revision_id": string,"service_on": string,"visit_status": string,"visit_time": string
            }[]
                           },
"crm_calendar_projected_items":
{ Args: { "p_agreement_id": string,"p_on": string,"p_revision_id": string }; Returns: Json
                           },
"crm_calendar_save_note":
{ Args: { "p_booking_id": string,"p_expected_updated_at": string,"p_note": string,"p_operation_id": string }; Returns: Json
                           },
"crm_calendar_search_date":
{ Args: { "": Database["public"]['Tables']["bookings"]['Row'] }; Returns: { error: true } & "the function public.crm_calendar_search_date with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                           },
"crm_card_charge_begin":
{ Args: { "p_amount": number,"p_booking_id": string,"p_card_id": string,"p_expected_paid": number,"p_expected_updated_at": string,"p_operation_id": string }; Returns: Json
                           },
"crm_card_charge_sync":
{ Args: { "p_amount_received": number,"p_charge_id": string,"p_failure": string,"p_paid_on": string,"p_payment_intent_id": string,"p_status": string }; Returns: Json
                           },
"crm_card_save":
{ Args: { "p_brand": string,"p_exp_month": number,"p_exp_year": number,"p_last4": string,"p_link_id": string,"p_payment_method_id": string,"p_stripe_customer_id": string }; Returns: Json
                           },
"crm_claim_lead":
{ Args: { "p_call_sid": string,"p_lead_id": string,"p_staff_name": string,"p_staff_phone": string }; Returns: Json
                           },
"crm_confirm_first_visit":
{ Args: { "p_booking_id": string,"p_expected_updated_at": string,"p_lead_version": string,"p_operation_id": string,"p_request": Json }; Returns: Json
                           },
"crm_create_call_job":
{ Args: { "p_items": Json,"p_job": Json,"p_lead_id": string,"p_operation_id": string }; Returns: Json
                           },
"crm_create_customer_job":
{ Args: { "p_customer_id": string,"p_items": Json,"p_job": Json,"p_operation_id": string,"p_property": Json,"p_property_id": string }; Returns: Json
                           },
"crm_finish_customer_leg":
{ Args: { "p_call_sid": string,"p_caller_id": string,"p_duration": number,"p_lead_id": string,"p_parent_call_sid": string,"p_result": string,"p_staff_name": string,"p_staff_phone": string,"p_to_phone": string }; Returns: Json
                           },
"crm_finish_sent_offer":
{ Args: { "p_actor_email": string,"p_lead_id": string,"p_offer_id": string,"p_provider_id": string,"p_state": string }; Returns: Json
                           },
"crm_finish_sent_offer_at":
{ Args: { "p_actor_email": string,"p_lead_id": string,"p_offer_id": string,"p_provider_id": string,"p_state": string,"p_verified_at": string }; Returns: Json
                           },
"crm_first_visit_terms":
{ Args: { "p_booking_id": string }; Returns: Json
                           },
"crm_generate_next_job":
{ Args: { "p_after": string,"p_booking_id": string,"p_force_on"?: string }; Returns: string
                           },
"crm_intro_before_complete":
{ Args: { "p_booking_id": string,"p_completed_on": string,"p_review": string,"p_source": string }; Returns: undefined
                           } |
{ Args: { "p_booking_id": string,"p_completed_on": string,"p_review": string,"p_source": string,"p_staff_user_id": string }; Returns: Json
                           },
"crm_intro_continuation":
{ Args: { "p_customer_id": string }; Returns: {
              "allocated_id": string,"allocated_on": string,"amount": number,"property_id": string,"source_id": string
            }[]
                           },
"crm_intro_current_target":
{ Args: { "p_agreement_id": string,"p_through": string }; Returns: Json
                           },
"crm_intro_customer_eligible":
{ Args: { "p_customer_id": string }; Returns: boolean
                           },
"crm_intro_discounted":
{ Args: { "p_items": Json }; Returns: boolean
                           },
"crm_intro_extra_matches":
{ Args: { "p_booking_id": string,"p_items": Json }; Returns: boolean
                           },
"crm_intro_fixed_price":
{ Args: { "p_booking_id": string }; Returns: boolean
                           },
"crm_intro_for_visit":
{ Args: { "p_booking_id": string }; Returns: string
                           },
"crm_intro_has_phone_match":
{ Args: { "p_phone": string }; Returns: boolean
                           },
"crm_intro_ineligible_customers":
{ Args: { "p_customer_ids": (string)[] }; Returns: string[]
                           },
"crm_intro_lead_eligibility":
{ Args: { "p_lead_id": string }; Returns: string
                           },
"crm_intro_move":
{ Args: { "p_reviewed"?: boolean,"p_source": string,"p_target": string }; Returns: boolean
                           },
"crm_intro_reprice":
{ Args: { "p_booking_id": string,"p_items": Json,"p_price_override": boolean }; Returns: undefined
                           },
"crm_intro_slot_items":
{ Args: { "p_on": string,"p_revision_id": string,"p_standard": Json,"p_target": Json }; Returns: Json
                           },
"crm_intro_sync":
{ Args: { "p_agreement_id": string }; Returns: undefined
                           },
"crm_intro_target":
{ Args: { "p_agreement_id": string,"p_changes": Json,"p_virtual": Json }; Returns: Json
                           },
"crm_invoice_begin":
{ Args: { "p_amount": number,"p_booking_id": string,"p_due_on": string,"p_email": string,"p_expected_paid": number,"p_expected_updated_at": string,"p_lines": Json,"p_operation_id": string }; Returns: Json
                           },
"crm_invoice_sync":
{ Args: { "p_amount_paid": number,"p_hosted_url": string,"p_number": string,"p_paid_off_stripe": number,"p_paid_on": string,"p_status": string,"p_stripe_invoice_id": string }; Returns: Json
                           },
"crm_job_command":
{ Args: { "p_action": string,"p_booking_id": string,"p_expected_updated_at": string,"p_operation_id": string,"p_payload": Json }; Returns: Json
                           },
"crm_legacy_schedule":
{ Args: { "p_anchor": string,"p_count": number,"p_first"?: string,"p_unit": string }; Returns: Json
                           },
"crm_link_job":
{ Args: { "p_booking_id": string,"p_customer": Json,"p_customer_id": string,"p_expected_updated_at": string,"p_operation_id": string,"p_property": Json,"p_property_id": string }; Returns: Json
                           },
"crm_log_call":
{ Args: { "p_actor_email": string,"p_detail": Json,"p_lead_id": string,"p_operation_id": string,"p_outcome": string }; Returns: Json
                           },
"crm_materialize_schedule_visit":
{ Args: { "p_agreement_id": string,"p_on": string,"p_revision_id": string }; Returns: string
                           },
"crm_move_lead":
{ Args: { "p_actor_email": string,"p_column": string,"p_detail": Json,"p_lead_id": string }; Returns: Json
                           },
"crm_next_occurrence":
{ Args: { "p_after": string,"p_anchor": string,"p_count": number,"p_unit": string }; Returns: string
                           },
"crm_operation_reply":
{ Args: { "p_action": string,"p_id": string,"p_request": Json,"p_target": string }; Returns: Json
                           },
"crm_phone_due_reminders":
{ Args: { "p_limit": number }; Returns: {
              "lead_id": string,"needs_call_log_at": string,"taken_by_phone": string
            }[]
                           },
"crm_phone_finish_dial":
{ Args: { "p_alert_call_id": string,"p_dial_call_sid": string,"p_duration": number,"p_parent_call_sid": string,"p_result": string }; Returns: Json
                           },
"crm_phone_recording":
{ Args: { "p_alert_call_id": string,"p_call_sid": string,"p_duration": number,"p_recording_sid": string }; Returns: Json
                           },
"crm_prepare_sent_offer":
{ Args: { "p_lead_id": string,"p_message": Json,"p_offer_id": string,"p_recipient": string,"p_replaces": string,"p_terms": Json,"p_version": string }; Returns: Json
                           },
"crm_reconcile_schedule":
{ Args: { "p_agreement_id": string,"p_today"?: string }; Returns: string
                           },
"crm_reconcile_schedules":
{ Args: { "p_today"?: string }; Returns: number
                           },
"crm_record_booked_call":
{ Args: { "p_actor_email": string,"p_detail": Json,"p_lead_id": string,"p_operation_id": string,"p_terms": Json }; Returns: Json
                           },
"crm_register_intro":
{ Args: { "p_booking_id": string,"p_first": Json,"p_standard": Json }; Returns: undefined
                           },
"crm_replace_job_items":
{ Args: { "p_booking_id": string,"p_expected_updated_at": string,"p_items": Json,"p_operation_id": string }; Returns: Json
                           },
"crm_review_expired_sent_offer":
{ Args: { "p_actor_email": string,"p_evidence": string,"p_lead_id": string,"p_offer_id": string,"p_operation_id": string,"p_provider_id": string,"p_sent_at": string }; Returns: Json
                           },
"crm_review_schedule_shift":
{ Args: { "p_agreement_id": string,"p_operation_id"?: string,"p_preview"?: string,"p_request": Json,"p_staff_user_id": string }; Returns: Json
                           },
"crm_save_service_label":
{ Args: { "p_expected_updated_at": string,"p_id": string,"p_name": string,"p_operation_id": string,"p_retire": boolean,"p_staff_user_id": string }; Returns: Json
                           },
"crm_schedule_dates":
{ Args: { "p_definition": Json,"p_from": string,"p_through": string }; Returns: string[]
                           },
"crm_schedule_first_move_conflict":
{ Args: { "p_agreement_id": string,"p_from": string,"p_through"?: string }; Returns: string
                           },
"crm_schedule_first_projected_slot":
{ Args: { "p_agreement_id": string,"p_from": string,"p_through": string }; Returns: {
              "items": Json,"revision_id": string,"service_on": string
            }[]
                           },
"crm_schedule_has_actual_visit":
{ Args: { "p_agreement_id": string,"p_ignore_id"?: string,"p_on": string }; Returns: boolean
                           },
"crm_schedule_next_dates":
{ Args: { "p_agreement_ids": (string)[],"p_today": string }; Returns: {
              "agreement_id": string,"next_on": string
            }[]
                           },
"crm_schedule_slots":
{ Args: { "p_agreement_id": string,"p_from": string,"p_through": string }; Returns: {
              "cadence_on": string,"revision_id": string
            }[]
                           },
"crm_service_arrival":
{ Args: { "p_on": string,"p_time": string }; Returns: string
                           },
"crm_service_create":
{ Args: { "p_customer_id": string,"p_operation_id"?: string,"p_preview"?: string,"p_request": Json,"p_staff_user_id": string }; Returns: Json
                           },
"crm_service_edit":
{ Args: { "p_agreement_id": string,"p_expected_updated_at": string,"p_operation_id"?: string,"p_preview"?: string,"p_request": Json,"p_staff_user_id": string }; Returns: Json
                           },
"crm_service_edit_base":
{ Args: { "p_agreement_id": string,"p_expected_updated_at": string,"p_operation_id"?: string,"p_preview"?: string,"p_request": Json,"p_staff_user_id": string }; Returns: Json
                           },
"crm_shift_agreement":
{ Args: { "p_booking_id": string,"p_date": string,"p_expected_updated_at": string,"p_operation_id": string,"p_time": string }; Returns: Json
                           },
"crm_shift_schedule_definition":
{ Args: { "p_agreement_id": string,"p_date": string,"p_slot": string }; Returns: Json
                           },
"crm_shift_schedule_rows":
{ Args: { "p_agreement_id": string,"p_booking_id": string,"p_date": string,"p_definition": Json,"p_slot": string,"p_today": string }; Returns: {
              "booking_id": string,"slot": string,"target": string
            }[]
                           },
"crm_short_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"crm_staff_quote_request":
{ Args: { "p_actor_email": string,"p_expected_updated_at": string,"p_lead_id": string,"p_operation_id": string,"p_terms": Json }; Returns: Json
                           },
"crm_start_agreement":
{ Args: { "p_booking_id": string,"p_config": Json,"p_expected_updated_at": string,"p_operation_id": string }; Returns: Json
                           },
"crm_validate_items":
{ Args: { "p_items": Json }; Returns: number
                           },
"crm_validate_schedule":
{ Args: { "p_definition": Json }; Returns: boolean
                           },
"crm_visit_items_match":
{ Args: { "p_booking_id": string,"p_items": Json }; Returns: boolean
                           },
"crm_website_booking_terms":
{ Args: { "p_booking": Json }; Returns: Json
                           },
"crm_write_schedule_revision":
{ Args: { "p_agreement_id": string,"p_definition": Json,"p_from": string,"p_items": Json,"p_time": string }; Returns: string
                           },
"record_intake":
{ Args: { "p_booking"?: Json,"p_existing_lead"?: string,"p_hash": string,"p_lead": Json,"p_source": string,"p_submission": string }; Returns: Json
                           },
"record_intake_v2":
{ Args: { "p_booking": Json,"p_existing_lead": string,"p_hash": string,"p_lead": Json,"p_recipients": (string)[],"p_source": string,"p_submission": string }; Returns: Json
                           },
"record_intake_v3":
{ Args: { "p_booking": Json,"p_existing_lead": string,"p_hash": string,"p_lead": Json,"p_recipients": (string)[],"p_source": string,"p_submission": string }; Returns: Json
                           },
"record_job_payment":
{ Args: { "p_amount": number,"p_booking_id": string,"p_method": string,"p_operation_id": string,"p_paid_on": string,"p_provenance": string }; Returns: string
                           },
"update_lead_workflow":
{ Args: { "p_activity": Json,"p_actor_email": string,"p_expected_updated_at": string,"p_lead_id": string,"p_patch": Json }; Returns: Json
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
