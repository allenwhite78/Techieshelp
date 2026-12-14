import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { getWalkthroughs } from '@/lib/data'
import { collectionLd, pageMeta } from '@/lib/seo'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import ListControls from '@/components/engage/ListControls'
import { PAGE_SIZE, applyList, listHref, readListParams, readShow } from '@/lib/listing'
import LoadMore from '@/components/LoadMore'
import { categoryShown } from '@/lib/newCategories'
import { CATEGORY_LABELS, type WalkthroughCategory } from '@/walkthroughs/types'
import { WithListingAds } from '@/components/ads/PageAds'

type SP = Promise<{ category?: string; sort?: string; for?: string; show?: string }>
const SORTS = ['recommended', 'newest'] as const

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams
  const { category } = sp
  return pageMeta({
    title: 'Animated walkthroughs: how IT really works',
    description: '50 step-by-step animated explainers of Kerberos, DNS, OAuth, TLS, Kubernetes, RAG and more, drawn in ArchiMate, C4, network and sequence notation. Pause, step through, export and embed.',
    path: '/walkthroughs',
    kicker: 'Walkthroughs',
    noindex: Boolean(category || sp.sort || sp.for || sp.show),
  })
}

export default async function WalkthroughsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const { category = '' } = sp
  const lp = readListParams(sp, SORTS)
  const all = await getWalkthroughs({ includePlanned: true })
  const withItems = (Object.keys(CATEGORY_LABELS) as WalkthroughCategory[]).filter((c) => all.some((w) => w.category === c))
  // A new category (Windows and endpoints, Linux, MCP) gets a filter chip once it holds 3 ready walkthroughs. Its
  // filter link still works before that (breadcrumbs use it); filtered views are noindex either way.
  const cats = withItems.filter((c) => categoryShown(c, all.filter((w) => w.category === c && w.status !== 'planned').length))
  const active = withItems.includes(category as WalkthroughCategory) ? (category as WalkthroughCategory) : null
  const list = all.filter((w) => !active || w.category === active)
  const ready = applyList(list.filter((w) => w.status !== 'planned'), lp, { date: (w) => w.createdAt })
  const show = readShow(sp.show)
  const shown = ready.slice(0, show)
  // Coming-soon cards only once every ready one is on the page.
  const planned = lp.isDefault && shown.length === ready.length ? list.filter((w) => w.status === 'planned') : []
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
        <h1>Animated walkthroughs of how IT works</h1>
        <p>Animated, step-by-step explainers of the protocols and patterns IT runs on. Each step says what happens and why. Pause, step through at your own pace, share a link to any step, or embed one in your own docs.</p>
        <p className="muted">New to the notation? Hover any shape in a walkthrough for what it means, or read <Link href="/reference">ArchiMate, C4 and TOGAF explained</Link>.</p>
      </header>

      <nav className="filters" aria-label="Filter by category">
        <Link href={listHref('/walkthroughs', { sort: sp.sort, for: sp.for }, {})} aria-current={!active ? 'true' : undefined}>All</Link>
        {cats.map((c) => (
          <Link key={c} href={listHref('/walkthroughs', { sort: sp.sort, for: sp.for }, { category: c })} aria-current={active === c ? 'true' : undefined}>
            {CATEGORY_LABELS[c]} <span className="muted">{all.filter((w) => w.category === c && w.status !== 'planned').length || ''}</span>
          </Link>
        ))}
      </nav>

      <ListControls base="/walkthroughs" current={{ category: active ?? undefined, sort: sp.sort, for: sp.for }} params={lp} sorts={SORTS} />

      {ready.length > 0 && (
        <section style={{ marginTop: 24 }} aria-labelledby="ready">
          <h2 className="sub" id="ready">Ready to watch</h2>
          <div className="wt-grid"><WithListingAds items={shown} render={(w) => <WalkthroughCard key={w.id} w={w} />} /></div>
          {ready.length > shown.length && <LoadMore href={listHref('/walkthroughs', { category: active ?? undefined, sort: sp.sort, for: sp.for }, { show: String(show + PAGE_SIZE) })} next={PAGE_SIZE} remaining={ready.length - shown.length} />}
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
