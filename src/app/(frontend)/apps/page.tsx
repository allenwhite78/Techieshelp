import type { Metadata } from 'next'
import Link from '../../../components/Link'
import { AppCard } from '@/components/Cards'
import AdSlot from '@/components/AdSlot'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { TagCloud } from '@/components/Taxonomy'
import { getApps } from '@/lib/data'
import { getTagsWithCounts, getTopicsWithCounts, ids } from '@/lib/taxonomy'
import { collectionLd, pageMeta } from '@/lib/seo'
import ListControls from '@/components/engage/ListControls'
import { PAGE_SIZE, applyList, listHref, readListParams, readShow } from '@/lib/listing'
import LoadMore from '@/components/LoadMore'
import { WithListingAds } from '@/components/ads/PageAds'
import { gridHasAds as hasGridAds } from '@/lib/adSlots'

type SP = Promise<{ status?: string; category?: string; sort?: string; for?: string; show?: string }>
const SORTS = ['recommended', 'newest'] as const

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams
  const { status, category } = sp
  return pageMeta({
    title: 'Free IT tools for engineers & architects',
    description: 'Browser-based tools for sysadmins, cloud engineers and solution architects: subnet planning, certificates, migration costs and more. Free to use.',
    path: '/apps',
    kicker: 'Tools',
    // filtered views are useful to people but shouldn't compete with topic pages in search
    noindex: Boolean(status || category || sp.sort || sp.for || sp.show),
  })
}

const STATUSES = [
  { key: '', label: 'Any status' },
  { key: 'live', label: 'Live' },
  { key: 'beta', label: 'Beta' },
  { key: 'coming-soon', label: 'In development' },
]

export default async function AppsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const { status = '', category = '' } = sp
  const lp = readListParams(sp, SORTS)
  const [all, topics, tags] = await Promise.all([getApps(), getTopicsWithCounts(), getTagsWithCounts()])
  const toolTopics = topics.filter((t) => t.apps > 0)
  const activeCat = toolTopics.find((t) => t.slug === category)
  const filtered = applyList(
    all.filter((a) => (!status || a.status === status) && (!activeCat || ids(a.categories).includes(activeCat.id))),
    lp,
    { date: (a) => a.liveAt ?? a.createdAt },
  )
  const href = (s: string, c: string) => {
    const q = new URLSearchParams()
    if (s) q.set('status', s)
    if (c) q.set('category', c)
    if (sp.sort) q.set('sort', sp.sort)
    if (sp.for) q.set('for', sp.for)
    const qs = q.toString()
    return qs ? `/apps?${qs}` : '/apps'
  }
  const grouped = !status && !activeCat && lp.isDefault
  const show = readShow(sp.show)
  const PER_CAT = 3
  const gridHasAds = !grouped && hasGridAds(Math.min(show, filtered.length))

  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          ...collectionLd({ path: '/apps', name: 'Techies Help tools', items: all.map((a) => ({ name: a.name, path: `/apps/${a.slug}` })) }),
        }}
      />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Tools', href: '/apps' }]} />
        <span className="eyebrow">Tools</span>
        <h1>Tools that save you an afternoon.</h1>
        <p>Free, fast, browser-based tools for the jobs IT people actually do. Each one has a plain-English guide and answers to the questions people really ask.</p>
      </header>

      <nav className="filters" aria-label="Filter by topic">
        <Link prefetch={false} href={href(status, '')} aria-current={!activeCat ? 'true' : undefined}>All topics</Link>
        {toolTopics.map((t) => (
          <Link prefetch={false} key={t.id} href={href(status, t.slug!)} aria-current={activeCat?.id === t.id ? 'true' : undefined}>
            {t.icon} {t.name} <span className="muted">{t.apps}</span>
          </Link>
        ))}
      </nav>
      <nav className="filters" aria-label="Filter by status" style={{ marginTop: -16 }}>
        {STATUSES.map((s) => (
          <Link prefetch={false} key={s.key} href={href(s.key, category)} aria-current={status === s.key ? 'true' : undefined}>{s.label}</Link>
        ))}
      </nav>

      <ListControls base="/apps" current={{ status: status || undefined, category: category || undefined, sort: sp.sort, for: sp.for }} params={lp} sorts={SORTS} />

      {grouped ? (
        toolTopics.map((t) => {
          const inCat = all.filter((a) => ids(a.categories)[0] === t.id)
          if (!inCat.length) return null
          return (
            <section key={t.id} className="cat-section" data-accent={t.accent ?? 'cyan'}>
              <h2><span aria-hidden="true">{t.icon}</span><Link prefetch={false} href={`/topics/${t.slug}`}>{t.name}</Link></h2>
              {t.description && <p>{t.description}</p>}
              <div className="grid">{inCat.slice(0, PER_CAT).map((a) => <AppCard key={a.id} app={a} />)}</div>
              {inCat.length > PER_CAT && <p className="cat-more"><Link prefetch={false} className="link-arrow" href={href('', t.slug!)}>All {t.apps} {t.name} tools →</Link></p>}
            </section>
          )
        })
      ) : (
        <>
          {activeCat && (
            <p className="muted" style={{ marginTop: 0 }}>
              Showing {filtered.length} tool{filtered.length === 1 ? '' : 's'} in <Link prefetch={false} className="accent" href={`/topics/${activeCat.slug}`}>{activeCat.name}</Link>. See the full topic page for related articles.
            </p>
          )}
          <div className="grid"><WithListingAds items={filtered.slice(0, show)} render={(a) => <AppCard key={a.id} app={a} />} /></div>
          {filtered.length > show && <LoadMore href={listHref('/apps', { status: status || undefined, category: category || undefined, sort: sp.sort, for: sp.for }, { show: String(show + PAGE_SIZE) })} next={PAGE_SIZE} remaining={filtered.length - show} />}
          {!filtered.length && <p className="muted">No tools match those filters yet.</p>}
        </>
      )}

      <p className="muted" style={{ marginTop: 32 }}>More tools are on the way. <Link prefetch={false} className="accent" href="/roadmap">See the full roadmap →</Link></p>
      {!gridHasAds && <div style={{ marginTop: 32 }}><AdSlot pageType="listing" position="listingCard" /></div>}

      {tags.some((t) => t.apps > 0) && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><div><span className="eyebrow">Tags</span><h2>Browse by tag</h2></div><Link prefetch={false} href="/tags" className="link-arrow">All tags →</Link></div>
          <TagCloud tags={tags.filter((t) => t.apps > 0)} />
        </section>
      )}
    </div>
  )
}
