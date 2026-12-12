import { calendarData } from '@/itcal/data'
import { feedEvents, feedIcsEvents, feedList } from '@/itcal/feeds'
import { buildIcs } from '@/lib/ics'

/**
 * Public IT Calendar feeds, e.g. /data/it-calendar/feeds/windows-server.ics (handoff §7). The same file for every
 * subscriber; rebuilt daily. No user data.
 */
export const revalidate = 86400

export async function GET(_req: Request, { params }: { params: Promise<{ feed: string }> }) {
  const { feed } = await params
  const id = feed.replace(/\.ics$/, '')
  const now = new Date()
  const data = calendarData(now)
  const f = feedList(data).find((x) => x.id === id)
  if (!f || !feed.endsWith('.ics')) return new Response('Not found', { status: 404 })
  const ics = buildIcs(feedIcsEvents(feedEvents(data, id, now.toISOString().slice(0, 10)), data), { calendarName: `Techies Help IT Calendar: ${f.name}`, now })
  return new Response(ics, {
    headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400', 'content-disposition': `inline; filename="${id}.ics"`, 'x-robots-tag': 'noindex' },
  })
}
