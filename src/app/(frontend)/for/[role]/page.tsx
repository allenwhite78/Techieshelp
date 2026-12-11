import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { InShort } from '@/components/Blocks'
import { ShelfCard } from '@/components/engage/Shelf'
import { ITEM_TYPE_LABELS } from '@/lib/engage'
import { getForAudience, type RoleSection } from '@/lib/shelves'
import { MIN_INDEXABLE, ROLES, roleBySlug } from '@/lib/roles'
import { pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'

type P = { params: Promise<{ role: string }> }

export const revalidate = 3600
export function generateStaticParams() {
  return ROLES.map((r) => ({ role: r.slug }))
}

const SEE_ALL: Record<RoleSection['collection'], (aud: string) => string | null> = {
  apps: (a) => `/apps?for=${a}`,
  walkthroughs: (a) => `/walkthroughs?for=${a}`,
  guides: () => '/guides',
  templates: (a) => `/templates?for=${a}`,
  'cheat-sheets': (a) => `/cheat-sheets?for=${a}`,
  articles: (a) => `/articles?for=${a}`,
}
const TYPE_OF: Record<RoleSection['collection'], keyof typeof ITEM_TYPE_LABELS> = { apps: 'app', walkthroughs: 'walkthrough', guides: 'guide', templates: 'template', 'cheat-sheets': 'cheat-sheet', articles: 'article' }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = roleBySlug((await params).role)
  if (!r) return {}
  const { sections } = await getForAudience(r.audience)
  const total = sections.reduce((n, s) => n + s.total, 0)
  return pageMeta({ title: r.title, description: r.description, path: `/for/${r.slug}`, kicker: `For ${r.name.toLowerCase()}`, noindex: total < MIN_INDEXABLE })
}

export default async function RoleHub({ params }: P) {
  const r = roleBySlug((await params).role)
  if (!r) notFound()
  const { sections, picks } = await getForAudience(r.audience)
  const total = sections.reduce((n, s) => n + s.total, 0)
  const listed = [...picks, ...sections.flatMap((s) => s.items)].filter((x, i, a) => a.findIndex((y) => y.href === x.href) === i)
  const others = ROLES.filter((o) => o.slug !== r.slug)

  return (
    <div className="wrap">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: r.title,
          description: r.description,
          url: absoluteUrl(`/for/${r.slug}`),
          audience: { '@type': 'Audience', audienceType: r.name },
          mainEntity: { '@type': 'ItemList', numberOfItems: listed.length, itemListElement: listed.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(x.href), name: x.title })) },
        }}
      />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Roles', href: '/for' }, { name: r.name, href: `/for/${r.slug}` }]} />
          <span className="eyebrow">For {r.name.toLowerCase()}</span>
          <h1>{r.title}</h1>
          <p>{total} free tools, walkthroughs, guides, templates and articles picked for {r.name.toLowerCase()}.</p>
        </header>
        <InShort text={r.inShort} />
      </div>

      {picks.length > 0 && (
        <section className="role-sec" aria-labelledby="picks">
          <div className="section-head"><h2 id="picks">Editor’s picks for {r.name.toLowerCase()}</h2></div>
          <ul className="role-grid">{picks.map((x) => <ShelfCard key={x.href} item={x} showPickNote />)}</ul>
        </section>
      )}

      {sections.map((s) => {
        const all = SEE_ALL[s.collection](r.audience)
        const label = ITEM_TYPE_LABELS[TYPE_OF[s.collection]]
        return (
          <section key={s.collection} className="role-sec" aria-labelledby={`sec-${s.collection}`}>
            <div className="section-head">
              <h2 id={`sec-${s.collection}`}>{label} <span className="muted">{s.total}</span></h2>
              {all && s.total > s.items.length && <Link prefetch={false} className="link-arrow" href={all}>See all {s.total} →</Link>}
            </div>
            <ul className="role-grid">{s.items.map((x) => <ShelfCard key={x.href} item={x} />)}</ul>
          </section>
        )
      })}
      {!sections.length && <p className="muted">Nothing tagged for {r.name.toLowerCase()} yet.</p>}

      <section className="role-sec" aria-labelledby="other-roles">
        <h2 id="other-roles" className="sub">Other roles</h2>
        <p className="role-others">{others.map((o) => <Link key={o.slug} prefetch={false} className="chip-btn" href={`/for/${o.slug}`}>{o.name}</Link>)}</p>
      </section>
    </div>
  )
}
