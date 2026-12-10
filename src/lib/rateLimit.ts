import 'server-only'
import { createHash, randomBytes } from 'node:crypto'

/**
 * In-memory abuse limits for votes and downloads. The visitor's IP is only ever used inside a SHA-256 hash with a
 * random salt that lives in this process's memory and is replaced at the end of each period (an hour for hourly
 * limits, a day for daily ones). It's never written to the database or logs, and a restart forgets everything.
 */
type Period = 'hour' | 'day'
const LEN: Record<Period, number> = { hour: 3_600_000, day: 86_400_000 }
const salts: Record<Period, { bucket: number; salt: Buffer }> = {
  hour: { bucket: -1, salt: randomBytes(32) },
  day: { bucket: -1, salt: randomBytes(32) },
}
const hits = new Map<string, { n: number; until: number }>()

function saltFor(period: Period, now: number): Buffer {
  const bucket = Math.floor(now / LEN[period])
  if (salts[period].bucket !== bucket) salts[period] = { bucket, salt: randomBytes(32) }
  if (hits.size > 50_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k)
  return salts[period].salt
}

function ipOf(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
}

/**
 * Counts one hit for this client against `scope` within the current hour or day.
 * Returns false once more than `max` hits happened in that period.
 */
export function allow(req: Request, scope: string, max: number, period: Period): boolean {
  const now = Date.now()
  const key = createHash('sha256').update(saltFor(period, now)).update(ipOf(req)).update(scope).digest('base64url').slice(0, 22)
  const until = (Math.floor(now / LEN[period]) + 1) * LEN[period]
  const cur = hits.get(key)
  if (!cur || cur.until <= now) {
    hits.set(key, { n: 1, until })
    return true
  }
  cur.n++
  return cur.n <= max
}

/** For tests. */
export function resetLimits() {
  hits.clear()
}
