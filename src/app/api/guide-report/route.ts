import { getClient } from '@/lib/data'
import { isBot } from '@/lib/engage'
import { allow } from '@/lib/rateLimit'
import { dedupeKey, mergeReport, parseReport } from '@/guides/report'

export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })

/**
 * POST /api/guide-report: "Report an outdated step" (setup guides §3.4). Creates or updates one open improvement
 * task per guide + step (source readerReport). Nothing is published. Abuse limits use the shared in-memory limiter
 * (src/lib/rateLimit.ts: the IP is only ever hashed in memory); no IP or user agent is stored or logged.
 */
export async function POST(req: Request) {
  if (isBot(req.headers.get('user-agent'))) return json({ error: 'Automated reports aren’t accepted.' }, 403)
  let body: unknown
  try {
    const raw = await req.text()
    if (raw.length > 4000) return json({ error: 'Too long.' }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }
  const parsed = parseReport(body)
  if (!parsed.ok) return json({ error: parsed.error }, parsed.status)
  const r = parsed.report

  const payload = await getClient()
  const guide = (await payload.find({ collection: 'guides', where: { and: [{ slug: { equals: r.guide } }, { status: { equals: 'published' } }] }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  if (!guide || !(guide.steps ?? []).some((s) => s.key === r.step)) return json({ error: 'That step wasn’t found.' }, 404)

  if (!allow(req, 'guide-report:any', 10, 'hour')) return json({ error: 'Too many reports for now. Please try again later.' }, 429)
  if (!allow(req, `guide-report:${guide.slug}:${r.step}`, 1, 'day')) return json({ error: 'You’ve already reported this step today. Thanks!' }, 429)

  const key = dedupeKey('guide', guide.slug, r.step, 'readerReport')
  const open = (await payload.find({ collection: 'improvement-tasks', where: { and: [{ dedupeKey: { equals: key } }, { status: { in: ['open', 'inProgress'] } }] }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  const data = {
    itemType: 'guide' as const,
    itemId: guide.slug,
    guide: guide.id,
    step: r.step,
    source: 'readerReport' as const,
    signal: 'readerReport' as const,
    reason: r.reason,
    ...(r.text ? { text: r.text } : {}),
    ...(r.email ? { contactEmail: r.email } : {}),
    dedupeKey: key,
    ...mergeReport(open as never, r),
  }
  if (open) await payload.update({ collection: 'improvement-tasks', id: open.id, data, overrideAccess: true })
  else await payload.create({ collection: 'improvement-tasks', data: { ...data, status: 'open' }, overrideAccess: true })
  return json({ ok: true })
}
