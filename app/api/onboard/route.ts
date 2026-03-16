import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-04-10',
})

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://propflow.ai'

const schema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  business_name: z.string().min(2),
  city: z.string().min(2),
  tone_description: z.string().min(20),
})

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const firstError = parsed.error.errors[0]
    return NextResponse.json(
      { error: `Validation error: ${firstError.path.join('.')} — ${firstError.message}` },
      { status: 400 }
    )
  }

  const { full_name, email, phone, business_name, city, tone_description } = parsed.data

  const db = supabaseAdmin()

  // Check for existing client
  const { data: existing } = await db
    .from('clients')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  if (existing) {
    return NextResponse.json(
      { error: 'An account with this email already exists. Try signing in.' },
      { status: 409 }
    )
  }

  let stripeCustomer: Stripe.Customer
  try {
    stripeCustomer = await stripe.customers.create({
      name: full_name,
      email,
      phone,
      metadata: { business_name, city },
    })
  } catch (err) {
    console.error('[onboard] Stripe customer create error:', err)
    return NextResponse.json({ error: 'Failed to create payment account.' }, { status: 500 })
  }

  let checkoutSession: Stripe.Checkout.Session
  try {
    checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomer.id,
      mode: 'subscription',
      line_items: [
        {
          price: process.env.STRIPE_PRICE_MONTHLY!,
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: 30,
        metadata: { client_email: email },
        add_invoice_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'PropFlow Setup Fee',
              },
              unit_amount: 19700,
            },
          },
        ],
      },
      success_url: `${APP_URL}/onboard/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/onboard`,
      metadata: { client_email: email },
    })
  } catch (err) {
    console.error('[onboard] Stripe checkout session error:', err)
    // Clean up customer on failure
    try {
      await stripe.customers.del(stripeCustomer.id)
    } catch {
      // ignore cleanup error
    }
    return NextResponse.json({ error: 'Failed to create checkout session.' }, { status: 500 })
  }

  // Insert client into Supabase
  const { error: insertError } = await db.from('clients').insert({
    email,
    full_name,
    business_name,
    city,
    tone_description,
    stripe_customer_id: stripeCustomer.id,
    status: 'pending',
    setup_paid: false,
  })

  if (insertError) {
    console.error('[onboard] Supabase insert error:', insertError)
    // Best effort cleanup
    try {
      await stripe.customers.del(stripeCustomer.id)
    } catch {
      // ignore
    }
    return NextResponse.json({ error: 'Failed to create account. Please try again.' }, { status: 500 })
  }

  return NextResponse.json({ checkoutUrl: checkoutSession.url })
}
