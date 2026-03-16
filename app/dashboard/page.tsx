'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { Client, Lead, EmailLog } from '@/lib/supabase'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://propflow.ai'
const WEBHOOK_URL = `${APP_URL}/api/lead`

const STEP_LABELS: Record<number, string> = {
  1: 'Instant reply',
  2: 'Day 2 follow-up',
  3: 'Day 4 follow-up',
  4: 'Day 7 follow-up',
  5: 'Day 14 follow-up',
}

const STEP_DELAYS_DAYS: Record<number, number> = {
  1: 2,
  2: 4,
  3: 7,
  4: 14,
}

type DashboardData = {
  client: Client
  stats: {
    leads_received: number
    emails_sent: number
    sequences_active: number
    replies_detected: number
  }
  recent_emails: EmailLog[]
  active_sequences: Lead[]
}

function getNextFollowUpDate(lead: Lead): string {
  if (!lead.last_sent_at) return 'Soon'
  const delay = STEP_DELAYS_DAYS[lead.sequence_step] ?? 0
  if (!delay) return 'Complete'
  const date = new Date(lead.last_sent_at)
  date.setDate(date.getDate() + delay)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const el = document.createElement('textarea')
      el.value = value
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={copy}
      className="text-xs text-gray-500 hover:text-gray-900 border border-gray-200 rounded px-2 py-1 transition-colors shrink-0"
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  )
}

