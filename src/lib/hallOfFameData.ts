import 'server-only'
import { getClient } from './data'
import { cachedQuery } from './contentCache'

export type ListedDomain = { domain: string; score: number | null; verifiedAt: string | null; lastCheckedAt: string | null }

/** Listed Hall of Fame domains, newest first. Never selects the token. Cached like other shared lists (5 minutes). */
export const getHallOfFame = cachedQuery('hall-of-fame', async (): Promise<ListedDomain[]> => {
  const payload = await getClient()
  const res = await payload.find({ collection: 'hall-of-fame', where: { status: { equals: 'listed' } }, sort: '-verifiedAt', limit: 1000, depth: 0, overrideAccess: true, select: { domain: true, score: true, verifiedAt: true, lastCheckedAt: true } })
  return res.docs.map((d) => ({ domain: d.domain, score: d.score ?? null, verifiedAt: d.verifiedAt ?? null, lastCheckedAt: d.lastCheckedAt ?? null }))
})
