import { getPatchRelease } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'
import { FILTER_DEFAULTS, matches, toCsv, type CveFilter } from '@/patch-tuesday/view'

export const dynamic = 'force-dynamic'

/** The CVE table as CSV (/patch-tuesday/<yyyy-mmm>.csv). Accepts the page's filters (?family=…&flag=…). */
export async function GET(req: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params
  const doc = await getPatchRelease(month)
  const path = `/patch-tuesday/${month}`
  if (!doc) return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } })
  const q = new URL(req.url).searchParams
  const f: CveFilter = { ...FILTER_DEFAULTS }
  for (const k of Object.keys(FILTER_DEFAULTS) as (keyof CveFilter)[]) f[k] = (q.get(k) ?? FILTER_DEFAULTS[k]).slice(0, 100)
  const rows = doc.data.cves.filter((c) => matches(c, f))
  const filtered = rows.length !== doc.data.cves.length
  return new Response('﻿' + toCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="patch-tuesday-${month}${filtered ? '-filtered' : ''}.csv"`,
      'X-Robots-Tag': 'noindex',
      Link: `<${absoluteUrl(path)}>; rel="canonical"`,
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
    },
  })
}
