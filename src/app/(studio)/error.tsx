'use client'
import { useEffect } from 'react'
import Link from '@/components/Link'

/** Shown when Diagram Studio throws. Projects live in this browser's storage, so reloading doesn't lose them. */
export default function StudioError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div style={{ maxWidth: 520 }}>
        <p className="mono" style={{ color: 'var(--accent)' }}>Diagram Studio hit a problem</p>
        <h1 style={{ fontSize: 32, margin: '8px 0' }}>Something went wrong.</h1>
        <p style={{ color: 'var(--muted)' }}>
          Your projects are saved in this browser, so they’re still there. Try again, or open the project list.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 20, flexWrap: 'wrap' }}>
          <button type="button" className="btn primary" onClick={() => reset()}>Try again</button>
          <Link href="/studio/projects" className="btn ghost">My projects</Link>
          <Link href="/diagram-studio" className="btn ghost">About Diagram Studio</Link>
        </div>
        {error.digest ? <p className="mono" style={{ marginTop: 20, fontSize: 12, color: 'var(--muted)' }}>Reference: {error.digest}</p> : null}
      </div>
    </div>
  )
}
