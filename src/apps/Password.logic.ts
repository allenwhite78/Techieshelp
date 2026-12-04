/** Cryptographically strong passwords, passphrases, API keys and UUIDs (Web Crypto only). */
import { WORDS } from './Password.words'

export type RandomSource = (n: number) => Uint8Array
export const cryptoRandom: RandomSource = (n) => crypto.getRandomValues(new Uint8Array(n))

/** Unbiased random integer in [0, max) using rejection sampling. */
export function randomInt(max: number, rnd: RandomSource = cryptoRandom): number {
  if (max <= 0 || max > 2 ** 32) throw new Error('bad range')
  const limit = Math.floor(2 ** 32 / max) * max
  for (;;) {
    const b = rnd(4)
    const v = ((b[0] << 24) >>> 0) + (b[1] << 16) + (b[2] << 8) + b[3]
    if (v < limit) return v % max
  }
}

export const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/',
}
const AMBIGUOUS = /[Il1O0o]/g

export type PasswordOptions = { length: number; lower: boolean; upper: boolean; digits: boolean; symbols: boolean; noAmbiguous: boolean }

export function alphabet(o: PasswordOptions): string[] {
  const groups = (['lower', 'upper', 'digits', 'symbols'] as const).filter((k) => o[k]).map((k) => (o.noAmbiguous ? SETS[k].replace(AMBIGUOUS, '') : SETS[k]))
  return groups
}

/** Password with at least one character from every chosen group, shuffled. */
export function password(o: PasswordOptions, rnd: RandomSource = cryptoRandom): string {
  const groups = alphabet(o)
  if (!groups.length) return ''
  const len = Math.max(groups.length, Math.min(256, Math.floor(o.length)))
  const all = groups.join('')
  const chars = groups.map((g) => g[randomInt(g.length, rnd)])
  while (chars.length < len) chars.push(all[randomInt(all.length, rnd)])
  for (let i = chars.length - 1; i > 0; i--) { const j = randomInt(i + 1, rnd); [chars[i], chars[j]] = [chars[j], chars[i]] }
  return chars.join('')
}

export function passwordEntropy(o: PasswordOptions): number {
  const n = alphabet(o).join('').length
  return n ? Math.floor(Math.max(0, o.length) * Math.log2(n)) : 0
}

export type PhraseOptions = { words: number; separator: string; capitalise: boolean; addNumber: boolean }

export function passphrase(o: PhraseOptions, rnd: RandomSource = cryptoRandom): string {
  const words = Array.from({ length: Math.max(1, Math.min(20, Math.floor(o.words))) }, () => {
    const w = WORDS[randomInt(WORDS.length, rnd)]
    return o.capitalise ? w[0].toUpperCase() + w.slice(1) : w
  })
  if (o.addNumber) words.push(String(randomInt(100, rnd)))
  return words.join(o.separator)
}

export function phraseEntropy(o: PhraseOptions): number {
  return Math.floor(Math.max(1, o.words) * Math.log2(WORDS.length) + (o.addNumber ? Math.log2(100) : 0))
}

const B62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

export type KeyFormat = 'base62' | 'hex' | 'base64url'
export function apiKey(bytes: number, format: KeyFormat, prefix: string, rnd: RandomSource = cryptoRandom): string {
  const n = Math.max(8, Math.min(128, Math.floor(bytes)))
  let body: string
  if (format === 'hex') body = [...rnd(n)].map((b) => b.toString(16).padStart(2, '0')).join('')
  else if (format === 'base64url') body = btoa(String.fromCharCode(...rnd(n))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  else body = Array.from({ length: Math.ceil((n * 8) / Math.log2(62)) }, () => B62[randomInt(62, rnd)]).join('')
  const p = prefix.replace(/[^\w-]/g, '')
  return p ? `${p}_${body}` : body
}

export function uuidV4(rnd: RandomSource = cryptoRandom): string {
  const b = rnd(16)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  return fmtUuid(b)
}

/** UUID v7: 48-bit Unix ms timestamp + random, so IDs sort by creation time. */
export function uuidV7(now = Date.now(), rnd: RandomSource = cryptoRandom): string {
  const b = rnd(16)
  let t = BigInt(now)
  for (let i = 5; i >= 0; i--) { b[i] = Number(t & 0xffn); t >>= 8n }
  b[6] = (b[6] & 0x0f) | 0x70
  b[8] = (b[8] & 0x3f) | 0x80
  return fmtUuid(b)
}

function fmtUuid(b: Uint8Array) {
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function strength(bits: number): { label: string; tone: 'bad' | 'warn' | 'ok' } {
  if (bits < 50) return { label: 'Weak', tone: 'bad' }
  if (bits < 70) return { label: 'Fair: fine for low-value accounts with rate limiting', tone: 'warn' }
  if (bits < 100) return { label: 'Strong', tone: 'ok' }
  return { label: 'Very strong', tone: 'ok' }
}
