import type { Metadata } from 'next'
import Link from 'next/link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { TagCloud, TopicGrid } from '@/components/Taxonomy'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import { pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'Topics: cloud, Microsoft, virtualisation, data & more',
  description: 'Browse Techies Help tools and articles by topic: cloud and infrastructure, Microsoft and identity, virtualisation, data and integration, architecture and security.',
  path: '/topics',
  kicker: 'Topics',
})

export default async function TopicsPage() {
  const [topics, tags] = await Promise.all([getTopicsWithCounts(), getTagsWithCounts()])
  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Topics',
          hasPart: topics.map((t) => ({ '@type': 'CollectionPage', name: t.name, url: absoluteUrl(`/topics/${t.slug}`) })),
        }}
      />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Topics', href: '/topics' }]} />
        <span className="eyebrow">Topics</span>
        <h1>Browse by topic.</h1>
        <p>Every tool and article is filed under one or more topics. Pick the area you’re working in.</p>
      </header>
      <TopicGrid topics={topics} />
      {tags.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><div><span className="eyebrow">Tags</span><h2>More specific subjects</h2></div><Link href="/tags" className="link-arrow">All tags →</Link></div>
          <TagCloud tags={tags} />
        </section>
      )}
    </div>
  )
}
