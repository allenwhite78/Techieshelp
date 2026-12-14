import type { Metadata } from 'next'
import Link from '@/components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { calendarData } from '@/itcal/data'
import { LIFECYCLE_PAGES, nextDeadline, versionRows } from '@/itcal/lifecycle'
import { MILESTONE_LABEL, displayDate } from '@/itcal/model'
import { collectionLd, pageMeta } from '@/lib/seo'

/** `/end-of-support`: the product lifecycle pages, each with its next deadline. */
export const metadata: Metadata = pageMeta({
  title: 'End of support dates by product',
  description: 'End-of-support dates for Windows Server, SQL Server, VMware ESXi, Ubuntu, Kubernetes, FortiOS and more, version by version, with sources and guides to move on.',
  path: '/end-of-support',
  kicker: 'End of support',
})

export default function EndOfSupportIndex() {
  const data = calendarData(new Date())
  const today = new Date().toISOString().slice(0, 10)
  const items = LIFECYCLE_PAGES.map((p) => {
    const info = data.products.find((x) => x.id === p.product)
    const { rows } = versionRows(p.product, info, data.events, today)
    return { p, name: p.name ?? info?.name ?? p.product, rows, next: nextDeadline(rows, today) }
  }).filter((x) => x.rows.length)
  return (
    <main id="main" className="wrap">
      <Breadcrumbs items={[{ name: 'End of support', href: '/end-of-support' }]} />
      <h1>End of support dates by product</h1>
      <p className="lede">Every version’s support dates for the products we also have guides or tools for, with the source for each date. For everything else, and your own stack, use the <Link href="/studio/it-calendar">IT Calendar</Link>.</p>
      <ul className="lifecycle-index">
        {items.map(({ p, name, rows, next }) => (
          <li key={p.slug} className="card">
            <h2><Link href={`/end-of-support/${p.slug}`}>{name}</Link></h2>
            <p className="muted small">{rows.length} version{rows.length === 1 ? '' : 's'}</p>
            {next ? <p>Next: <b>{next.row.label}</b>, {MILESTONE_LABEL[next.e.milestone].toLowerCase()} on {displayDate(next.e)}</p> : <p className="muted">No upcoming deadlines.</p>}
          </li>
        ))}
      </ul>
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/end-of-support', name: 'End of support dates by product', items: items.map((x) => ({ name: `${x.name} end of support dates`, path: `/end-of-support/${x.p.slug}` })) }) }} />
    </main>
  )
}
