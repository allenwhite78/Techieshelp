import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { collectionLd, pageMeta } from '@/lib/seo'
import { HUB_MIN_GUIDES, getGuides, getVendors, vendorCounts } from '@/guides/data'
import '@/guides/guides.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const counts = vendorCounts(await getGuides())
  return pageMeta({
    title: 'Setup guides by vendor',
    description: 'Every vendor covered by Techies Help setup guides, from Microsoft and AWS to Fortinet and OPNsense, with the number of step-by-step guides for each.',
    path: '/guides/vendors',
    kicker: 'Setup guides',
    noindex: ![...counts.values()].some((n) => n >= HUB_MIN_GUIDES),
  })
}

export default async function VendorsIndex() {
  const [guides, vendors] = await Promise.all([getGuides(), getVendors()])
  const counts = vendorCounts(guides)
  // Only vendors with at least one published guide (auto-hide).
  const shown = vendors.filter((v) => counts.get(v.slug)).sort((a, b) => (counts.get(b.slug) ?? 0) - (counts.get(a.slug) ?? 0) || a.name.localeCompare(b.name))
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/guides/vendors', name: 'Setup guides by vendor', items: shown.filter((v) => (counts.get(v.slug) ?? 0) >= HUB_MIN_GUIDES).map((v) => ({ name: `${v.name} setup guides`, path: `/guides/vendor/${v.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Guides', href: '/guides' }, { name: 'Vendors', href: '/guides/vendors' }]} />
        <span className="eyebrow">Setup guides</span>
        <h1>Setup guides by vendor</h1>
        <p className="lede">Pick a vendor to see its guides grouped by product, with related tools and walkthroughs.</p>
      </header>
      {shown.length === 0 ? (
        <p className="muted">No guides are published yet. <Link href="/guides">See what’s coming →</Link></p>
      ) : (
        <ul className="gd-vendor-list">
          {shown.map((v) => (
            <li key={v.slug}>
              <Link href={`/guides/vendor/${v.slug}`}><b>{v.name}</b> <span className="muted">· {counts.get(v.slug)} guide{counts.get(v.slug) === 1 ? '' : 's'}</span></Link>
              <p className="muted">{v.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
