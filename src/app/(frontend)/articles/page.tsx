import type { Metadata } from 'next'
import Link from 'next/link'
import { ArticleCard } from '@/components/Cards'
import AdSlot from '@/components/AdSlot'
import { getArticles, getCategories } from '@/lib/data'
import { pageMeta } from '@/lib/seo'

export const metadata: Metadata = pageMeta({
  title: 'Articles: what’s happening in tech, explained by a practitioner',
  description: 'Plain-English analysis of cloud, Microsoft, virtualisation, data and architecture news — what it means for the people who run IT.',
  path: '/articles',
  kicker: 'Insight',
})

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const [res, cats] = await Promise.all([getArticles({ limit: 12, page }), getCategories()])
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow">Insight</span>
        <h1>What’s happening in tech — and what it means for you.</h1>
        <p>Analysis from a working solutions architect. No churnalism, no AI filler — just what’s worth knowing and what to do about it.</p>
      </header>
      <nav className="filters" aria-label="Topics">
        <Link href="/articles" aria-current="true">All</Link>
        {cats.map((c) => <Link key={c.id} href={`/topics/${c.slug}`}>{c.name}</Link>)}
      </nav>
      <div className="grid">{res.docs.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
      {!res.docs.length && <p className="muted">The first articles are on their way.</p>}
      <div style={{ marginTop: 40 }}><AdSlot slot="listing-inline" /></div>
      <nav className="pager" aria-label="Pagination">
        {res.hasPrevPage ? <Link className="btn ghost sm" href={`/articles?page=${page - 1}`}>← Newer</Link> : <span />}
        {res.hasNextPage ? <Link className="btn ghost sm" href={`/articles?page=${page + 1}`}>Older →</Link> : <span />}
      </nav>
    </div>
  )
}
