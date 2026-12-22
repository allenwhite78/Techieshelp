/**
 * Generate and decode UUIDs (RFC 9562) and ULIDs. Randomness comes from crypto.getRandomValues.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'RFC 9562: UUIDs', url: 'https://www.rfc-editor.org/rfc/rfc9562' },
  { label: 'ULID specification', url: 'https://github.com/ulid/spec' },
]
/** Standards the tool implements, for the About panel. */
export const STANDARDS = ['RFC 9562 (UUID)', 'ULID']

export type Rand = (n: number) => Uint8Array
export const cryptoRand: Rand = (n) => crypto.getRandomValues(new Uint8Array(n))

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
const fmt = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`

export function uuidV4(rand: Rand = cryptoRand): string {
  const b = rand(16)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  return fmt(hex(b))
}

/** UUID v7: 48-bit Unix milliseconds, then random bits. Sorts by creation time. */
export function uuidV7(ms = Date.now(), rand: Rand = cryptoRand): string {
  const b = rand(16)
  const t = BigInt(Math.floor(ms))
  for (let i = 0; i < 6; i++) b[i] = Number((t >> BigInt(8 * (5 - i))) & 0xffn)
  b[6] = (b[6] & 0x0f) | 0x70
  b[8] = (b[8] & 0x3f) | 0x80
  return fmt(hex(b))
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** ULID: 10 characters of time (ms) + 16 of randomness, Crockford base32. */
export function ulid(ms = Date.now(), rand: Rand = cryptoRand): string {
  let t = Math.floor(ms)
  let time = ''
  for (let i = 0; i < 10; i++) { time = CROCKFORD[t % 32] + time; t = Math.floor(t / 32) }
  const r = rand(16)
  let random = ''
  for (let i = 0; i < 16; i++) random += CROCKFORD[r[i] % 32]
  return time + random
}

export type Format = 'standard' | 'upper' | 'braces' | 'nohyphens' | 'urn'
export function formatUuid(u: string, f: Format): string {
  if (f === 'upper') return u.toUpperCase()
  if (f === 'braces') return `{${u}}`
  if (f === 'nohyphens') return u.replace(/-/g, '')
  if (f === 'urn') return `urn:uuid:${u}`
  return u
}

export type Decoded =
  | { kind: 'uuid'; canonical: string; version: number; variant: string; versionName: string; time?: Date; note?: string }
  | { kind: 'ulid'; canonical: string; time: Date }
  | { kind: 'error'; message: string }

const VERSIONS: Record<number, string> = {
  1: 'Time-based (MAC address and timestamp)', 2: 'DCE security', 3: 'Name-based (MD5)', 4: 'Random', 5: 'Name-based (SHA-1)',
  6: 'Reordered time-based', 7: 'Unix time-ordered', 8: 'Custom / vendor-specific',
}
const GREGORIAN_OFFSET = 122192928000000000n // 100 ns intervals between 1582-10-15 and 1970-01-01

export function decode(input: string): Decoded {
  const s = input.trim().replace(/^urn:uuid:/i, '').replace(/^\{|\}$/g, '')
  if (s.length === 26) {
    if (!/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(s)) return { kind: 'error', message: 'ULIDs are 26 Crockford base32 characters (no I, L, O or U) and start with 0–7.' }
    const up = s.toUpperCase()
    let t = 0
    for (const c of up.slice(0, 10)) {
      const v = CROCKFORD.indexOf(c)
      if (v < 0) return { kind: 'error', message: `“${c}” isn’t a valid ULID character.` }
      t = t * 32 + v
    }
    return { kind: 'ulid', canonical: up, time: new Date(t) }
  }
  const h = s.replace(/-/g, '').toLowerCase()
  if (!/^[0-9a-f]{32}$/.test(h)) return { kind: 'error', message: 'Not a UUID (32 hex digits) or a ULID (26 Crockford base32 characters).' }
  const canonical = fmt(h)
  if (/^0+$/.test(h)) return { kind: 'uuid', canonical, version: 0, variant: 'Nil', versionName: 'Nil UUID (all zeros)' }
  if (/^f+$/.test(h)) return { kind: 'uuid', canonical, version: 15, variant: 'Max', versionName: 'Max UUID (all ones)' }
  const version = parseInt(h[12], 16)
  const v = parseInt(h[16], 16)
  const variant = v < 8 ? 'NCS (reserved, backward compatibility)' : v < 12 ? 'RFC 9562 (standard)' : v < 14 ? 'Microsoft (legacy GUID)' : 'Reserved'
  const out: Decoded = { kind: 'uuid', canonical, version, variant, versionName: VERSIONS[version] ?? 'Unknown version' }
  if (variant.startsWith('RFC')) {
    if (version === 1) {
      const ts = (BigInt('0x' + h.slice(13, 16)) << 48n) | (BigInt('0x' + h.slice(8, 12)) << 32n) | BigInt('0x' + h.slice(0, 8))
      out.time = new Date(Number((ts - GREGORIAN_OFFSET) / 10000n))
      out.note = `Node (often a MAC address): ${h.slice(20).match(/../g)!.join(':')}`
    } else if (version === 6) {
      const ts = (BigInt('0x' + h.slice(0, 12)) << 12n) | BigInt('0x' + h.slice(13, 16))
      out.time = new Date(Number((ts - GREGORIAN_OFFSET) / 10000n))
    } else if (version === 7) {
      out.time = new Date(Number(BigInt('0x' + h.slice(0, 12))))
    }
  } else if (variant.startsWith('Microsoft')) {
    out.note = 'Microsoft variant: often a COM or older Windows GUID; the version field may not follow the RFC.'
  }
  return out
}
