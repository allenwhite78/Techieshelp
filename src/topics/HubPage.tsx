import Link from '../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { InShort } from '@/components/Blocks'
import { ShelfCard } from '@/components/engage/Shelf'
import { ITEM_TYPE_LABELS } from '@/lib/engage'
import type { TopicHub } from '@/lib/topicHubs'
import { absoluteUrl } from '@/lib/site'
import type { TopicCollection } from './match'
import CategoryLinks from '@/components/CategoryLinks'
import { CATEGORY_FOR_HUB } from '@/lib/newCategories'

const TYPE_OF: Record<TopicCollection, keyof typeof ITEM_TYPE_LABELS> = { apps: 'app', walkthroughs: 'walkthrough', guides: 'guide', templates: 'template', 'cheat-sheets': 'cheat-sheet', articles: 'article' }
export const SHOWN = 6

/** A topic hub (navigation handoff §5.1): In short, Start here, sections by type, links and related topics. */
export default function TopicHubPage({ hub }: { hub: TopicHub }) {
  const { topic, sections, startHere, total, related } = hub
  const slug = topic.slug ?? ''
  const listed = [...startHere, ...sections.flatMap((s) => s.items.slice(0, SHOWN))].filter((x, i, a) => a.findIndex((y) => y.href === x.href) === i)
  const links = (topic.links ?? []).filter((l) => l.label && l.href)

  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: topic.name,
          description: topic.description || topic.inShort,
          url: absoluteUrl(`/topics/${slug}`),
          about: { '@type': 'Thing', name: topic.name },
          mainEntity: { '@type': 'ItemList', numberOfItems: listed.length, itemListElement: listed.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(x.href), name: x.title })) },
        }}
      />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Topics', href: '/topics' }, { name: topic.name, href: `/topics/${slug}` }]} />
          <h1>{topic.name}</h1>
          <p>{total} free {total === 1 ? "resource" : "resources"} in this hub, from tools and walkthroughs to templates and articles.</p>
        </header>
        <InShort text={topic.inShort} />
        {CATEGORY_FOR_HUB[slug] && <CategoryLinks category={CATEGORY_FOR_HUB[slug]} />}
      </div>

      {startHere.length > 0 && (
        <section className="role-sec" aria-labelledby="start-here">
          <div className="section-head"><h2 id="start-here">Start here</h2></div>
          <ul className="role-grid">{startHere.map((x) => <ShelfCard key={x.href} item={x} />)}</ul>
        </section>
      )}

      {sections.map((s) => {
        const label = ITEM_TYPE_LABELS[TYPE_OF[s.collection]]
        const rest = s.items.slice(SHOWN)
        return (
          <section key={s.collection} className="role-sec" aria-labelledby={`sec-${s.collection}`}>
            <div className="section-head"><h2 id={`sec-${s.collection}`}>{label} <span className="muted">{s.total}</span></h2></div>
            <ul className="role-grid">{s.items.slice(0, SHOWN).map((x) => <ShelfCard key={x.href} item={x} />)}</ul>
            {rest.length > 0 && (
              <details className="hub-more">
                <summary>See all {s.total} {label.toLowerCase()}</summary>
                <ul className="role-grid">{rest.map((x) => <ShelfCard key={x.href} item={x} />)}</ul>
              </details>
            )}
          </section>
        )
      })}
      {!sections.length && <p className="muted">Nothing in this topic yet.</p>}

      {links.length > 0 && (
        <section className="role-sec" aria-labelledby="also">
          <h2 id="also" className="sub">Also on Techies Help</h2>
          <p className="role-others">{links.map((l) => <Link key={l.href} prefetch={false} className="chip-btn" href={l.href}>{l.label}</Link>)}</p>
        </section>
      )}

      {related.length > 0 && (
        <section className="role-sec" aria-labelledby="related-topics">
          <h2 id="related-topics" className="sub">Related topics</h2>
          <p className="role-others">{related.map((t) => <Link key={t.slug} prefetch={false} className="chip-btn" href={`/topics/${t.slug}`}>{t.icon} {t.name}</Link>)}</p>
        </section>
      )}
    </div>
  )
}
