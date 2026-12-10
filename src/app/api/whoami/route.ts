import { parseIp } from '@/apps/kit/doh'
import { clientIp } from '@/lib/clientIp'
import { siteUrl } from '@/lib/site'

/**
 * "What's my IP" echo (build-handoff-network-tools.md A.3): returns the address this request came from.
 * Inbound only: the server contacts no one. Nothing is logged or stored: there is no logging here, and the
 * deploy steps turn off Caddy's access log for this path.
 *
 * Also served on the IPv4-only and IPv6-only hosts named in WHOAMI_V4_HOST / WHOAMI_V6_HOST
 * (e.g. v4.techieshelp.com with an A record only), so the page can test each protocol separately.
 */
export const dynamic = 'force-dynamic'

const host = (v?: string) => (v && /^[a-z0-9.-]+$/i.test(v) ? v.toLowerCase() : null)

function allowedOrigins(): string[] {
  const u = new URL(siteUrl)
  const bare = u.hostname.replace(/^www\./, '')
  return [`${u.protocol}//${bare}`, `${u.protocol}//www.${bare}`, siteUrl]
}

export async function GET(req: Request) {
  const ip = clientIp(req)
  const parsed = ip ? parseIp(ip) : null
  const origin = req.headers.get('origin')
  const headers: Record<string, string> = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', vary: 'Origin' }
  if (origin && allowedOrigins().includes(origin)) headers['access-control-allow-origin'] = origin
  const body = { ip, family: parsed ? parsed.family : null, hosts: { v4: host(process.env.WHOAMI_V4_HOST), v6: host(process.env.WHOAMI_V6_HOST) } }
  return new Response(JSON.stringify(body), { headers })
}
