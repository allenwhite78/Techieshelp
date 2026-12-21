/**
 * Turning one beacon into the few coarse facts Site stats keeps (§2). The user agent is read to skip bots and to
 * pick a device class and browser family, then dropped: neither it nor the referrer's full URL is stored.
 */
import { isBot } from '../lib/engage'
import { isStatsEvent, type StatsEvent } from './config'

export type Device = 'mobile' | 'tablet' | 'desktop'
export type Browser = 'Chrome' | 'Edge' | 'Firefox' | 'Safari' | 'Opera' | 'Samsung Internet' | 'Other'

export function deviceOf(ua: string): Device {
  if (/iPad|Tablet|PlayBook|Silk|Kindle|(Android(?!.*Mobile))/i.test(ua)) return 'tablet'
  if (/Mobi|iPhone|iPod|Android|Windows Phone|webOS/i.test(ua)) return 'mobile'
  return 'desktop'
}

export function browserOf(ua: string): Browser {
  if (/SamsungBrowser\//.test(ua)) return 'Samsung Internet'
  if (/Edg(?:e|A|iOS)?\//.test(ua)) return 'Edge'
  if (/OPR\/|Opera/.test(ua)) return 'Opera'
  if (/Firefox\/|FxiOS\//.test(ua)) return 'Firefox'
  if (/Chrome\/|CriOS\//.test(ua)) return 'Chrome'
  if (/Safari\//.test(ua) && /Version\//.test(ua)) return 'Safari'
  return 'Other'
}

/**
 * A page path as we count it: the pathname only (no query or fragment), no trailing slash, at most 200
 * characters. Returns null for anything that isn't a site path.
 */
export function normalisePath(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) return null
  let p = raw.split(/[?#]/)[0]
  try { p = decodeURI(p) } catch { return null }
  if (/[\u0000-\u001f\u007f\s]/.test(p)) return null
  if (p.length > 1) p = p.replace(/\/+$/, '')
  return p.length <= 200 ? p || '/' : null
}

/**
 * The referrer's domain only (`www.` removed), or null for none, our own site, or anything that isn't an
 * http(s) URL. Search and AI assistant referrers keep their domain, e.g. "google.com" or "chatgpt.com".
 */
export function referrerDomain(raw: unknown, ownHost: string): string | null {
  if (typeof raw !== 'string' || !raw) return null
  let u: URL
  try { u = new URL(raw) } catch { return null }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
  const host = u.hostname.toLowerCase().replace(/^www\./, '')
  const own = ownHost.toLowerCase().replace(/^www\./, '')
  if (!host || host === own || host.endsWith(`.${own}`) || host === 'localhost') return null
  return /^[a-z0-9.-]{1,100}$/.test(host) ? host : null
}

export type Hit = {
  day: string
  path: string
  /** The page said it was a 404 (the not-found page marks itself). */
  notFound: boolean
  referrer: string | null
  device: Device
  browser: Browser
  event: StatsEvent | null
  /** The pseudonymous daily visitor hash (§2); never the IP or user agent. */
  visitor: string
}

export type Beacon = { p?: unknown; r?: unknown; e?: unknown; nf?: unknown }

export type Rejection = 'bot' | 'gpc' | 'bad-path' | 'bad-event'

/** Validates a beacon and keeps only coarse facts. `visitor` is computed by the caller from the request. */
export function toHit(b: Beacon, ua: string | null, gpc: boolean, ownHost: string, day: string, visitor: string): Hit | Rejection {
  if (gpc) return 'gpc'
  if (isBot(ua)) return 'bot'
  const path = normalisePath(b.p)
  if (!path) return 'bad-path'
  if (b.e !== undefined && b.e !== null && !isStatsEvent(b.e)) return 'bad-event'
  const event = isStatsEvent(b.e) ? b.e : null
  return {
    day, path, notFound: b.nf === 1 || b.nf === true,
    referrer: event ? null : referrerDomain(b.r, ownHost),
    device: deviceOf(ua ?? ''), browser: browserOf(ua ?? ''), event, visitor,
  }
}
