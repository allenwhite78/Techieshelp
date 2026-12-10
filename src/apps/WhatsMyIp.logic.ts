/**
 * What's My IP & IPv6 Test (build-handoff-network-tools.md A.1 no. 12, A.3, A.6).
 * Our own /api/whoami echo answers on the main site and, once set up, on IPv4-only and IPv6-only host names,
 * so the browser can test each protocol on its own. The server contacts no one and logs nothing.
 */
import { ipScope, parseIp, type ProbeState } from './kit/doh'

export type Echo = { ip: string | null; family: 4 | 6 | null; hosts?: { v4: string | null; v6: string | null } }
export type ProtoState = { state: 'ok' | 'fail' | 'not-set-up' | 'pending'; ip?: string }
export type NetReport = { main: Echo | null; v4: ProtoState; v6: ProtoState; doh: Partial<Record<'cloudflare' | 'google', ProbeState>> | null }

export function readEcho(json: unknown): Echo | null {
  const j = json as Echo
  if (!j || typeof j !== 'object') return null
  const ip = typeof j.ip === 'string' ? parseIp(j.ip) : null
  const host = (h: unknown) => (typeof h === 'string' && /^[a-z0-9.-]+$/i.test(h) ? h : null)
  return { ip: ip?.text ?? null, family: ip ? ip.family : null, hosts: { v4: host(j.hosts?.v4), v6: host(j.hosts?.v6) } }
}

export function describeIp(ip: string): string {
  const p = parseIp(ip)
  if (!p) return ''
  const s = ipScope(p)
  if (s === 'cgnat') return 'This is a carrier-grade NAT address (100.64.0.0/10): your ISP shares one public address between many customers, so inbound connections and port forwarding won’t work.'
  if (s === 'private') return 'A private address: you’re reaching this site through an internal proxy or VPN.'
  return p.family === 6 ? 'Your public IPv6 address. Each device usually has its own, and it often changes for privacy.' : 'Your public IPv4 address. Everyone in your office or home usually shares it, because of NAT.'
}

export type Score = { level: 'ready' | 'partial' | 'not-ready' | 'unknown'; label: string; detail: string }

export function ipv6Readiness(r: NetReport): Score {
  if (r.v6.state === 'not-set-up' || r.v6.state === 'pending') {
    if (r.main?.family === 6) return { level: 'ready', label: 'IPv6 works', detail: 'This page reached us over IPv6, so your connection has working IPv6.' }
    return { level: 'unknown', label: 'IPv6 test coming soon', detail: 'We’re setting up a separate IPv6-only test address. This page reached us over IPv4.' }
  }
  if (r.v6.state === 'ok' && r.v4.state === 'ok') {
    return r.main?.family === 6
      ? { level: 'ready', label: 'Ready: IPv6 and IPv4 both work', detail: 'Your browser prefers IPv6 when a site offers both, which is what you want.' }
      : { level: 'partial', label: 'Both work, but your browser used IPv4', detail: 'IPv6 works, but your browser chose IPv4 for this site. That can happen when IPv6 is slower on your network (browsers race the two).' }
  }
  if (r.v6.state === 'ok') return { level: 'partial', label: 'IPv6 only', detail: 'IPv6 works but IPv4 didn’t answer. You may be on an IPv6-only network with NAT64.' }
  return { level: 'not-ready', label: 'No IPv6', detail: 'Your connection doesn’t have working IPv6. Many ISPs and most mobile networks offer it; check your router’s settings or ask your ISP.' }
}

export const SAMPLE_REPORT: NetReport = {
  main: { ip: '2001:db8:85a3::8a2e:370:7334', family: 6, hosts: { v4: 'v4.example.com', v6: 'v6.example.com' } },
  v4: { state: 'ok', ip: '203.0.113.45' },
  v6: { state: 'ok', ip: '2001:db8:85a3::8a2e:370:7334' },
  doh: { cloudflare: 'ok', google: 'ok' },
}
