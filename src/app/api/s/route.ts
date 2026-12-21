import { isBot } from '@/lib/engage'
import { allow } from '@/lib/rateLimit'
import { siteUrl } from '@/lib/site'
import { toHit, type Beacon } from '@/stats/classify'
import { collecting, enqueue, todaysSalt } from '@/stats/collector'
import { MAX_BODY_BYTES } from '@/stats/config'
import { todayUtc } from '@/stats/dates'
import { visitorHash } from '@/stats/visitor'

export const dynamic = 'force-dynamic'

/** Always 204, with nothing in the body and no cookie, whatever happens: the page never waits for or sees stats. */
const done = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
const OWN_HOST = new URL(siteUrl).hostname

/**
 * Site stats beacon (claude/proposal-site-stats.md §2–§3). Receives `{ p: path, r?: referrer, e?: event, nf?: 1 }`
 * from navigator.sendBeacon, keeps only coarse facts and a daily visitor hash, and adds them to the in-memory
 * buffer. Dropped silently: when collection is off or paused, for Global Privacy Control, bots, bodies over 1 KB,
 * unknown events and connections over the rate limit.
 */
export async function POST(req: Request) {
  if (!collecting()) return done()
  if (req.headers.get('sec-gpc') === '1') return done()
  const ua = req.headers.get('user-agent')
  if (isBot(ua)) return done()
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return done()
  let body: Beacon
  try {
    const text = await req.text()
    if (text.length > MAX_BODY_BYTES) return done()
    body = JSON.parse(text) as Beacon
    if (!body || typeof body !== 'object') return done()
  } catch {
    return done()
  }
  if (!allow(req, 'site-stats', 3000, 'hour')) return done()
  try {
    const day = todayUtc()
    const hit = toHit(body, ua, false, OWN_HOST, day, visitorHash(req, await todaysSalt(day)))
    if (typeof hit !== 'string') enqueue(hit)
  } catch {
    // Never let stats affect the response.
  }
  return done()
}
