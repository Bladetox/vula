type ResearchConflictNoticeProps = {
  note: string
  sourceUrl: string
}

export default function ResearchConflictNotice({ note, sourceUrl }: ResearchConflictNoticeProps) {
  return (
    <aside
      role="note"
      aria-label="Research discrepancy notice"
      style={{
        maxWidth: '42rem',
        margin: '0 auto 1rem',
        padding: '1rem 1.125rem',
        border: '1px solid #e7c98a',
        borderLeft: '4px solid #b7791f',
        borderRadius: 'var(--radius-lg)',
        background: '#fff9eb',
        color: '#59421c',
      }}
    >
      <p style={{ fontSize: '0.8125rem', fontWeight: 750, marginBottom: '0.4rem' }}>
        Research found conflicting official information
      </p>
      <p style={{ fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '0.65rem' }}>
        {note}
      </p>
      <a
        href={sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: '#704b12', fontSize: '0.8125rem', fontWeight: 650, textDecoration: 'underline' }}
      >
        Check the official programme website
      </a>
    </aside>
  )
}
