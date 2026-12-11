import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { TagCloud, TopicGrid } from '@/components/Taxonomy'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import { collectionLd, pageMeta } from '@/lib/seo'
import { getTopicCounts } from '@/lib/topicHubs'

export const metadata: Metadata = pageMeta({
  title: 'Topics: cloud, Microsoft, virtualisation, data & more',
  description: 'Browse Techies Help tools and articles by topic: cloud and infrastructure, Microsoft and identity, virtualisation, data and integration, architecture and security.',
  path: '/topics',
  kicker: 'Topics',
})

export default async function TopicsPage() {
  const [topics, tags, hubs] = await Promise.all([getTopicsWithCounts(), getTagsWithCounts(), getTopicCounts()])
  const shownHubs = hubs.filter((h) => h.total > 0)
  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          ...collectionLd({ path: '/topics', name: 'Topics', items: [...topics.map((t) => ({ name: t.name, path: `/topics/${t.slug}` })), ...shownHubs.map((h) => ({ name: h.name, path: `/topics/${h.slug}` }))] }),
        }}
      />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Topics', href: '/topics' }]} />
        <span className="eyebrow">Topics</span>
        <h1>Browse by topic.</h1>
        <p>Every tool and article is filed under one or more topics. Pick the area you’re working in.</p>
      </header>
      <TopicGrid topics={topics} />
      {shownHubs.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }} aria-labelledby="hubs">
          <div className="section-head"><div><span className="eyebrow">Hubs</span><h2 id="hubs">Products, platforms and frameworks</h2></div></div>
          <ul className="hub-list">
            {shownHubs.map((h) => (
              <li key={h.slug}>
                <Link prefetch={false} href={`/topics/${h.slug}`}>
                  <span className="hub-ic" aria-hidden="true">{h.icon}</span>
                  <span className="hub-name">{h.name}</span>
                  <span className="hub-n muted">{h.total}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {tags.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><div><span className="eyebrow">Tags</span><h2>More specific subjects</h2></div><Link href="/tags" className="link-arrow">All tags →</Link></div>
          <TagCloud tags={tags} />
        </section>
      )}
    </div>
  )
}
