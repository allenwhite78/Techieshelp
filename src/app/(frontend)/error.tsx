'use client'
import { useEffect } from 'react'
import Link from '../../components/Link'

/** Shown when a page on the site throws while rendering. The header and footer stay in place. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <div className="wrap not-found" style={{ padding: '96px 0', textAlign: 'center' }}>
      <p className="mono accent">Something went wrong</p>
      <h1 style={{ fontSize: 40, letterSpacing: '-0.03em' }}>This page didn’t load properly.</h1>
      <p className="muted">It’s usually a brief hiccup on our side. Try again, or carry on from search.</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' }}>
        <button type="button" className="btn primary" onClick={() => reset()}>Try again</button>
        <Link href="/search" className="btn ghost">Search</Link>
        <Link href="/" className="btn ghost">Home</Link>
      </div>
      {error.digest ? <p className="muted mono" style={{ marginTop: 24, fontSize: 12 }}>Reference: {error.digest}</p> : null}
    </div>
  )
}
