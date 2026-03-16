'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Suspense } from 'react'

type AccountData = {
  api_key: string
  full_name: string
  business_name: string
  status: string
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback for older browsers
      const el = document.createElement('textarea')
      el.value = value
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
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

function SuccessContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')

  const [data, setData] = useState<AccountData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://propflow.ai'}/api/lead`

  const fetchData = useCallback(async () => {
    if (!sessionId) {
      setError('No session ID found.')
      setLoading(false)
      return
    }
    try {
      const res = await fetch(`/api/onboard/confirm?session_id=${sessionId}`)
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Failed to load account details.')
        return
      }
      setData(json)
    } catch {
      setError('Network error. Please refresh the page.')
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-6 h-6 border-2 border-gray-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading your account...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Link href="/dashboard" className="btn-primary">
            Go to dashboard
          </Link>
        </div>
      </div>
    )
  }

  const firstName = data!.full_name.split(' ')[0]

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center">
          <Link href="/" className="font-bold text-gray-900 text-lg">
            PropFlow AI
          </Link>
        </div>
      </nav>

      <div className="max-w-xl mx-auto px-6 py-12">
        {/* Success header */}
        <div className="text-center mb-10">
          <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-7 h-7 text-green-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            You&apos;re in, {firstName}!
          </h1>
          <p className="text-gray-500">
            Your account is active. Your follow-up system will be live within 48 hours.
          </p>
        </div>

        {/* API Key */}
        <div className="card mb-5">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
            Your webhook API key — keep this safe
          </p>
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
            <code className="text-xs font-mono text-gray-900 flex-1 break-all">
              {data!.api_key}
            </code>
            <CopyButton value={data!.api_key} />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            You&apos;ll also find this in your dashboard.
          </p>
        </div>

        {/* Webhook URL */}
        <div className="card mb-5">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
            Paste this into your lead source
          </p>
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
            <code className="text-xs font-mono text-gray-900 flex-1 break-all">
              {webhookUrl}
            </code>
            <CopyButton value={webhookUrl} />
          </div>
        </div>

        {/* Instructions */}
        <div className="card mb-8">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            How to connect your lead source
          </h3>
          <ul className="space-y-4 text-sm text-gray-600">
            <li className="flex gap-3">
              <span className="font-mono text-xs bg-gray-100 rounded px-1.5 py-0.5 text-gray-500 shrink-0 h-fit mt-0.5">
                Zillow
              </span>
              <span>
                In Zillow Premier Agent, go to{' '}
                <strong className="text-gray-900">Settings → Lead routing → Webhook</strong> and
                paste your webhook URL. Add{' '}
                <code className="bg-gray-100 px-1 rounded text-xs">api_key</code> as a custom
                field in the payload.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs bg-gray-100 rounded px-1.5 py-0.5 text-gray-500 shrink-0 h-fit mt-0.5">
                Realtor
              </span>
              <span>
                In Realtor.com lead manager, go to{' '}
                <strong className="text-gray-900">Settings → Integrations → Webhook</strong> and
                paste your webhook URL. Map the required fields to PropFlow&apos;s format.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs bg-gray-100 rounded px-1.5 py-0.5 text-gray-500 shrink-0 h-fit mt-0.5">
                Website
              </span>
              <span>
                Add a contact form to your site (e.g. via Typeform, Formspree, or custom HTML).
                Set the form submission webhook to your PropFlow URL with your API key included.
              </span>
            </li>
          </ul>
        </div>

        <Link href="/dashboard" className="btn-primary w-full text-center block py-2.5">
          Go to your dashboard →
        </Link>
      </div>
    </div>
  )
}

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  )
}
