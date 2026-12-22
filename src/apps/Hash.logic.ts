/** Hashes (Web Crypto + a small MD5) and text encodings. */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['FIPS 180-4 (SHA)', 'RFC 1321 (MD5)', 'RFC 4648 (Base64)']
export const SOURCES: Source[] = [
  { label: 'FIPS 180-4: SHA-1 and SHA-2', url: 'https://csrc.nist.gov/pubs/fips/180-4/upd1/final' },
  { label: 'RFC 1321: MD5', url: 'https://www.rfc-editor.org/rfc/rfc1321' },
  { label: 'RFC 4648: Base64 and hex', url: 'https://www.rfc-editor.org/rfc/rfc4648' },
]

export type Algo = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'
export const ALGOS: Algo[] = ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1', 'MD5']

export const toHex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')

export async function digest(algo: Algo, data: Uint8Array): Promise<string> {
  if (algo === 'MD5') return md5(data)
  return toHex(await crypto.subtle.digest(algo, data as unknown as ArrayBuffer))
}

// ── MD5 (RFC 1321). Only for checking downloads that publish MD5 sums; not for security. ──
const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21]
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0)

export function md5(input: Uint8Array): string {
  const len = input.length
  const padded = new Uint8Array(((len + 8) >> 6) * 64 + 64)
  padded.set(input)
  padded[len] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, (len * 8) >>> 0, true)
  view.setUint32(padded.length - 4, Math.floor(len / 0x20000000), true)
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476
  const M = new Uint32Array(16)
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) M[i] = view.getUint32(off + i * 4, true)
    let A = a0, B = b0, C = c0, D = d0
    for (let i = 0; i < 64; i++) {
      let F: number, g: number
      if (i < 16) { F = (B & C) | (~B & D); g = i }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16 }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16 }
      else { F = C ^ (B | ~D); g = (7 * i) % 16 }
      F = (F + A + K[i] + M[g]) >>> 0
      A = D; D = C; C = B
      B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0
  }
  const out = new DataView(new ArrayBuffer(16))
  ;[a0, b0, c0, d0].forEach((v, i) => out.setUint32(i * 4, v, true))
  return toHex(out.buffer)
}

/** Which algorithm a pasted checksum probably is, from its length. */
export function guessAlgo(hash: string): Algo | null {
  const h = hash.trim().toLowerCase()
  if (!/^[0-9a-f]+$/.test(h)) return null
  return ({ 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256', 96: 'SHA-384', 128: 'SHA-512' } as Record<number, Algo>)[h.length] ?? null
}

/** Pull a hash out of a pasted line such as "abc123…  file.iso" or "SHA256 (file) = abc…". */
export function extractHash(s: string): string {
  const m = s.match(/\b([0-9a-fA-F]{128}|[0-9a-fA-F]{96}|[0-9a-fA-F]{64}|[0-9a-fA-F]{40}|[0-9a-fA-F]{32})\b/)
  return m ? m[1].toLowerCase() : s.trim().toLowerCase()
}

// ── Encodings ──
export type Codec = 'base64' | 'base64url' | 'url' | 'hex' | 'html'
const enc = new TextEncoder()
const dec = new TextDecoder('utf-8', { fatal: true })

/** Bytes to a binary string in chunks: spreading a long array into one call overflows the stack. */
const binary = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s }

export function encode(codec: Codec, text: string): string {
  const bytes = enc.encode(text)
  switch (codec) {
    case 'base64': return btoa(binary(bytes))
    case 'base64url': return btoa(binary(bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    case 'url': return encodeURIComponent(text)
    case 'hex': return toHex(bytes)
    case 'html': return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }
}

export function decode(codec: Codec, text: string): { ok: true; value: string } | { ok: false; error: string } {
  try {
    const t = text.trim()
    switch (codec) {
      case 'base64':
      case 'base64url': {
        const b = t.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
        if (!/^[A-Za-z0-9+/]*=*$/.test(b)) return { ok: false, error: 'Contains characters that aren’t Base64' }
        const bin = atob(b.padEnd(Math.ceil(b.length / 4) * 4, '='))
        return { ok: true, value: dec.decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))) }
      }
      case 'url': return { ok: true, value: decodeURIComponent(t.replace(/\+/g, ' ')) }
      case 'hex': {
        const h = t.replace(/^0x/i, '').replace(/[\s:-]/g, '')
        if (!/^([0-9a-fA-F]{2})*$/.test(h)) return { ok: false, error: 'Hex needs an even number of 0–9 / a–f characters' }
        return { ok: true, value: dec.decode(Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16))) }
      }
      case 'html': {
        const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
        return { ok: true, value: t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : named[e.toLowerCase()] ?? m) }
      }
    }
  } catch {
    return { ok: false, error: codec === 'url' ? 'Malformed % escape' : 'Decoded bytes aren’t valid UTF-8 text (it may be binary data)' }
  }
}
