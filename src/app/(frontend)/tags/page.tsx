import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import { TagCloud } from '@/components/Taxonomy'
import { getTagsWithCounts } from '@/lib/taxonomy'
import { collectionLd, pageMeta } from '@/lib/seo'
import JsonLd from '@/components/JsonLd'

export const metadata: Metadata = pageMeta({
  title: 'All tags',
  description: 'Every subject covered by Techies Help tools and articles, from Exchange and Entra ID to Terraform and subnetting.',
  path: '/tags',
  kicker: 'Tags',
})

export default async function TagsPage() {
  const tags = await getTagsWithCounts()
  const byLetter = new Map<string, typeof tags>()
  for (const t of tags) {
    const k = t.name[0]?.toUpperCase() ?? '#'
    byLetter.set(k, [...(byLetter.get(k) ?? []), t])
  }
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/tags', name: 'All tags', items: tags.map((t) => ({ name: t.name, path: `/tags/${t.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Tags', href: '/tags' }]} />
        <span className="eyebrow">Tags</span>
        <h1>Every subject, A to Z.</h1>
        <p>Tags connect tools and articles about the same thing. Pick one to see everything on it.</p>
      </header>
      <TagCloud tags={[...tags].sort((a, b) => b.apps + b.articles - (a.apps + a.articles))} />
      <div style={{ marginTop: 48, display: 'grid', gap: 24 }}>
        {[...byLetter.entries()].map(([letter, list]) => (
          <section key={letter}>
            <h2 className="mono accent" style={{ fontSize: 18, margin: '0 0 10px' }}>{letter}</h2>
            <TagCloud tags={list} />
          </section>
        ))}
      </div>
    </div>
  )
}
