import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from '@/components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { Faq, InShort } from '@/components/Blocks'
import { calendarData } from '@/itcal/data'
import { lifecyclePage, nextDeadline, versionRows } from '@/itcal/lifecycle'
import { CERTAINTY_LABEL, MILESTONE_LABEL, displayDate, type ItEvent } from '@/itcal/model'
import { publishedGuides } from '@/itcal/server'
import { faqLd, pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'

/**
 * `/end-of-support/<product>`: every end-of-support date for one product, version by version (IT Calendar handoff
 * §8). Only for products we also have a guide or tool for (`LIFECYCLE_PAGES`), so the page always leads somewhere.
 * Dates, sources and last-checked dates come from the IT Calendar data; expected dates are left out.
 */

const today = () => new Date().toISOString().slice(0, 10)

function load(slug: string) {
  const page = lifecyclePage(slug)
  if (!page) return null
  const data = calendarData(new Date())
  const info = data.products.find((p) => p.id === page.product)
  const name = page.name ?? info?.name ?? page.product
  const { rows, columns } = versionRows(page.product, info, data.events, today())
  if (!rows.length) return null
  const checked = rows.flatMap((r) => Object.values(r.dates)).map((e) => (e as ItEvent).lastChecked).sort().pop()!
  return { page, info, name, rows, columns, checked, next: nextDeadline(rows, today()) }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const d = load(slug)
  if (!d) return {}
  const versions = d.rows.slice(0, 3).map((r) => r.label).join(', ')
  return pageMeta({
    title: `${d.name} end of support dates`,
    description: `Every ${d.name} end-of-support date we track, version by version (${versions}…), with mainstream, extended and paid support end dates, the source for each, and guides to move on.`.slice(0, 158),
    path: `/end-of-support/${slug}`,
    kicker: 'End of support',
  })
}

export default async function LifecyclePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const d = load(slug)
  if (!d) notFound()
  const guides = await publishedGuides()
  const myGuides = d.page.guides.filter((g) => guides[g]).map((g) => ({ href: `/guides/${g}`, label: guides[g]! }))
  const path = `/end-of-support/${slug}`
  const t = today()
  const next = d.next
  const intro = next
    ? `The next ${d.name} deadline is ${next.row.label}: ${MILESTONE_LABEL[next.e.milestone].toLowerCase()} on ${displayDate(next.e)}. This page lists every ${d.name} version we track with its support dates, where each date comes from, and our guides for moving on.`
    : `Every ${d.name} version we track with its support dates and where each date comes from, plus our guides for moving on.`
  const faqs = [
    ...(next ? [{ question: `When does ${d.name} ${next.row.label} reach ${MILESTONE_LABEL[next.e.milestone].toLowerCase()}?`, answer: `${displayDate(next.e)}${next.e.precision === 'day' ? '' : ` (the vendor gives the ${next.e.precision} only)`}. The date is ${CERTAINTY_LABEL[next.e.certainty].toLowerCase()}: ${next.e.certainty === 'confirmed' ? 'the vendor publishes it' : 'the vendor has said so without a dated page'}. Source: ${next.e.source}` }] : []),
    { question: `Where do these ${d.name} dates come from?`, answer: `Each date links to its source, usually the vendor's own lifecycle page or endoflife.date (an open, community-maintained dataset). We last checked them on ${displayDate({ date: d.checked, precision: 'day' })}. Dates that are only expected from a pattern are left out of this page.` },
    { question: `How do I get reminders before ${d.name} support ends?`, answer: `Add ${d.name} to a stack in our free IT Calendar studio and download the stack as a calendar file with reminders, or subscribe to the calendar feed for its category. Nothing you add leaves your browser.` },
  ]
  const url = absoluteUrl(path)
  // Related lifecycle pages, by the name each page uses.
  const related = (d.page.related ?? []).map((slug) => lifecyclePage(slug)).filter((x): x is NonNullable<typeof x> => Boolean(x)).map((x) => ({ slug: x.slug, name: x.name ?? x.product }))
  return (
    <main id="main" className="wrap lifecycle-page">
      <Breadcrumbs items={[{ name: 'End of support', href: '/end-of-support' }, { name: d.name, href: path }]} />
      <h1>{d.name} end of support dates</h1>
      <p className="muted small">Updated {displayDate({ date: d.checked, precision: 'day' })} · {d.rows.length} version{d.rows.length === 1 ? '' : 's'}</p>
      <InShort text={intro} />
      {d.page.note && <p className="lifecycle-note">{d.page.note}</p>}

      <h2 id="versions">Every version</h2>
      <div className="table-scroll">
        <table className="lifecycle-table">
          <caption className="sr-only">{d.name} versions and their support dates</caption>
          <thead><tr><th scope="col">Version</th>{d.columns.map((m) => <th key={m} scope="col">{MILESTONE_LABEL[m]}</th>)}</tr></thead>
          <tbody>
            {d.rows.map((r) => (
              <tr key={r.cycle} className={r.ended ? 'ended' : undefined}>
                <th scope="row">{r.label}{r.ended && <span className="muted small"> (ended)</span>}</th>
                {d.columns.map((m) => {
                  const e = r.dates[m]
                  return <td key={m}>{e ? <><a href={e.source} rel="noopener">{displayDate(e)}</a>{e.certainty !== 'confirmed' && <span className="muted small"> ({CERTAINTY_LABEL[e.certainty].toLowerCase()})</span>}{e.date >= t && m !== 'ga' && e.date <= `${Number(t.slice(0, 4)) + 1}${t.slice(4)}` && <span className="lifecycle-soon"> within a year</span>}</> : <span className="muted">–</span>}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">Each date links to its source. A month or quarter means the vendor gives only that. “Announced” means the vendor has said it without a dated page.</p>

      {(myGuides.length > 0 || d.page.tools?.length || d.page.articles?.length) && (
        <>
          <h2 id="help">Plan the move</h2>
          <ul className="lifecycle-links">
            {myGuides.map((g) => <li key={g.href}><Link href={g.href}>{g.label}</Link> <span className="muted small">guide</span></li>)}
            {d.page.tools?.map((g) => <li key={g.href}><Link href={g.href}>{g.label}</Link> <span className="muted small">tool</span></li>)}
            {d.page.articles?.map((g) => <li key={g.href}><Link href={g.href}>{g.label}</Link> <span className="muted small">article</span></li>)}
          </ul>
        </>
      )}

      {related.length > 0 && (
        <>
          <h2 id="related">Related products</h2>
          <ul className="lifecycle-links">
            {related.map((r) => <li key={r.slug}><Link href={`/end-of-support/${r.slug}`}>{r.name} end of support dates</Link></li>)}
          </ul>
        </>
      )}

      <aside className="studio-hero" aria-label="IT Calendar studio">
        <div className="studio-hero-text">
          <p className="studio-hero-kicker">Studio</p>
          <h2>Track {d.name} with the rest of your stack</h2>
          <p>Build a stack in the free IT Calendar, see what’s at risk on a lifecycle timeline, and add the dates to your calendar with reminders. Your stack stays in your browser.</p>
          <p className="studio-hero-actions"><Link href="/studio/it-calendar" className="btn primary">Open the IT Calendar →</Link><Link href="/this-month-in-it" className="btn ghost">This month in IT</Link></p>
        </div>
      </aside>

      <h2 id="faqs">Questions</h2>
      <Faq items={faqs} />
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'WebPage', '@id': `${url}#page`, url, name: `${d.name} end of support dates`, inLanguage: 'en-GB', dateModified: d.checked, about: { '@type': 'SoftwareApplication', name: d.name, ...(d.info?.vendor ? { author: { '@type': 'Organization', name: d.info.vendor } } : {}) } },
        faqLd(faqs, url),
      ].filter(Boolean) }} />
    </main>
  )
}
