import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'PropFlow AI — Real Estate Lead Follow-Up',
  description:
    'AI that follows up with every lead instantly, in your voice.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-white text-gray-900 antialiased">{children}</body>
    </html>
  )
}
