import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from '@/components/Link'
import { isListingOnly, liveStudios, nextStudio, showStudiosMenu } from '@/studio/platform/studios'

/**
 * `/studios`: the hub for the studios (CIO direction §4.4). It appears with the header's "Studios" menu, once a
 * second studio is live; until then it's a 404, so nothing links to it and search engines don't see a one-card hub.
 * No ads near the "Open" buttons. Existing `/studio` and `/diagram-studio` URLs don't change.
 */
const TITLE = 'Studios: free IT tools that run in your browser'
const DESCRIPTION = 'Techies Help studios are full browser apps for IT work: diagrams, lifecycle planning, Patch Tuesday and more. Free, no sign-up, and anything you make stays on your device.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/studios' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/studios' },
}

export default function StudiosHub() {
  if (!showStudiosMenu()) notFound()
  const next = nextStudio()
  return (
    <main id="main" className="wrap studios-hub">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / Studios</nav>
      <h1>Studios</h1>
      <p className="lede">Full apps for IT work, not just quick calculators. Every studio is free and needs no sign-up, and anything you make in one stays on your device.</p>
      <ul className="studios-hub-grid">
        {liveStudios().map((s) => (
          <li key={s.id} className="card">
            <span className="studios-menu-icon" aria-hidden="true">{s.icon}</span>
            <h2><Link href={s.landing}>{s.name}</Link>{s.beta && <span className="chip studio-beta">Beta</span>}</h2>
            <p>{s.tagline}</p>
            <p className="studios-hub-actions"><Link href={s.app} className="btn primary sm" prefetch={false}>Open {s.name}</Link>{!isListingOnly(s) && <Link href={s.landing} className="btn ghost sm">About</Link>}</p>
          </li>
        ))}
        {next && (
          <li className="card is-next">
            <span className="studios-menu-icon" aria-hidden="true">{next.icon}</span>
            <h2>{next.name}</h2>
            <p>{next.tagline}</p>
            <p className="muted small">In development. See the <Link href="/roadmap">roadmap</Link>.</p>
          </li>
        )}
      </ul>
    </main>
  )
}
