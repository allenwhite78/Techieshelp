import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { AppCard, ArticleCard } from '@/components/Cards'
import { TagCloud } from '@/components/Taxonomy'
import { getAppsWhere, getArticlesWhere, getTag, getTagsWithCounts, ids } from '@/lib/taxonomy'
import { collectionLd, pageMeta } from '@/lib/seo'

type P = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = await getTag((await params).slug)
  if (!t) return {}
  const [apps, articles] = await Promise.all([getAppsWhere({ tags: { contains: t.id } }), getArticlesWhere({ tags: { contains: t.id } })])
  return pageMeta({
    title: `${t.name}: tools & articles`,
    description: t.description || `Free tools and articles about ${t.name} on Techies Help.`,
    path: `/tags/${t.slug}`,
    kicker: `#${t.slug}`,
    // thin tag pages (a single item) shouldn't be indexed until they have more content
    noindex: apps.length + articles.length < 2,
  })
}

export default async function TagPage({ params }: P) {
  const t = await getTag((await params).slug)
  if (!t) notFound()
  const [apps, articles, all] = await Promise.all([
    getAppsWhere({ tags: { contains: t.id } }),
    getArticlesWhere({ tags: { contains: t.id } }),
    getTagsWithCounts(),
  ])
  // Related tags = tags that appear alongside this one
  const co = new Set([...apps, ...articles].flatMap((d) => ids(d.tags)).filter((id) => id !== t.id))
  const related = all.filter((x) => co.has(x.id))

  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: `/tags/${t.slug}`, name: t.name, description: t.description, items: [...apps.map((a) => ({ name: a.name, path: `/apps/${a.slug}` })), ...articles.map((a) => ({ name: a.title, path: `/articles/${a.slug}` }))] }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Tags', href: '/tags' }, { name: `#${t.slug}`, href: `/tags/${t.slug}` }]} />
        <span className="eyebrow">Tag</span>
        <h1>{t.name}</h1>
        <p>{t.description || `Tools and articles about ${t.name}.`}</p>
      </header>
      {apps.length > 0 && (
        <section>
          <h2 className="sub" style={{ marginTop: 0 }}>Tools</h2>
          <div className="grid">{apps.map((a) => <AppCard key={a.id} app={a} />)}</div>
        </section>
      )}
      {articles.length > 0 && (
        <section>
          <h2 className="sub">Articles</h2>
          <div className="grid">{articles.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
        </section>
      )}
      {related.length > 0 && (
        <section>
          <h2 className="sub">Related tags</h2>
          <TagCloud tags={related} />
        </section>
      )}
    </div>
  )
}
