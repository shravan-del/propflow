'use client'

import { useState } from 'react'
import Link from 'next/link'

type FormData = {
  full_name: string
  email: string
  phone: string
  business_name: string
  city: string
  tone_description: string
}

const INITIAL: FormData = {
  full_name: '',
  email: '',
  phone: '',
  business_name: '',
  city: '',
  tone_description: '',
}

export default function OnboardPage() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormData>(INITIAL)
  const [errors, setErrors] = useState<Partial<FormData>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  function set(field: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  function validateStep1(): boolean {
    const e: Partial<FormData> = {}
    if (!form.full_name.trim() || form.full_name.trim().length < 2) e.full_name = 'Full name required'
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Valid email required'
    if (!form.phone.trim() || form.phone.trim().length < 7) e.phone = 'Phone number required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function validateStep2(): boolean {
    const e: Partial<FormData> = {}
    if (!form.business_name.trim() || form.business_name.trim().length < 2)
      e.business_name = 'Business name required'
    if (!form.city.trim() || form.city.trim().length < 2) e.city = 'City required'
    if (!form.tone_description.trim() || form.tone_description.trim().length < 20)
      e.tone_description = 'Please write at least 20 characters describing your style'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function nextStep() {
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    setStep((s) => s + 1)
  }

  async function handleSubmit() {
    setSubmitting(true)
    setSubmitError('')
    try {
      const res = await fetch('/api/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setSubmitError(data.error ?? 'Something went wrong. Please try again.')
        return
      }
      window.location.href = data.checkoutUrl
    } catch {
      setSubmitError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const progressWidth = step === 1 ? 'w-1/3' : step === 2 ? 'w-2/3' : 'w-full'

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="font-bold text-gray-900 text-lg">
            PropFlow AI
          </Link>
          <span className="text-sm text-gray-400">
            Step {step} of 3
          </span>
        </div>
      </nav>

      {/* Progress bar */}
      <div className="h-1 bg-gray-100">
        <div
          className={`h-1 bg-gray-900 transition-all duration-300 ${progressWidth}`}
        />
      </div>

      <div className="max-w-lg mx-auto px-6 py-12">
        {/* Step 1 */}
        {step === 1 && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Your info</h1>
            <p className="text-sm text-gray-500 mb-8">Tell us a bit about yourself.</p>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full name <span className="text-red-500">*</span>
                </label>
                <input
                  className="input"
                  type="text"
                  placeholder="Jane Smith"
                  value={form.full_name}
                  onChange={(e) => set('full_name', e.target.value)}
                />
                {errors.full_name && (
                  <p className="text-red-500 text-xs mt-1">{errors.full_name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  className="input"
                  type="email"
                  placeholder="jane@realty.com"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                />
                {errors.email && (
                  <p className="text-red-500 text-xs mt-1">{errors.email}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone number <span className="text-red-500">*</span>
                </label>
                <input
                  className="input"
                  type="tel"
                  placeholder="555-0100"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                />
                {errors.phone && (
                  <p className="text-red-500 text-xs mt-1">{errors.phone}</p>
                )}
              </div>
            </div>
            <div className="mt-8">
              <button onClick={nextStep} className="btn-primary w-full py-2.5">
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Your business</h1>
            <p className="text-sm text-gray-500 mb-8">This is how your AI will sound.</p>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Brokerage or business name <span className="text-red-500">*</span>
                </label>
                <input
                  className="input"
                  type="text"
                  placeholder="Smith Realty Group"
                  value={form.business_name}
                  onChange={(e) => set('business_name', e.target.value)}
                />
                {errors.business_name && (
                  <p className="text-red-500 text-xs mt-1">{errors.business_name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City and state you work in <span className="text-red-500">*</span>
                </label>
                <input
                  className="input"
                  type="text"
                  placeholder="Richmond, VA"
                  value={form.city}
                  onChange={(e) => set('city', e.target.value)}
                />
                {errors.city && (
                  <p className="text-red-500 text-xs mt-1">{errors.city}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  How do you talk to clients?{' '}
                  <span className="text-red-500">*</span>
                  <span className="text-gray-400 font-normal ml-1">
                    — This is how your AI will sound. Be specific.
                  </span>
                </label>
                <textarea
                  className="input min-h-[120px] resize-y"
                  placeholder={`e.g. I'm warm but direct. I always use the client's first name, ask one question, and keep emails to 3-4 sentences. I never use pushy language like 'act now' or 'don't miss out.'`}
                  value={form.tone_description}
                  onChange={(e) => set('tone_description', e.target.value)}
                />
                <div className="flex justify-between mt-1">
                  {errors.tone_description ? (
                    <p className="text-red-500 text-xs">{errors.tone_description}</p>
                  ) : (
                    <span />
                  )}
                  <p className="text-xs text-gray-400">
                    {form.tone_description.length} chars (min 20)
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-8 flex gap-3">
              <button onClick={() => setStep(1)} className="btn-secondary px-5">
                ← Back
              </button>
              <button onClick={nextStep} className="btn-primary flex-1 py-2.5">
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* Step 3 — Review */}
        {step === 3 && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Review & pay</h1>
            <p className="text-sm text-gray-500 mb-6">
              Confirm your details and start your free trial.
            </p>

            {/* Summary */}
            <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-2 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-500">Name</span>
                <span className="font-medium text-gray-900">{form.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Email</span>
                <span className="font-medium text-gray-900">{form.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Phone</span>
                <span className="font-medium text-gray-900">{form.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Business</span>
                <span className="font-medium text-gray-900">{form.business_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">City</span>
                <span className="font-medium text-gray-900">{form.city}</span>
              </div>
              <div className="pt-2 border-t border-gray-200">
                <span className="text-gray-500 block mb-1">Your tone</span>
                <span className="text-gray-700 text-xs leading-relaxed">
                  {form.tone_description}
                </span>
              </div>
            </div>

            {/* Pricing */}
            <div className="card mb-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Pricing</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">One-time setup fee</span>
                  <span className="font-medium">$197</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Monthly after 30-day trial</span>
                  <span className="font-medium">$199/mo</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-100">
                  <span className="font-semibold text-gray-900">Due today</span>
                  <span className="font-semibold text-gray-900">$197</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                Your card will not be charged the $199/mo for 30 days after setup.
              </p>
            </div>

            {submitError && (
              <p className="text-red-600 text-sm mb-4 bg-red-50 rounded-lg px-4 py-3">
                {submitError}
              </p>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="btn-secondary px-5">
                ← Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary flex-1 py-2.5"
              >
                {submitting ? 'Redirecting...' : 'Pay $197 & start free trial →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
