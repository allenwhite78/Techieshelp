import { getClient } from '@/lib/data'
import { isEditor } from '@/access'
import { checkSize, collectorStatus, currentSettings } from '@/stats/collector'
import { runMaintenance } from '@/stats/maintenance'
import { dashboard } from '@/stats/report'
import { clearStats, compact, exportCsv, log, recentLog, sizeReport } from '@/stats/store'

export const dynamic = 'force-dynamic'

/**
 * Admin-only controls for Engagement → Site stats → Settings (§4): status and size, CSV export, clearing and
 * "run the nightly job now". Signed-in editors only (bots are refused); nothing here runs on a public request.
 */
async function admin(req: Request): Promise<{ who: string } | null> {
  const payload = await getClient()
  const { user } = await payload.auth({ headers: req.headers })
  if (!user || !isEditor(user as { role?: string })) return null
  return { who: String((user as { email?: string }).email ?? `user ${user.id}`) }
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
const ISO = /^\d{4}-\d{2}-\d{2}$/
const validDay = (s: unknown): s is string => typeof s === 'string' && ISO.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))

export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const me = await admin(req)
  if (!me) return json({ error: 'Admins only.' }, 403)
  const { action } = await params
  if (action === 'status') {
    const s = await currentSettings(true)
    return json({ settings: s, size: await sizeReport(s.capMb), log: await recentLog(), collector: collectorStatus() })
  }
  if (action === 'dashboard') {
    const u = new URL(req.url)
    const from = u.searchParams.get('from'), to = u.searchParams.get('to')
    if (!validDay(from) || !validDay(to) || from > to) return json({ error: 'Choose a valid date range.' }, 400)
    if (Date.parse(to) - Date.parse(from) > 3700 * 86_400_000) return json({ error: 'Choose ten years or less.' }, 400)
    const payload = await getClient()
    const legacy = await payload.find({ collection: 'legacy-hits', sort: '-hits', limit: 15, depth: 0, overrideAccess: true })
      .then((r) => r.docs.map((d) => ({ path: String(d.path), hits: Number(d.hits ?? 0), lastSeen: (d.lastSeen as string | null | undefined) ?? null })))
      .catch(() => [])
    return json(await dashboard({ from, to }, legacy))
  }
  if (action === 'export') {
    const u = new URL(req.url)
    const from = u.searchParams.get('from'), to = u.searchParams.get('to')
    if (!validDay(from) || !validDay(to) || from > to) return json({ error: 'Choose a valid date range.' }, 400)
    await log('export', me.who, `Exported ${from} to ${to} as CSV.`)
    const gen = exportCsv(from, to)
    const enc = new TextEncoder()
    const stream = new ReadableStream<Uint8Array>({
      async pull(c) { const n = await gen.next(); if (n.done) c.close(); else c.enqueue(enc.encode(n.value)) },
    })
    return new Response(stream, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="site-stats-${from}-to-${to}.csv"`, 'cache-control': 'no-store' } })
  }
  return json({ error: 'Unknown action.' }, 404)
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const me = await admin(req)
  if (!me) return json({ error: 'Admins only.' }, 403)
  const { action } = await params
  let body: Record<string, unknown> = {}
  try { body = (await req.json()) as Record<string, unknown> } catch { /* empty body */ }
  if (action === 'run') {
    const r = await runMaintenance(await currentSettings(true), me.who)
    return json({ ok: true, result: r })
  }
  if (action === 'clear') {
    if (body.confirm !== 'DELETE') return json({ error: 'Type DELETE to confirm.' }, 400)
    const all = body.range === 'all'
    const from = body.from, to = body.to
    if (!all && (!validDay(from) || !validDay(to) || from > to)) return json({ error: 'Choose a valid date range.' }, 400)
    const itemStats = body.itemStats === true
    const r = await clearStats(all ? 'all' : { from: from as string, to: to as string }, itemStats)
    if (!all) await compact()
    await log('clear', me.who, `${all ? 'Cleared all site stats' : `Cleared ${from} to ${to}`}: ${r.rows} rows${itemStats ? ', and item stats views and uses' : ''}.`)
    await checkSize()
    return json({ ok: true, rows: r.rows })
  }
  return json({ error: 'Unknown action.' }, 404)
}
