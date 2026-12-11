import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { getForAudience } from '@/lib/shelves'
import { ROLES } from '@/lib/roles'
import { pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'

export const revalidate = 3600

export const metadata: Metadata = pageMeta({
  title: 'Browse by role: tools and resources for your job',
  description: 'Free tools, walkthroughs, guides, templates and articles grouped by who they’re for: architects, administrators, engineers, security, developers and IT managers.',
  path: '/for',
  kicker: 'Roles',
})

export default async function RolesIndex() {
  const counts = await Promise.all(ROLES.map(async (r) => (await getForAudience(r.audience)).sections.reduce((n, s) => n + s.total, 0)))
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Browse by role', url: absoluteUrl('/for'), mainEntity: { '@type': 'ItemList', itemListElement: ROLES.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/for/${r.slug}`), name: r.title })) } }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Roles', href: '/for' }]} />
        <span className="eyebrow">Roles</span>
        <h1>Browse by role</h1>
        <p>Everything on Techies Help, grouped by who it’s for.</p>
      </header>
      <ul className="role-grid">
        {ROLES.map((r, i) => (
          <li key={r.slug} className="shelf-card">
            <Link prefetch={false} href={`/for/${r.slug}`}>
              <span className="shelf-top"><span className="eyebrow">{counts[i]} items</span></span>
              <b>{r.name}</b>
              <span className="shelf-sum">{r.inShort}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