// Auth gate component
function AuthGate({ onAuth }: { onAuth: (key: string) => void }) {
  const [key, setKey] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!key.trim()) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/dashboard', {
        headers: { 'x-api-key': key.trim() },
      })
      if (res.status === 401) {
        setError('Invalid API key. Please check and try again.')
        return
      }
      if (!res.ok) {
        setError('Something went wrong. Please try again.')
        return
      }
      onAuth(key.trim())
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-6">
      <div className="max-w-sm w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-1 text-center">PropFlow AI</h1>
        <p className="text-sm text-gray-500 text-center mb-8">Sign in to your dashboard</p>
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
              <input
                className="input"
                type="text"
                placeholder="Paste your API key here"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                autoFocus
              />
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button type="submit" disabled={loading || !key.trim()} className="btn-primary w-full py-2.5">
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          <p className="text-xs text-gray-400 mt-4 text-center">
            Find your API key in your welcome email.
          </p>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)
  const [loadError, setLoadError] = useState('')
  const [revealKey, setRevealKey] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('propflow_key')
    if (stored) setApiKey(stored)
  }, [])

  const fetchDashboard = useCallback(
    async (key: string) => {
      try {
        const res = await fetch('/api/dashboard', {
          headers: { 'x-api-key': key },
        })
        if (res.status === 401) {
          localStorage.removeItem('propflow_key')
          setApiKey(null)
          return
        }
        if (!res.ok) {
          setLoadError('Failed to load dashboard data.')
          return
        }
        const json = await res.json()
        setData(json)
        setLoadError('')
      } catch {
        setLoadError('Network error.')
      }
    },
    []
  )

  // Fetch on auth
  useEffect(() => {
    if (!apiKey) return
    fetchDashboard(apiKey)

    // Poll every 30s
    intervalRef.current = setInterval(() => {
      fetchDashboard(apiKey)
    }, 30000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [apiKey, fetchDashboard])

  function handleAuth(key: string) {
    localStorage.setItem('propflow_key', key)
    setApiKey(key)
  }

  function signOut() {
    localStorage.removeItem('propflow_key')
    setApiKey(null)
    setData(null)
  }

  async function markReplied(leadId: string) {
    if (!apiKey) return
    try {
      await fetch('/api/dashboard', {
        method: 'PATCH',
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ lead_id: leadId }),
      })
      // Refresh data
      fetchDashboard(apiKey)
    } catch {
      // silently fail — user can refresh
    }
  }

  if (!apiKey) {
    return <AuthGate onAuth={handleAuth} />
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        {loadError ? (
          <p className="text-red-600">{loadError}</p>
        ) : (
          <div className="w-6 h-6 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
        )}
      </div>
    )
  }

  const { client, stats, recent_emails, active_sequences } = data
  const firstName = client.full_name.split(' ')[0]

  const statusBadge =
    client.status === 'active' ? (
      <span className="badge-green">Active</span>
    ) : client.status === 'cancelled' ? (
      <span className="badge-gray">Cancelled</span>
    ) : (
      <span className="badge-yellow">Pending</span>
    )

  const samplePayload = JSON.stringify(
    {
      api_key: 'your-key-here',
      lead: {
        name: 'Jane Smith',
        email: 'jane@email.com',
        phone: '555-0100',
        property_address: '123 Oak St, Richmond VA',
        property_price: 425000,
        message: 'Interested in scheduling a viewing',
      },
    },
    null,
    2
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Nav */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <span className="font-bold text-gray-900 text-lg shrink-0">PropFlow AI</span>
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-sm text-gray-600 truncate hidden sm:block">
              {client.business_name}
            </span>
            {statusBadge}
            <button
              onClick={signOut}
              className="text-xs text-gray-500 hover:text-gray-900 transition-colors shrink-0"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Welcome */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">
            Welcome back, {firstName}.
          </h1>
          <p className="text-sm text-gray-500">
            Here&apos;s what your system did this week.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="stat-card">
            <p className="text-xs text-gray-400 mb-1">Leads received</p>
            <p className="text-2xl font-semibold text-gray-900">{stats.leads_received}</p>
          </div>
          <div className="stat-card">
            <p className="text-xs text-gray-400 mb-1">Emails sent</p>
            <p className="text-2xl font-semibold text-gray-900">{stats.emails_sent}</p>
          </div>
          <div className="stat-card">
            <p className="text-xs text-gray-400 mb-1">Sequences active</p>
            <p className="text-2xl font-semibold text-gray-900">{stats.sequences_active}</p>
          </div>
          <div className="stat-card">
            <p className="text-xs text-gray-400 mb-1">Replies detected</p>
            <p className="text-2xl font-semibold text-gray-900">{stats.replies_detected}</p>
          </div>
        </div>

        {/* Webhook info */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            Connect your lead source
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Webhook URL</p>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <code className="text-xs font-mono text-gray-900 flex-1 break-all">
                  {WEBHOOK_URL}
                </code>
                <CopyButton value={WEBHOOK_URL} />
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">API Key</p>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <code className="text-xs font-mono text-gray-900 flex-1 break-all">
                  {revealKey ? client.api_key : '••••••••••••••••••••••••••••••••'}
                </code>
                <button
                  onClick={() => setRevealKey((v) => !v)}
                  className="text-xs text-gray-500 hover:text-gray-900 border border-gray-200 rounded px-2 py-1 transition-colors shrink-0"
                >
                  {revealKey ? 'Hide' : 'Reveal'}
                </button>
                <CopyButton value={client.api_key} />
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Expected payload format</p>
              <pre className="bg-gray-50 rounded-lg px-4 py-3 text-xs font-mono text-gray-700 overflow-x-auto">
                {samplePayload}
              </pre>
            </div>
          </div>
        </div>

        {/* Active sequences */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            Active sequences{' '}
            <span className="text-gray-400 font-normal text-sm">
              ({active_sequences.length})
            </span>
          </h2>
          {active_sequences.length === 0 ? (
            <p className="text-sm text-gray-400">No active sequences. Leads will appear here once they arrive.</p>
          ) : (
            <div className="space-y-3">
              {active_sequences.map((lead) => (
                <div
                  key={lead.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">{lead.name}</p>
                    <p className="text-xs text-gray-500 truncate">{lead.property_address}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="badge-gray">
                        Step {lead.sequence_step} of 5
                      </span>
                      <span className="text-xs text-gray-400">
                        Next: {getNextFollowUpDate(lead)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => markReplied(lead.id)}
                    className="btn-secondary text-xs px-3 py-1.5 shrink-0"
                  >
                    Mark as replied
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent activity */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Recent activity</h2>
          {recent_emails.length === 0 ? (
            <p className="text-sm text-gray-400">No emails sent yet. Connect your lead source to get started.</p>
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left text-xs font-medium text-gray-400 px-6 py-2">
                      Date
                    </th>
                    <th className="text-left text-xs font-medium text-gray-400 px-3 py-2">
                      Lead email
                    </th>
                    <th className="text-left text-xs font-medium text-gray-400 px-3 py-2">
                      Subject
                    </th>
                    <th className="text-left text-xs font-medium text-gray-400 px-3 py-2">
                      Step
                    </th>
                    <th className="text-left text-xs font-medium text-gray-400 px-3 py-2 pr-6">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recent_emails.map((log) => (
                    <tr key={log.id} className="border-b border-gray-50 last:border-0">
                      <td className="px-6 py-3 text-gray-500 text-xs whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-3 py-3 text-gray-700 max-w-[180px] truncate">
                        {log.to_email}
                      </td>
                      <td className="px-3 py-3 text-gray-700 max-w-[200px] truncate">
                        {log.subject}
                      </td>
                      <td className="px-3 py-3 text-gray-500 text-xs whitespace-nowrap">
                        {STEP_LABELS[log.step] ?? `Step ${log.step}`}
                      </td>
                      <td className="px-3 py-3 pr-6">
                        <span className="badge-green">Sent</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
