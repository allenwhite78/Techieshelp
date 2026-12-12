import { getClient } from '@/lib/data'
import { isBot } from '@/lib/engage'
import { allow } from '@/lib/rateLimit'
import { calendarData } from '@/itcal/data'
import { REPORT_ITEM, parseDateReport, reportKey } from '@/itcal/report'

export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
let ids: Set<string> | null = null

/**
 * POST /api/itcal-report: "Report a wrong date" in the IT Calendar studio. Creates or updates one open improvement
 * task per event. Nothing is published. Rate-limited with the shared in-memory limiter; no IP or user agent stored.
 */
export async function POST(req: Request) {
  if (isBot(req.headers.get('user-agent'))) return json({ error: 'Automated reports aren’t accepted.' }, 403)
  let body: unknown
  try {
    const raw = await req.text()
    if (raw.length > 2000) return json({ error: 'Too long.' }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }
  ids ??= new Set(calendarData().events.map((e) => e.id))
  const parsed = parseDateReport(body, ids)
  if (!parsed.ok) return json({ error: parsed.error }, parsed.status)
  const r = parsed.report
  if (!allow(req, 'itcal-report:any', 10, 'hour')) return json({ error: 'Too many reports for now. Please try again later.' }, 429)
  if (!allow(req, `itcal-report:${r.event}`, 1, 'day')) return json({ error: 'You’ve already reported this date today. Thanks!' }, 429)

  const payload = await getClient()
  const key = reportKey(r.event)
  const open = (await payload.find({ collection: 'improvement-tasks', where: { and: [{ dedupeKey: { equals: key } }, { status: { in: ['open', 'inProgress'] } }] }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number | string; reports?: number | null; evidence?: { reports?: unknown[] } | null } | undefined
  const reports = (open?.reports ?? 0) + 1
  const notes = [{ at: new Date().toISOString(), text: r.text }, ...((open?.evidence?.reports as unknown[]) ?? [])].slice(0, 20)
  const data = {
    ...REPORT_ITEM,
    step: r.event,
    source: 'readerReport' as const,
    signal: 'readerReport' as const,
    reason: 'outdated' as const,
    text: `IT Calendar date ${r.event}: ${r.text}`,
    dedupeKey: key,
    reports,
    severity: (reports >= 3 ? 'high' : 'medium') as 'high' | 'medium',
    evidence: { reports: notes },
  }
  if (open) await payload.update({ collection: 'improvement-tasks', id: open.id, data, overrideAccess: true })
  else await payload.create({ collection: 'improvement-tasks', data: { ...data, status: 'open' }, overrideAccess: true })
  return json({ ok: true })
}
