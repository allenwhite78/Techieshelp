import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AppCard, ArticleCard } from '@/components/Cards'
import { getApps, getArticles, getCategory } from '@/lib/data'
import { pageMeta } from '@/lib/seo'

type P = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await getCategory((await params).slug)
  if (!c) return {}
  return pageMeta({ title: `${c.name}: tools & articles`, description: c.description || `Tools and articles about ${c.name}.`, path: `/topics/${c.slug}`, kicker: 'Topic' })
}

export default async function TopicPage({ params }: P) {
  const c = await getCategory((await params).slug)
  if (!c) notFound()
  const [articles, apps] = await Promise.all([getArticles({ category: c.id, limit: 24 }), getApps()])
  const topicApps = apps.filter((a) => (typeof a.category === 'object' ? a.category?.id : a.category) === c.id)
  return (
    <div className="wrap" data-accent={c.accent ?? 'cyan'}>
      <header className="page-head">
        <span className="eyebrow">Topic</span>
        <h1>{c.name}</h1>
        {c.description && <p>{c.description}</p>}
      </header>
      {topicApps.length > 0 && (
        <>
          <h2 className="sub" style={{ marginTop: 0 }}>Tools</h2>
          <div className="grid">{topicApps.map((a) => <AppCard key={a.id} app={a} />)}</div>
        </>
      )}
      <h2 className="sub">Articles</h2>
      <div className="grid">{articles.docs.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
      {!articles.docs.length && <p className="muted">No articles in this topic yet.</p>}
    </div>
  )
}
