import type { Metadata } from 'next'
import { absoluteUrl } from '@/lib/site'
import { calendarData } from '@/itcal/data'
import { CERTAINTY_LABEL, MILESTONE_LABEL, displayDate } from '@/itcal/model'
import { parseWidget, widgetEvents, widgetTitle } from '@/itcal/widget'
import { lifecyclePageFor } from '@/itcal/lifecycle'

export const dynamic = 'force-dynamic'
type P = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export const metadata: Metadata = {
  title: 'Upcoming IT deadlines · Techies Help',
  alternates: { canonical: absoluteUrl('/apps/it-deadline-calendar') },
  robots: { index: false, follow: true },
}

const STUDIO = '/apps/it-deadline-calendar'

/** The "upcoming deadlines" widget for other sites to frame (K5): a short dated list and a link back. No analytics. */
export default async function EmbedItCalendar({ searchParams }: P) {
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const data = calendarData(now)
  const byId = new Map(data.products.map((p) => [p.id, p]))
  const o = parseWidget(await searchParams, new Set(byId.keys()))
  const { shown, total } = widgetEvents(data, o, today)
  const title = widgetTitle(o, (id) => byId.get(id)?.name ?? id)
  return (
    <main className="embed-main itcal-widget">
      <h1>{title}</h1>
      {shown.length ? (
        <ol>
          {shown.map((e) => {
            const p = byId.get(e.product)
            const cycle = e.cycle ? p?.cycles.find((c) => c.id === e.cycle)?.label ?? e.cycle : ''
            const page = lifecyclePageFor(e.product)
            const href = absoluteUrl(page ? `/end-of-support/${page.slug}` : STUDIO)
            return (
              <li key={e.id}>
                <time dateTime={e.date}>{displayDate(e)}</time>
                <span>
                  <a href={href} target="_blank" rel="noopener">{e.title ?? `${p?.name ?? e.product}${cycle ? ` ${cycle}` : ''}`}</a>
                  <span className="itcal-widget-meta">{MILESTONE_LABEL[e.milestone]}{e.certainty !== 'confirmed' ? ` · ${CERTAINTY_LABEL[e.certainty].toLowerCase()}` : ''}</span>
                </span>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="itcal-widget-empty">Nothing in the next {o.days} days.</p>
      )}
      <p className="embed-credit">
        {total > shown.length ? `${total - shown.length} more · ` : ''}From the <a href={absoluteUrl(STUDIO)} target="_blank" rel="noopener">IT Calendar on Techies Help</a> · check the vendor before acting
      </p>
    </main>
  )
}
