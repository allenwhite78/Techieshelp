import Link from '@/components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { InShort } from '@/components/Blocks'
import { calendarData } from '../data'
import { lifecyclePageFor } from '../lifecycle'
import { CERTAINTY_LABEL, MILESTONE_LABEL, displayDate, type ItEvent, type ProductInfo } from '../model'
import { addMonths, monthCount, monthLabel, monthRange, monthSections } from '../month'
import { absoluteUrl } from '@/lib/site'

const name = (e: ItEvent, products: Map<string, ProductInfo>) => {
  const p = products.get(e.product)
  const c = e.cycle ? p?.cycles.find((x) => x.id === e.cycle)?.label.replace(/\s*\(\)\s*$/, '') ?? e.cycle : ''
  return `${p?.name ?? e.product}${c ? ` ${c}` : ''}`
}

function Item({ e, products, published }: { e: ItEvent; products: Map<string, ProductInfo>; published: Record<string, string> }) {
  const lp = lifecyclePageFor(e.product)
  const help = (e.help ?? []).filter((h) => !h.href.startsWith('/guides/') || published[h.href.slice(8)])
  return (
    <li>
      <span className="month-date">{displayDate(e)}</span>
      <span>
        <b>{name(e, products)}</b>: {MILESTONE_LABEL[e.milestone].toLowerCase()}{e.certainty !== 'confirmed' && <span className="muted small"> ({CERTAINTY_LABEL[e.certainty].toLowerCase()})</span>}
        {e.notes && <span className="muted"> {e.notes}</span>}
        <span className="month-links">
          {help.map((h) => <Link key={h.href} href={h.href}>{h.label}</Link>)}
          {lp && <Link href={`/end-of-support/${lp.slug}`}>All {lp.name ?? products.get(e.product)?.name} dates</Link>}
          <a href={e.source} rel="noopener">Source</a>
        </span>
      </span>
    </li>
  )
}

/** "This month in IT" for one month (handoff §8): built from the IT Calendar data on each request (cached by the CDN for a day). */
export default function MonthPage({ month, current, published }: { month: string; current: boolean; published: Record<string, string> }) {
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const data = calendarData(now)
  const products = new Map(data.products.map((p) => [p.id, p]))
  const sections = monthSections(data.events, month)
  const label = monthLabel(month)
  const range = monthRange(today)
  const prev = addMonths(month, -1)
  const next = addMonths(month, 1)
  const total = monthCount(data.events, month)
  const ends = sections.find((s) => s.id === 'ends')
  // The summary names the dates we can help with first (a guide, tool or lifecycle page), then the rest by date.
  const rank = (e: ItEvent) => (e.help?.length ? 0 : lifecyclePageFor(e.product) ? 1 : 2)
  const highlightsEnd = [...(ends?.highlights ?? [])].sort((a, b) => rank(a) - rank(b) || a.date.localeCompare(b.date)).slice(0, 3).map((e) => name(e, products))
  const path = current ? '/this-month-in-it' : `/this-month-in-it/${month}`
  const summary = `${total} IT end-of-support, release and regulation date${total === 1 ? '' : 's'} fall in ${label}${highlightsEnd.length ? `, including ${highlightsEnd.join(', ')}` : ''}. Each links to its source and, where we have one, a guide to act on it.`
  return (
    <main id="main" className="wrap month-page">
      <Breadcrumbs items={[{ name: 'This month in IT', href: '/this-month-in-it' }, ...(current ? [] : [{ name: label, href: path }])]} />
      <h1>This month in IT: {label}</h1>
      <InShort text={summary} />
      <nav className="month-nav" aria-label="Other months">
        {range.includes(prev) ? <Link href={`/this-month-in-it/${prev}`}>← {monthLabel(prev)}</Link> : <span />}
        {range.includes(next) ? <Link href={`/this-month-in-it/${next}`}>{monthLabel(next)} →</Link> : <span />}
      </nav>
      {sections.map((s) => (
        <section key={s.id} aria-labelledby={`h-${s.id}`}>
          <h2 id={`h-${s.id}`}>{s.title}</h2>
          {s.highlights.length > 0 && <ul className="month-list">{s.highlights.map((e) => <Item key={e.id} e={e} products={products} published={published} />)}</ul>}
          {s.others.length > 0 && (
            <details className="month-more">
              <summary>{s.highlights.length ? 'Also' : 'Everything'} {s.title.toLowerCase()} this month ({s.others.reduce((a, c) => a + c.events.length, 0)}, by category)</summary>
              {s.others.map((c) => (
                <div key={c.category}>
                  <h3>{c.label}</h3>
                  <ul className="month-list compact">{c.events.map((e) => <Item key={e.id} e={e} products={products} published={published} />)}</ul>
                </div>
              ))}
            </details>
          )}
        </section>
      ))}
      {!sections.length && <p>No dates in this month yet.</p>}
      <aside className="studio-hero" aria-label="IT Calendar studio">
        <div className="studio-hero-text">
          <p className="studio-hero-kicker">Studio</p>
          <h2>Just the dates for what you run</h2>
          <p>Pick your products in the free IT Calendar to see only your dates, a lifecycle timeline and what’s at risk, then add them to your calendar or export a report.</p>
          <p className="studio-hero-actions"><Link href="/studio/it-calendar" className="btn primary">Open the IT Calendar →</Link><Link href="/end-of-support" className="btn ghost">End of support by product</Link></p>
        </div>
      </aside>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', url: absoluteUrl(path), name: `This month in IT: ${label}`, inLanguage: 'en-GB', dateModified: today, description: summary }} />
    </main>
  )
}
