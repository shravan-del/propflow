import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateFollowUpEmail } from '@/lib/anthropic'
import { sendEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  // Validate required fields
  const b = body as Record<string, unknown>

  if (!b.api_key || typeof b.api_key !== 'string') {
    return NextResponse.json({ error: 'api_key is required' }, { status: 400 })
  }

  const lead = b.lead as Record<string, unknown> | undefined
  if (!lead || typeof lead !== 'object') {
    return NextResponse.json({ error: 'lead object is required' }, { status: 400 })
  }

  if (!lead.name || typeof lead.name !== 'string') {
    return NextResponse.json({ error: 'lead.name is required' }, { status: 400 })
  }
  if (!lead.email || typeof lead.email !== 'string') {
    return NextResponse.json({ error: 'lead.email is required' }, { status: 400 })
  }
  if (!lead.property_address || typeof lead.property_address !== 'string') {
    return NextResponse.json({ error: 'lead.property_address is required' }, { status: 400 })
  }

  const db = supabaseAdmin()

  // Look up client by api_key
  const { data: client, error: clientError } = await db
    .from('clients')
    .select('*')
    .eq('api_key', b.api_key)
    .maybeSingle()

  if (clientError) {
    console.error('[lead] Supabase client lookup error:', clientError)
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }

  if (!client) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
  }

  if (client.status !== 'active') {
    return NextResponse.json(
      { error: 'Account is not active. Please check your subscription status.' },
      { status: 403 }
    )
  }

  // Duplicate check: same email + client_id in last 24 hours
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { data: existingLead } = await db
    .from('leads')
    .select('id')
    .eq('client_id', client.id)
    .eq('email', lead.email as string)
    .gte('created_at', oneDayAgo)
    .maybeSingle()

  if (existingLead) {
    return NextResponse.json({ skipped: true, reason: 'duplicate' }, { status: 200 })
  }

  // Insert lead
  const { data: newLead, error: leadInsertError } = await db
    .from('leads')
    .insert({
      client_id: client.id,
      name: lead.name as string,
      email: lead.email as string,
      phone: (lead.phone as string | undefined) ?? null,
      property_address: lead.property_address as string,
      property_price: (lead.property_price as number | undefined) ?? null,
      message: (lead.message as string | undefined) ?? null,
      source: (lead.source as string | undefined) ?? 'webhook',
      sequence_step: 1,
      replied: false,
    })
    .select()
    .single()

  if (leadInsertError || !newLead) {
    console.error('[lead] Lead insert error:', leadInsertError)
    return NextResponse.json({ error: 'Failed to save lead' }, { status: 500 })
  }

  // Generate AI email
  let emailContent: Awaited<ReturnType<typeof generateFollowUpEmail>>
  try {
    emailContent = await generateFollowUpEmail({
      agentName: client.full_name,
      agentBusiness: client.business_name,
      agentCity: client.city,
      toneDescription: client.tone_description,
      leadName: lead.name as string,
      propertyAddress: lead.property_address as string,
      propertyPrice: (lead.property_price as number | null) ?? null,
      leadMessage: (lead.message as string | null) ?? null,
      sequenceStep: 1,
      followUpContext: null,
    })
  } catch (err) {
    console.error('[lead] AI generation error:', err)
    return NextResponse.json({ error: 'Failed to generate email content' }, { status: 500 })
  }

  // Send email
  let emailResult: { id: string }
  try {
    emailResult = await sendEmail({
      to: lead.email as string,
      replyTo: client.email,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    })
  } catch (err) {
    console.error('[lead] Email send error:', err)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }

  // Log email
  const { error: logError } = await db.from('email_logs').insert({
    client_id: client.id,
    lead_id: newLead.id,
    to_email: lead.email as string,
    subject: emailContent.subject,
    resend_id: emailResult.id,
    step: 1,
  })

  if (logError) {
    console.error('[lead] Email log insert error:', logError)
    // Non-fatal — email was sent, just logging failed
  }

  // Update lead with context and last_sent_at
  const { error: leadUpdateError } = await db
    .from('leads')
    .update({
      last_sent_at: new Date().toISOString(),
      follow_up_context: emailContent.followUpContext,
      sequence_step: 1,
    })
    .eq('id', newLead.id)

  if (leadUpdateError) {
    console.error('[lead] Lead update error:', leadUpdateError)
    // Non-fatal — email was sent
  }

  return NextResponse.json({
    success: true,
    lead_id: newLead.id,
    email_sent: true,
  })
}
