import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import AdSlot from '@/components/AdSlot'
import { AppCard, ArticleCard } from '@/components/Cards'
import { TagCloud, TopicGrid } from '@/components/Taxonomy'
import { getCategory } from '@/lib/data'
import { getAppsWhere, getArticlesWhere, getTagsWithCounts, getTopicsWithCounts, ids } from '@/lib/taxonomy'
import { pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'
import { MIN_INDEXABLE } from '@/lib/roles'
import { getTopicHub } from '@/lib/topicHubs'
import TopicHubPage from '@/topics/HubPage'

type P = { params: Promise<{ slug: string }> }

// /topics/<slug> serves two things: the tool categories (unchanged) and, for any other slug, a topic hub.
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = (await params).slug
  const c = await getCategory(slug)
  if (!c) {
    const hub = await getTopicHub(slug)
    if (!hub) return {}
    return pageMeta({
      title: `${hub.topic.name}: free tools, walkthroughs & guides`,
      description: hub.topic.description || hub.topic.inShort.slice(0, 155),
      path: `/topics/${slug}`,
      kicker: 'Topic',
      noindex: hub.total < MIN_INDEXABLE,
    })
  }
  return pageMeta({
    title: `${c.name}: free tools & articles`,
    description: c.description || `Free tools and practitioner-written articles about ${c.name}.`,
    path: `/topics/${c.slug}`,
    kicker: 'Topic',
  })
}

export default async function TopicPage({ params }: P) {
  const slug = (await params).slug
  const c = await getCategory(slug)
  if (!c) {
    const hub = await getTopicHub(slug)
    if (!hub) notFound()
    return <TopicHubPage hub={hub} />
  }
  const [apps, articles, allTags, topics] = await Promise.all([
    getAppsWhere({ categories: { contains: c.id } }),
    getArticlesWhere({ categories: { contains: c.id } }, 48),
    getTagsWithCounts(),
    getTopicsWithCounts(),
  ])
  // Tags used by content in this topic
  const used = new Set([...apps, ...articles].flatMap((d) => ids(d.tags)))
  const topicTags = allTags.filter((t) => used.has(t.id))
  const others = topics.filter((t) => t.id !== c.id)

  return (
    <div className="wrap" data-accent={c.accent ?? 'cyan'}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: c.name,
          description: c.description ?? undefined,
          url: absoluteUrl(`/topics/${c.slug}`),
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: [...apps.map((a) => `/apps/${a.slug}`), ...articles.map((a) => `/articles/${a.slug}`)].map((u, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(u) })),
          },
        }}
      />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Topics', href: '/topics' }, { name: c.name, href: `/topics/${c.slug}` }]} />
        <span className="eyebrow">{c.icon} Topic</span>
        <h1>{c.name}</h1>
        {c.description && <p>{c.description}</p>}
      </header>

      {apps.length > 0 && (
        <section>
          <div className="section-head" style={{ marginBottom: 20 }}><h2 style={{ fontSize: 26 }}>Tools</h2><Link className="link-arrow" href={`/apps?category=${c.slug}`}>Filter tools →</Link></div>
          <div className="grid">{apps.map((a) => <AppCard key={a.id} app={a} />)}</div>
        </section>
      )}

      <div style={{ marginTop: 40 }}><AdSlot pageType="listing" position="listingCard" categoryIds={[c.id]} /></div>

      <section id="articles" style={{ marginTop: 48 }}>
        <div className="section-head" style={{ marginBottom: 20 }}><h2 style={{ fontSize: 26 }}>Articles</h2></div>
        <div className="grid">{articles.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
        {!articles.length && <p className="muted">No articles in this topic yet.</p>}
      </section>

      {topicTags.length > 0 && (
        <section style={{ marginTop: 48 }}>
          <h2 className="sub" style={{ marginTop: 0 }}>Tags in {c.name}</h2>
          <TagCloud tags={topicTags} />
        </section>
      )}

      {others.length > 0 && (
        <section style={{ marginTop: 48 }}>
          <h2 className="sub" style={{ marginTop: 0 }}>Other topics</h2>
          <TopicGrid topics={others} />
        </section>
      )}
    </div>
  )
}
