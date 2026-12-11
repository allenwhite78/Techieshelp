import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import { AppCard, ArticleCard } from '@/components/Cards'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import { TagChips, TopicChips } from '@/components/Taxonomy'
import { search } from '@/lib/data'
import { pageMeta } from '@/lib/seo'

export const metadata: Metadata = pageMeta({ title: 'Search', description: 'Search Techies Help tools, walkthroughs, Patch Tuesday months and articles.', path: '/search', noindex: true })

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 100)
  const res = q ? await search(q) : null
  return (
    <div className="wrap">
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Search', href: '/search' }]} /><span className="eyebrow">Search</span><h1>Find a tool, walkthrough or article</h1></header>
      <form className="search-form" action="/search" role="search">
        <input name="q" defaultValue={q} placeholder="e.g. subnet, certificate, VMware" aria-label="Search" autoFocus />
        <button className="btn primary" type="submit">Search</button>
      </form>
      {res && (
        <div style={{ marginTop: 40 }}>
          {!res.apps.length && !res.articles.length && !res.walkthroughs.length && !res.patches.length && !res.tags.length && !res.categories.length && <p className="muted">No results for “{q}”.</p>}
          {(res.categories.length > 0 || res.tags.length > 0) && (
            <div style={{ display: 'grid', gap: 8 }}><TopicChips items={res.categories} label /><TagChips items={res.tags} label /></div>
          )}
          {res.apps.length > 0 && <><h2 className="sub">Tools</h2><div className="grid">{res.apps.map((a) => <AppCard key={a.id} app={a} />)}</div></>}
          {res.walkthroughs.length > 0 && <><h2 className="sub">Walkthroughs</h2><div className="wt-grid">{res.walkthroughs.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div></>}
          {res.patches.length > 0 && <><h2 className="sub">Patch Tuesday</h2><ul>{res.patches.map((p) => <li key={p.slug}><Link href={`/patch-tuesday/${p.slug}`}>{p.title}</Link></li>)}</ul></>}
          {res.articles.length > 0 && <><h2 className="sub">Articles</h2><div className="grid">{res.articles.map((a) => <ArticleCard key={a.id} article={a} />)}</div></>}
        </div>
      )}
    </div>
  )
}
