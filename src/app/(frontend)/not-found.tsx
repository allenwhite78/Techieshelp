import Link from '../../components/Link'

export default function NotFound() {
  return (
    <div className="wrap not-found" data-th-404="" style={{ padding: '96px 0', textAlign: 'center' }}>
      <p className="mono accent">404 · page not found</p>
      <h1 style={{ fontSize: 48, letterSpacing: '-0.04em' }}>That page has moved on.</h1>
      <p className="muted">Search for it, or start from the tools, guides or walkthroughs.</p>
      <form action="/search" method="get" role="search" style={{ display: 'flex', gap: 8, justifyContent: 'center', margin: '24px auto 0', maxWidth: 480, flexWrap: 'wrap' }}>
        <label htmlFor="nf-q" className="sr-only">Search Techies Help</label>
        <input id="nf-q" name="q" type="search" placeholder="Search tools, guides and articles" style={{ flex: '1 1 240px', minWidth: 0, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)', background: 'transparent', color: 'var(--text)', font: 'inherit' }} />
        <button type="submit" className="btn primary">Search</button>
      </form>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 20, flexWrap: 'wrap' }}>
        <Link href="/apps" className="btn ghost">Tools</Link>
        <Link href="/guides" className="btn ghost">Guides</Link>
        <Link href="/walkthroughs" className="btn ghost">Walkthroughs</Link>
      </div>
    </div>
  )
}
