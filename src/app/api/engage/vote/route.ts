import { countRole, countVote } from '@/lib/itemStats'
import { cleanText, isBot, isDownReason, isItemType, isRole } from '@/lib/engage'
import { itemIsPublic } from '@/lib/engageItems'
import { allow } from '@/lib/rateLimit'
import { getClient } from '@/lib/data'

export const dynamic = 'force-dynamic'

const done = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } })

/**
 * "Was this useful?" (engagement handoff §2). Three kinds of request from <UsefulVote>:
 *   { kind: 'vote', itemType, itemId, value: 1 | -1, changedFrom? }
 *   { kind: 'role', itemType, itemId, role }                       (optional follow-up to a 👍)
 *   { kind: 'feedback', itemType, itemId, reason, text?, role? }   (follow-up to a 👎, creates an improvement task)
 * Nothing personal is stored: the IP is only used in memory, hashed, for rate limits; no user agent is kept.
 */
export async function POST(req: Request) {
  if (isBot(req.headers.get('user-agent'))) return done()
  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return done(400)
  }
  // Honeypot: a hidden field people never fill in.
  if (body.website) return done()
  const { kind, itemType, itemId } = body
  if (!isItemType(itemType) || typeof itemId !== 'string') return done(400)
  if (!allow(req, 'vote:any', 30, 'hour')) return done(429)
  if (!(await itemIsPublic(itemType, itemId))) return done(404)
  const item = `${itemType}:${itemId}`

  if (kind === 'vote') {
    const value = body.value === 1 ? 1 : body.value === -1 ? -1 : null
    if (!value) return done(400)
    const changedFrom = body.changedFrom === 1 || body.changedFrom === -1 ? (body.changedFrom as 1 | -1) : undefined
    if (changedFrom === value) return done()
    // One vote per item per day from the same connection; a change of mind is allowed once.
    if (!allow(req, changedFrom ? `vote-change:${item}` : `vote:${item}`, 1, 'day')) return done(429)
    await countVote(itemType, itemId, value, { changedFrom })
    return done()
  }
  if (kind === 'role') {
    if (!isRole(body.role)) return done(400)
    if (!allow(req, `role:${item}`, 1, 'day')) return done(429)
    await countRole(itemType, itemId, body.role)
    return done()
  }
  if (kind === 'feedback') {
    if (!isDownReason(body.reason)) return done(400)
    if (!allow(req, `feedback:${item}`, 1, 'day')) return done(429)
    const payload = await getClient()
    await payload.create({
      collection: 'improvement-tasks',
      overrideAccess: true,
      data: { itemType, itemId, source: 'readerVote', reason: body.reason, text: cleanText(body.text, 500) || undefined, role: isRole(body.role) ? body.role : undefined, status: 'open' },
    })
    return done()
  }
  return done(400)
}
