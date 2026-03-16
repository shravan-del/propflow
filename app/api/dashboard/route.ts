import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

function getApiKey(req: NextRequest): string | null {
  return req.headers.get('x-api-key')
}

export async function GET(req: NextRequest) {
  const apiKey = getApiKey(req)
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing x-api-key header' }, { status: 401 })
  }

  const db = supabaseAdmin()

  const { data: client, error: clientError } = await db
    .from('clients')
    .select('*')
    .eq('api_key', apiKey)
    .maybeSingle()

  if (clientError) {
    console.error('[dashboard] Supabase client lookup error:', clientError)
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }

  if (!client) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  // Fetch stats in parallel
  const [leadsRes, emailsRes, activeRes, repliesRes, recentEmailsRes, activeSeqRes] =
    await Promise.all([
      // leads_received: leads created in last 7 days
      db
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .gte('created_at', sevenDaysAgo),

      // emails_sent: email_logs in last 7 days
      db
        .from('email_logs')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .gte('created_at', sevenDaysAgo),

      // sequences_active: replied=false and sequence_step < 5
      db
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .eq('replied', false)
        .lt('sequence_step', 5),

      // replies_detected: replied=true in last 7 days
      db
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .eq('replied', true)
        .gte('created_at', sevenDaysAgo),

      // recent emails: last 20
      db
        .from('email_logs')
        .select('*')
        .eq('client_id', client.id)
        .order('created_at', { ascending: false })
        .limit(20),

      // active sequences
      db
        .from('leads')
        .select('*')
        .eq('client_id', client.id)
        .eq('replied', false)
        .lt('sequence_step', 5)
        .order('created_at', { ascending: false }),
    ])

  return NextResponse.json({
    client,
    stats: {
      leads_received: leadsRes.count ?? 0,
      emails_sent: emailsRes.count ?? 0,
      sequences_active: activeRes.count ?? 0,
      replies_detected: repliesRes.count ?? 0,
    },
    recent_emails: recentEmailsRes.data ?? [],
    active_sequences: activeSeqRes.data ?? [],
  })
}

export async function PATCH(req: NextRequest) {
  const apiKey = getApiKey(req)
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing x-api-key header' }, { status: 401 })
  }

  const db = supabaseAdmin()

  const { data: client, error: clientError } = await db
    .from('clients')
    .select('id')
    .eq('api_key', apiKey)
    .maybeSingle()

  if (clientError || !client) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
  }

  let body: { lead_id?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!body.lead_id) {
    return NextResponse.json({ error: 'lead_id is required' }, { status: 400 })
  }

  const { error: updateError } = await db
    .from('leads')
    .update({ replied: true })
    .eq('id', body.lead_id)
    .eq('client_id', client.id)

  if (updateError) {
    console.error('[dashboard] Mark replied error:', updateError)
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
