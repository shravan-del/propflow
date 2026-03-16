'use client'

import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="font-bold text-gray-900 text-lg">PropFlow AI</span>
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Sign in
            </Link>
            <Link href="/onboard" className="btn-primary">
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-3xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-green-50 text-green-700 text-xs font-medium px-3 py-1.5 rounded-full mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
          AI lead follow-up for real estate agents
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight mb-5">
          Every lead gets a reply.
          <br />
          Instantly. In your voice.
        </h1>
        <p className="text-lg text-gray-500 mb-8 max-w-2xl mx-auto">
          Real estate agents lose deals by responding too slow. PropFlow connects to your lead
          source and sends a personalized follow-up within 60 seconds — automatically.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-5">
          <Link href="/onboard" className="btn-primary text-base px-6 py-3">
            Start free trial
          </Link>
          <a
            href="#how"
            className="btn-secondary text-base px-6 py-3"
          >
            See how it works
          </a>
        </div>
        <p className="text-xs text-gray-400">
          $197 setup · $199/mo · 30-day free trial · cancel anytime
        </p>
      </section>

      {/* Social proof strip */}
      <div className="bg-gray-50 border-y border-gray-100 py-4">
        <div className="max-w-3xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-0 text-sm text-gray-600">
          <span className="font-medium">30-day free trial</span>
          <span className="hidden sm:block w-px h-4 bg-gray-300 mx-6" />
          <span className="font-medium">48-hour setup</span>
          <span className="hidden sm:block w-px h-4 bg-gray-300 mx-6" />
          <span className="font-medium">No contracts</span>
        </div>
      </div>

      {/* How it works */}
      <section id="how" className="py-20">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Set it up once. It runs forever.
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              {
                num: '01',
                title: 'Fill out your profile',
                desc: 'We capture your name, communication style, and city so every email sounds exactly like you.',
              },
              {
                num: '02',
                title: 'Connect your lead source',
                desc: 'Paste your webhook URL into Zillow Premier Agent, your website contact form, or Realtor.com.',
              },
              {
                num: '03',
                title: 'Every lead gets followed up',
                desc: 'Instantly, and again at day 2, 4, 7, and 14 — all written in your voice, automatically.',
              },
            ].map((step) => (
              <div key={step.num} className="flex flex-col gap-3">
                <span className="font-mono text-4xl font-bold text-gray-100 select-none">
                  {step.num}
                </span>
                <h3 className="text-lg font-semibold text-gray-900">{step.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 bg-gray-50 border-y border-gray-100">
        <div className="max-w-sm mx-auto px-6">
          <div className="card ring-2 ring-gray-900 text-center">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
              One plan. Everything included.
            </p>
            <div className="mb-1">
              <span className="text-5xl font-bold text-gray-900">$199</span>
              <span className="text-gray-500 text-sm ml-1">/mo</span>
            </div>
            <p className="text-xs text-gray-400 mb-6">+ $197 one-time setup</p>
            <ul className="text-sm text-gray-700 text-left space-y-3 mb-8">
              {[
                'Instant AI reply to every lead',
                '5-email follow-up sequence',
                'Emails written in your voice',
                'Simple dashboard with stats',
                'Easy webhook setup (Zillow, website, Realtor.com)',
                'Cancel anytime',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <svg
                    className="w-4 h-4 text-green-500 mt-0.5 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/onboard" className="btn-primary w-full block text-center text-sm py-2.5">
              Start your 30-day free trial
            </Link>
            <p className="text-xs text-gray-400 mt-3">
              30 days free, then $199/mo. Setup fee charged at signup.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-gray-900 mb-10 text-center">
            Common questions
          </h2>
          <div className="space-y-8">
            {[
              {
                q: 'Do I need to know anything about AI?',
                a: 'No. You fill out a short form describing how you talk to clients, and the system takes care of the rest. No technical knowledge required.',
              },
              {
                q: 'Will the emails sound like me?',
                a: "Yes. You describe your communication style — formal or casual, the phrases you use, what you avoid — and the AI is trained on that. Agents are often surprised by how accurate it is.",
              },
              {
                q: 'What lead sources does it work with?',
                a: 'Any source that supports webhooks: Zillow Premier Agent, Realtor.com, your website contact form, and more. If it can send a webhook, PropFlow can receive it.',
              },
              {
                q: 'What happens if a lead replies?',
                a: 'The sequence stops automatically. You take the conversation from there — the AI has done the hard work of getting them to respond.',
              },
              {
                q: 'How do I cancel?',
                a: 'Email us or cancel directly from your dashboard. No penalties, no hassle. You keep the emails that were already sent.',
              },
            ].map((item) => (
              <div key={item.q} className="border-b border-gray-100 pb-8 last:border-0">
                <h3 className="text-base font-semibold text-gray-900 mb-2">{item.q}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-sm text-gray-400">
          <span>© 2024 PropFlow AI</span>
          <a
            href="mailto:hello@propflow.ai"
            className="hover:text-gray-600 transition-colors"
          >
            hello@propflow.ai
          </a>
        </div>
      </footer>
    </div>
  )
}
