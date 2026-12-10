import { parseIp } from '../apps/kit/doh'

/**
 * The visitor's address as seen by our server, for the What's My IP echo only. Prefers Cloudflare's header,
 * then the last X-Forwarded-For entry (the one our own proxy, Caddy, adds), then X-Real-IP.
 */
export function clientIp(req: Request): string | null {
  const cf = req.headers.get('cf-connecting-ip')
  const xff = (req.headers.get('x-forwarded-for') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  for (const c of [cf, xff[xff.length - 1], req.headers.get('x-real-ip')]) {
    const ip = c ? parseIp(c) : null
    if (ip) return ip.text
  }
  return null
}
