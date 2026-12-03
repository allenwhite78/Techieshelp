import type { Metadata } from 'next'
import Link from 'next/link'
import { AppCard } from '@/components/Cards'
import AdSlot from '@/components/AdSlot'
import JsonLd from '@/components/JsonLd'
import { getApps } from '@/lib/data'
import { pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'Free IT tools for engineers & architects',
  description: 'Browser-based tools for sysadmins, cloud engineers and solution architects: subnet planning, certificates, migration costs and more. Free to use.',
  path: '/apps',
  kicker: 'Apps & tools',
})

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'beta', label: 'Beta' },
  { key: 'coming-soon', label: 'Coming soon' },
]

export default async function AppsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = '' } = await searchParams
  const all = await getApps()
  const apps = status ? all.filter((a) => a.status === status) : all
  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Techies Help tools',
          itemListElement: all.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/apps/${a.slug}`), name: a.name })),
        }}
      />
      <header className="page-head">
        <span className="eyebrow">Apps &amp; tools</span>
        <h1>Tools that save you an afternoon.</h1>
        <p>Free, fast, browser-based tools for the jobs IT people actually do. Each one has a plain-English guide and answers to the questions people really ask.</p>
      </header>
      <nav className="filters" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key ? `/apps?status=${f.key}` : '/apps'} aria-current={status === f.key ? 'true' : undefined}>
            {f.label}
          </Link>
        ))}
      </nav>
      <div className="grid">
        {apps.map((a) => <AppCard key={a.id} app={a} />)}
      </div>
      {!apps.length && <p className="muted">Nothing here yet.</p>}
      <div style={{ marginTop: 40 }}><AdSlot slot="listing-inline" /></div>
    </div>
  )
}
