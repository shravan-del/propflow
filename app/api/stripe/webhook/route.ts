import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-04-10',
})

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!

export async function POST(req: NextRequest) {
  // IMPORTANT: must use req.text() before anything else
  const rawBody = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, WEBHOOK_SECRET)
  } catch (err) {
    console.error('[stripe/webhook] Signature verification failed:', err)
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 })
  }

  const db = supabaseAdmin()

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const clientEmail = session.metadata?.client_email

        if (!clientEmail) {
          console.error('[stripe/webhook] No client_email in session metadata', session.id)
          break
        }

        const subscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription?.id ?? null

        const { error } = await db
          .from('clients')
          .update({
            status: 'active',
            setup_paid: true,
            stripe_subscription_id: subscriptionId,
          })
          .eq('email', clientEmail)

        if (error) {
          console.error('[stripe/webhook] checkout.session.completed update error:', error)
        } else {
          console.log('[stripe/webhook] Activated client:', clientEmail)
        }
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription

        const { error } = await db
          .from('clients')
          .update({ status: 'cancelled' })
          .eq('stripe_subscription_id', sub.id)

        if (error) {
          console.error('[stripe/webhook] subscription.deleted update error:', error)
        } else {
          console.log('[stripe/webhook] Cancelled subscription:', sub.id)
        }
        break
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const newStatus = sub.status === 'active' || sub.status === 'trialing' ? 'active' : 'pending'

        const { error } = await db
          .from('clients')
          .update({ status: newStatus })
          .eq('stripe_subscription_id', sub.id)

        if (error) {
          console.error('[stripe/webhook] subscription.updated update error:', error)
        } else {
          console.log('[stripe/webhook] Updated subscription status:', sub.id, '->', newStatus)
        }
        break
      }

      default:
        // Unhandled event — do nothing
        break
    }
  } catch (err) {
    console.error('[stripe/webhook] Handler error for event', event.type, err)
    // Still return 200 so Stripe doesn't retry
  }

  return NextResponse.json({ received: true })
}
