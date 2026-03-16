import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateFollowUpEmail } from '@/lib/anthropic'
import { sendEmail } from '@/lib/email'
import type { Lead, Client } from '@/lib/supabase'

const CRON_SECRET = process.env.CRON_SECRET!

export async function POST(req: NextRequest) {
  // Auth check
  const authHeader = req.headers.get('authorization')
  if (!authHeader || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = supabaseAdmin()

  // Query leads that need follow-up
  // We use a raw filter with OR conditions matching the schedule
  const { data: leads, error: leadsError } = await db
    .from('leads')
    .select('*, clients(*)')
    .eq('replied', false)
    .lt('sequence_step', 5)
    .or(
      [
        `and(sequence_step.eq.1,last_sent_at.lt.${new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()})`,
        `and(sequence_step.eq.2,last_sent_at.lt.${new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()})`,
        `and(sequence_step.eq.3,last_sent_at.lt.${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()})`,
        `and(sequence_step.eq.4,last_sent_at.lt.${new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()})`,
      ].join(',')
    )
    .limit(50)

  if (leadsError) {
    console.error('[followup] Failed to query leads:', leadsError)
    return NextResponse.json({ error: 'Failed to query leads' }, { status: 500 })
  }

  if (!leads || leads.length === 0) {
    return NextResponse.json({ processed: 0, errors: 0 })
  }

  let processed = 0
  let errors = 0

  // Process sequentially to avoid hammering the AI API
  for (const row of leads) {
    const lead = row as Lead & { clients: Client }
    const client = row.clients as Client | null

    if (!client || client.status !== 'active') {
      continue
    }

    try {
      const nextStep = lead.sequence_step + 1

      const emailContent = await generateFollowUpEmail({
        agentName: client.full_name,
        agentBusiness: client.business_name,
        agentCity: client.city,
        toneDescription: client.tone_description,
        leadName: lead.name,
        propertyAddress: lead.property_address,
        propertyPrice: lead.property_price,
        leadMessage: lead.message,
        sequenceStep: nextStep,
        followUpContext: lead.follow_up_context,
      })

      const emailResult = await sendEmail({
        to: lead.email,
        replyTo: client.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      })

      // Log the email
      await db.from('email_logs').insert({
        client_id: client.id,
        lead_id: lead.id,
        to_email: lead.email,
        subject: emailContent.subject,
        resend_id: emailResult.id,
        step: nextStep,
      })

      // Update lead
      await db
        .from('leads')
        .update({
          sequence_step: nextStep,
          last_sent_at: new Date().toISOString(),
        })
        .eq('id', lead.id)

      processed++
    } catch (err) {
      console.error(`[followup] Error processing lead ${lead.id}:`, err)
      errors++
    }
  }

  return NextResponse.json({ processed, errors })
}
