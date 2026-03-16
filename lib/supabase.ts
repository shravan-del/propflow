import { createClient } from '@supabase/supabase-js'

export type Client = {
  id: string
  email: string
  full_name: string
  business_name: string
  city: string
  tone_description: string
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  api_key: string
  status: 'pending' | 'active' | 'cancelled'
  setup_paid: boolean
  created_at: string
}

export type Lead = {
  id: string
  client_id: string
  name: string
  email: string
  phone: string | null
  property_address: string
  property_price: number | null
  message: string | null
  source: string
  follow_up_context: string | null
  sequence_step: number
  last_sent_at: string | null
  replied: boolean
  created_at: string
}

export type EmailLog = {
  id: string
  client_id: string
  lead_id: string | null
  to_email: string
  subject: string
  resend_id: string | null
  step: number
  created_at: string
}

// Anon client for any client-side use
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Service role client for all API routes — never expose to client
export function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
