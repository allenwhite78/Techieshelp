import { getClient } from '@/lib/data'
import { isBot } from '@/lib/engage'
import { allow } from '@/lib/rateLimit'
import { claimDomain, newToken, txtRecord, type HofEntry } from '@/lib/hallOfFame'

export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })

/**
 * POST /api/domain-health/claim { domain }: start an opt-in Hall of Fame claim (competitive improvements §3).
 * Returns the TXT record to publish. Stores only the domain and a random token; verification and grading happen
 * later in GitHub Actions, never here: this route makes no outbound requests. Abuse limits use the shared
 * in-memory limiter (the IP is only hashed in memory, never stored or logged).
 */
export async function POST(req: Request) {
  if (isBot(req.headers.get('user-agent'))) return json({ error: 'Automated requests aren’t accepted.' }, 403)
  let body: { domain?: unknown }
  try {
    const raw = await req.text()
    if (raw.length > 1000) return json({ error: 'Too long.' }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }
  const c = claimDomain(body?.domain)
  if ('error' in c) return json({ error: c.error }, 400)
  if (!allow(req, 'hof-claim', 5, 'hour') || !allow(req, 'hof-claim-day', 20, 'day')) return json({ error: 'Too many requests for now. Please try again later.' }, 429)

  const payload = await getClient()
  const existing = (await payload.find({ collection: 'hall-of-fame', where: { domain: { equals: c.domain } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as unknown as (HofEntry & { id: string | number }) | undefined
  if (existing?.status === 'listed') return json({ status: 'listed', domain: c.domain })
  if (existing?.status === 'pending') return json({ status: 'pending', domain: c.domain, record: txtRecord(existing.token) })
  const token = newToken()
  const data = { domain: c.domain, token, status: 'pending' as const, note: 'Waiting for the TXT record' }
  // A dropped or expired entry rejoins as a fresh claim, so the 14-day clock starts again.
  if (existing) await payload.delete({ collection: 'hall-of-fame', id: existing.id, overrideAccess: true })
  await payload.create({ collection: 'hall-of-fame', data, overrideAccess: true })
  return json({ status: 'pending', domain: c.domain, record: txtRecord(token) })
}
