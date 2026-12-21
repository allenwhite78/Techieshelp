import 'server-only'
import { createHash } from 'node:crypto'
import { clientIp } from '../lib/clientIp'
import { SITE_ID } from './config'

/**
 * The pseudonymous daily visitor hash (§2): hash(daily salt + IP + user agent + site). The only place Site stats
 * reads the IP address. It's used here, inside the hash, and nowhere else: never stored, logged or kept in
 * memory. The salt is random, kept for the current day only, then deleted, so yesterday's hashes can't be
 * linked to today's or recomputed.
 */
export function visitorHash(req: Request, salt: string): string {
  return createHash('sha256')
    .update(salt).update('\u0000')
    .update(clientIp(req) ?? 'unknown').update('\u0000')
    .update(req.headers.get('user-agent') ?? '').update('\u0000')
    .update(SITE_ID)
    .digest('base64url').slice(0, 22)
}
