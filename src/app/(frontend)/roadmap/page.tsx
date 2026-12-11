import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { StatusChip } from '@/components/Cards'
import ShareBar from '@/components/ShareBar'
import { getApps, getSettings } from '@/lib/data'
import { getAllCategories, idOf } from '@/lib/taxonomy'
import { pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'
import type { App } from '@/payload-types'

export const metadata: Metadata = pageMeta({
  title: 'Tool roadmap',
  description: 'Every tool live, in development and planned on Techies Help, by category and delivery wave: architecture, security, networking, sysadmin, infrastructure, developer utilities, Microsoft 365, cloud cost, AI, IoT, data, service management, SRE and IT leadership.',
  path: '/roadmap',
  kicker: 'Roadmap',
})

const WAVES = [
  { key: '1', name: 'Wave 1', label: 'Quick wins', goal: 'High-demand everyday tools, fast to ship.' },
  { key: '2', name: 'Wave 2', label: 'Security & trust', goal: 'Client-side security, Microsoft 365 and timely cost tools.' },
  { key: '3', name: 'Wave 3', label: 'Decision tools', goal: 'High-value planning tools for architects and IT leads.' },
  { key: '4', name: 'Wave 4', label: 'Backlog', goal: 'Long-tail tools, prioritised by demand and feedback.' },
  { key: '5', name: 'Wave 5', label: 'Community toolbox', goal: 'The next 38 tools across every category, built in batches.' },
  { key: '6', name: 'Wave 6', label: "Engineer's toolbox", goal: 'Another 39 everyday tools across every category, built in batches.' },
  { key: '7', name: 'Wave 7', label: 'New frontiers: quick wins', goal: 'Six new categories (AI, IoT, data, service management, SRE and leadership), each launched with practical calculators and builders.' },
  { key: '8', name: 'Wave 8', label: 'New frontiers: depth', goal: 'Decision tools, generators and planners for the new categories.' },
  { key: '9', name: 'Wave 9', label: 'Flagships', goal: 'AI that runs on your own GPU with WebGPU, and hardware tools using Web Serial and Web Bluetooth.' },
  { key: '10', name: 'Wave 10', label: 'Network & DNS lookups', goal: 'DNS, email and network lookups that run from your browser to public services, never through our server.' },
]
const ORDER: Record<string, number> = { live: 0, beta: 1, 'coming-soon': 2, planned: 3 }

export default async function RoadmapPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const view = (await searchParams).view === 'waves' ? 'waves' : 'categories'
  const [apps, cats, s] = await Promise.all([getApps({ includePlanned: true, limit: 500 }), getAllCategories(), getSettings()])
  const sorted = [...apps].sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) || Number(a.wave ?? 4) - Number(b.wave ?? 4) || a.name.localeCompare(b.name))
  const count = (st: string) => apps.filter((a) => a.status === st).length
  const shipped = count('live') + count('beta')
  const pct = apps.length ? Math.round((shipped / apps.length) * 100) : 0
  const primaryId = (a: App) => idOf(a.categories?.[0])
  const suggest = s.contactEmail ? `mailto:${s.contactEmail}?subject=${encodeURIComponent('Tool suggestion for Techies Help')}` : null

  const Row = ({ a }: { a: App }) => (
    <tr>
      <td>
        <Link href={`/apps/${a.slug}`}><b>{a.icon} {a.name}</b></Link>
        <div className="muted" style={{ whiteSpace: 'normal', fontSize: 14 }}>{a.tagline}</div>
      </td>
      <td className="mono muted">W{a.wave ?? '4'}</td>
      <td><StatusChip status={a.status} /></td>
    </tr>
  )

  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Techies Help tool roadmap',
          numberOfItems: apps.length,
          itemListElement: sorted.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.name, url: absoluteUrl(`/apps/${a.slug}`) })),
        }}
      />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Roadmap', href: '/roadmap' }]} />
        <span className="eyebrow">Roadmap</span>
        <h1>{apps.length} tools. One job each.</h1>
        <p>Everything that’s live, being built and planned, grouped by category and delivery wave. Order may change based on what people ask for.</p>
        <div style={{ marginTop: 16 }}><ShareBar title="Techies Help tool roadmap" url={absoluteUrl('/roadmap')} compact /></div>
      </header>

      <div className="stats" style={{ marginBottom: 28 }}>
        <div><b className="grad-text">{shipped}</b><span>live or in beta</span></div>
        <div><b>{count('coming-soon')}</b><span>in development</span></div>
        <div><b>{count('planned')}</b><span>planned</span></div>
        <div><b>{pct}%</b><span>of the roadmap shipped</span></div>
      </div>
      <div className="usage" style={{ marginBottom: 36 }}><div className="usage-bar"><span style={{ width: `${Math.max(pct, 2)}%` }} /></div></div>

      <nav className="filters" aria-label="Roadmap view">
        <Link href="/roadmap" aria-current={view === 'categories' ? 'true' : undefined}>By category</Link>
        <Link href="/roadmap?view=waves" aria-current={view === 'waves' ? 'true' : undefined}>By wave</Link>
      </nav>

      {view === 'categories'
        ? cats.map((c) => {
            const list = sorted.filter((a) => primaryId(a) === c.id)
            if (!list.length) return null
            const done = list.filter((a) => a.status === 'live' || a.status === 'beta').length
            return (
              <section key={c.id} className="cat-section" data-accent={c.accent ?? 'cyan'}>
                <h2><span aria-hidden="true">{c.icon}</span><Link href={`/topics/${c.slug}`}>{c.name}</Link> <span className="muted mono" style={{ fontSize: 14 }}>{done}/{list.length}</span></h2>
                {c.description && <p>{c.description}</p>}
                <div className="table-wrap" tabIndex={0} role="region" aria-label={`${c.name} tools`}>
                  <table className="result roadmap">
                    <thead><tr><th>Tool</th><th>Wave</th><th>Status</th></tr></thead>
                    <tbody>{list.map((a) => <Row key={a.id} a={a} />)}</tbody>
                  </table>
                </div>
              </section>
            )
          })
        : WAVES.map((w) => {
            const list = sorted.filter((a) => (a.wave ?? '4') === w.key)
            if (!list.length) return null
            return (
              <section key={w.key} className="cat-section">
                <h2><span className="mono accent">{w.name}</span> {w.label}</h2>
                <p>{w.goal}</p>
                <div className="table-wrap" tabIndex={0} role="region" aria-label={`${w.name} ${w.label}`}>
                  <table className="result roadmap">
                    <thead><tr><th>Tool</th><th>Wave</th><th>Status</th></tr></thead>
                    <tbody>{list.map((a) => <Row key={a.id} a={a} />)}</tbody>
                  </table>
                </div>
              </section>
            )
          })}

      <div className="cta-band" style={{ marginTop: 64 }}>
        <h2>Missing a tool you need?</h2>
        <p>Suggestions shape the order of the roadmap. Tell us the job you’re trying to get done.</p>
        {suggest ? <a className="btn primary" href={suggest}>Suggest a tool</a> : <Link className="btn primary" href="/about">Get in touch</Link>}
      </div>
    </div>
  )
}
