import type { Metadata } from 'next'
import Link from '../../../components/Link'
import { ArticleCard } from '@/components/Cards'
import AdSlot from '@/components/AdSlot'
import Breadcrumbs from '@/components/Breadcrumbs'
import { TagCloud } from '@/components/Taxonomy'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import { getArticles } from '@/lib/data'
import { collectionLd, pageMeta } from '@/lib/seo'
import JsonLd from '@/components/JsonLd'
import ListControls from '@/components/engage/ListControls'
import { listHref, readListParams } from '@/lib/listing'
import { WithListingAds } from '@/components/ads/PageAds'
import { gridHasAds } from '@/lib/adSlots'

type SP = { searchParams: Promise<{ page?: string; sort?: string; for?: string }> }
const SORTS = ['recommended', 'newest'] as const

export async function generateMetadata({ searchParams }: SP): Promise<Metadata> {
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  return pageMeta({
    title: 'Articles: what’s happening in tech, explained by a practitioner',
    description: 'Plain-English analysis of cloud, Microsoft, virtualisation, data and architecture news: what it means for the people who run IT, and what to do about it.',
    path: '/articles',
    kicker: 'Insight',
    // Page 1 is the indexable listing; later pages stay crawlable but out of the index (standard §1.9).
    noindex: page > 1 || Boolean(sp.sort || sp.for),
  })
}

export default async function ArticlesPage({ searchParams }: SP) {
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const lp = readListParams(sp, SORTS)
  const [res, cats, tags] = await Promise.all([getArticles({ limit: 12, page, audience: lp.audience, sort: lp.sort === 'newest' ? 'newest' : 'recommended' }), getTopicsWithCounts(), getTagsWithCounts()])
  const pageHref = (n: number) => listHref('/articles', { sort: sp.sort, for: sp.for }, { page: n > 1 ? String(n) : null })
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/articles', name: 'Techies Help articles', items: res.docs.map((a) => ({ name: a.title, path: `/articles/${a.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Articles', href: '/articles' }]} />
        <span className="eyebrow">Insight</span>
        <h1>What’s happening in tech — and what it means for you.</h1>
        <p>Analysis from a working solutions architect. No churnalism, no AI filler — just what’s worth knowing and what to do about it.</p>
      </header>
      <nav className="filters" aria-label="Filter articles by topic">
        <Link href="/articles" aria-current="true">All</Link>
        {cats.filter((c) => c.articles > 0).map((c) => <Link key={c.id} href={`/topics/${c.slug}`}>{c.icon} {c.name} <span className="muted">{c.articles}</span></Link>)}
      </nav>
      <ListControls base="/articles" current={{ sort: sp.sort, for: sp.for }} params={lp} sorts={SORTS} />
      <h2 className="sr-only">Latest articles</h2>
      <div className="grid"><WithListingAds items={res.docs} render={(a) => <ArticleCard key={a.id} article={a} />} /></div>
      {!res.docs.length && <p className="muted">The first articles are on their way.</p>}
      {!gridHasAds(res.docs.length) && <div style={{ marginTop: 40 }}><AdSlot pageType="listing" position="listingCard" /></div>}
      {tags.some((t) => t.articles > 0) && (
        <section style={{ marginTop: 48 }}>
          <h2 className="sub" style={{ marginTop: 0 }}>Browse by tag</h2>
          <TagCloud tags={tags.filter((t) => t.articles > 0)} />
        </section>
      )}
      <nav className="pager" aria-label="Pagination">
        {res.hasPrevPage ? <Link className="btn ghost sm" href={pageHref(page - 1)}>← Newer</Link> : <span />}
        {res.hasNextPage ? <Link className="btn ghost sm" href={pageHref(page + 1)}>Older →</Link> : <span />}
      </nav>
    </div>
  )
}
