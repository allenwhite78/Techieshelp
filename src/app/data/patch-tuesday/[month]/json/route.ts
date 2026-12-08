import { getPatchRelease } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

/** The normalised release as JSON (/patch-tuesday/<yyyy-mmm>.json), for scripts and AI agents. */
export async function GET(_req: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params
  const doc = await getPatchRelease(month)
  const path = `/patch-tuesday/${month}`
  if (!doc) return new Response('{"error":"not found"}', { status: 404, headers: { 'Content-Type': 'application/json', 'X-Robots-Tag': 'noindex' } })
  const body = { source: absoluteUrl(path), licence: absoluteUrl('/patch-tuesday/about#licence'), ...doc.data }
  return new Response(JSON.stringify(body), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Robots-Tag': 'noindex',
      Link: `<${absoluteUrl(path)}>; rel="canonical"`,
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
    },
  })
}
