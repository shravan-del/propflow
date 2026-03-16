import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-04-10',
})

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('session_id')

  if (!sessionId) {
    return NextResponse.json({ error: 'session_id is required' }, { status: 400 })
  }

  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['customer'],
    })
  } catch (err) {
    console.error('[onboard/confirm] Stripe retrieve error:', err)
    return NextResponse.json({ error: 'Failed to retrieve session from Stripe.' }, { status: 500 })
  }

  const email =
    session.customer_email ??
    session.customer_details?.email ??
    (session.customer && typeof session.customer !== 'string'
      ? session.customer.email
      : null)

  if (!email) {
    return NextResponse.json({ error: 'Could not determine email from session.' }, { status: 400 })
  }

  const db = supabaseAdmin()

  const { data: client, error } = await db
    .from('clients')
    .select('api_key, full_name, business_name, status')
    .eq('email', email)
    .maybeSingle()

  if (error) {
    console.error('[onboard/confirm] Supabase error:', error)
    return NextResponse.json({ error: 'Database error.' }, { status: 500 })
  }

  if (!client) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 404 })
  }

  return NextResponse.json({
    api_key: client.api_key,
    full_name: client.full_name,
    business_name: client.business_name,
    status: client.status,
  })
}
