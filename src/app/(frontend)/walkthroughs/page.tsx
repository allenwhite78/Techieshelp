import type { Metadata } from 'next'
import Link from 'next/link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { getWalkthroughs } from '@/lib/data'
import { collectionLd, pageMeta } from '@/lib/seo'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import { CATEGORY_LABELS, type WalkthroughCategory } from '@/walkthroughs/types'

type SP = Promise<{ category?: string }>

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { category } = await searchParams
  return pageMeta({
    title: 'Animated walkthroughs: how IT really works',
    description: '50 step-by-step animated explainers of Kerberos, DNS, OAuth, TLS, Kubernetes, RAG and more, drawn in ArchiMate, C4, network and sequence notation. Pause, step through, export and embed.',
    path: '/walkthroughs',
    kicker: 'Walkthroughs',
    noindex: Boolean(category),
  })
}

export default async function WalkthroughsPage({ searchParams }: { searchParams: SP }) {
  const { category = '' } = await searchParams
  const all = await getWalkthroughs({ includePlanned: true })
  const cats = (Object.keys(CATEGORY_LABELS) as WalkthroughCategory[]).filter((c) => all.some((w) => w.category === c))
  const active = cats.includes(category as WalkthroughCategory) ? (category as WalkthroughCategory) : null
  const list = all.filter((w) => !active || w.category === active)
  const ready = list.filter((w) => w.status !== 'planned')
  const planned = list.filter((w) => w.status === 'planned')
  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          ...collectionLd({ path: '/walkthroughs', name: 'Techies Help animated walkthroughs', items: all.filter((w) => w.status !== 'planned').map((w) => ({ name: w.title, path: `/walkthroughs/${w.slug}` })) }),
        }}
      />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Walkthroughs', href: '/walkthroughs' }]} />
        <span className="eyebrow">Walkthroughs</span>
        <h1>See how it actually works.</h1>
        <p>Animated, step-by-step explainers of the protocols and patterns IT runs on. Each step says what happens and why. Pause, step through at your own pace, share a link to any step, or embed one in your own docs.</p>
        <p className="muted">New to the notation? Hover any shape in a walkthrough for what it means, or read <Link href="/reference">ArchiMate, C4 and TOGAF explained</Link>.</p>
      </header>

      <nav className="filters" aria-label="Filter by category">
        <Link href="/walkthroughs" aria-current={!active ? 'true' : undefined}>All</Link>
        {cats.map((c) => (
          <Link key={c} href={`/walkthroughs?category=${c}`} aria-current={active === c ? 'true' : undefined}>
            {CATEGORY_LABELS[c]} <span className="muted">{all.filter((w) => w.category === c && w.status !== 'planned').length || ''}</span>
          </Link>
        ))}
      </nav>

      {ready.length > 0 && (
        <section style={{ marginTop: 24 }} aria-labelledby="ready">
          <h2 className="sub" id="ready">Ready to watch</h2>
          <div className="wt-grid">{ready.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div>
        </section>
      )}
      {planned.length > 0 && (
        <section style={{ marginTop: 48 }} aria-labelledby="coming">
          <h2 className="sub" id="coming">Coming soon</h2>
          <div className="wt-grid">{planned.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div>
        </section>
      )}
    </div>
  )
}
