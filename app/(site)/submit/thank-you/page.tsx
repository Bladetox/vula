import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Thank you | Vula',
  robots: { index: false },
}

export default function SubmitThankYouPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <div
        style={{
          background: 'var(--vula-surface-2)',
          border: '1px solid var(--vula-border)',
          borderRadius: 'var(--radius-xl)',
          padding: '2.5rem 2rem',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--vula-green)', marginBottom: '0.75rem' }}>
          Submission received
        </p>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '0.75rem' }}>
          Thank you for sharing this opportunity
        </h1>
        <p style={{ color: 'var(--vula-muted)', marginBottom: '1.75rem' }}>
          We check every submission against the funder&apos;s official source before it appears in the directory. That
          usually takes a few days.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link
            href="/directory"
            style={{
              background: 'var(--vula-green)',
              color: '#fff',
              fontWeight: 600,
              fontSize: '0.875rem',
              padding: '0.7rem 1.25rem',
              borderRadius: 'var(--radius-lg)',
              textDecoration: 'none',
            }}
          >
            Browse the directory
          </Link>
          <Link
            href="/submit"
            style={{
              border: '1px solid var(--vula-border-em)',
              color: 'var(--vula-ink)',
              fontWeight: 500,
              fontSize: '0.875rem',
              padding: '0.7rem 1.25rem',
              borderRadius: 'var(--radius-lg)',
              textDecoration: 'none',
            }}
          >
            Submit another
          </Link>
        </div>
      </div>
    </main>
  )
}
