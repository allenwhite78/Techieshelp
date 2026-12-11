import Link from '../../components/Link'

export default function NotFound() {
  return (
    <div className="wrap not-found" style={{ padding: '120px 0', textAlign: 'center' }}>
      <p className="mono accent">404 · page not found</p>
      <h1 style={{ fontSize: 48, letterSpacing: '-0.04em' }}>That page has moved on.</h1>
      <p className="muted">Try the tools or search instead.</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
        <Link href="/apps" className="btn primary">Browse tools</Link>
        <Link href="/search" className="btn ghost">Search</Link>
      </div>
    </div>
  )
}
