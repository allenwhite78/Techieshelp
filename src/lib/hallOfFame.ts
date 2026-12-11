/**
 * Domain Health Hall of Fame rules (competitive improvements §3), shared by the claim API, the public page and the
 * daily GitHub Actions job. Pure: no network, no database.
 */
import { cleanName, txtValue } from '../apps/kit/doh'

export const TOKEN_PREFIX = 'techieshelp-verify='
/** A pending claim that isn't verified within this many days expires. */
export const PENDING_DAYS = 14
/** Listed domains are re-checked once a week. */
export const RECHECK_DAYS = 7
const DAY = 86_400_000

export type HofStatus = 'pending' | 'listed' | 'dropped' | 'expired'
export type HofEntry = { id?: string | number; domain: string; token: string; status: HofStatus; grade?: string | null; score?: number | null; verifiedAt?: string | null; lastCheckedAt?: string | null; createdAt?: string; note?: string | null }
export type HofPatch = Partial<Pick<HofEntry, 'status' | 'grade' | 'score' | 'verifiedAt' | 'lastCheckedAt' | 'note'>>

export const txtRecord = (token: string) => `${TOKEN_PREFIX}${token}`

/** A token: 32 hex characters from the platform's CSPRNG. */
export function newToken(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return [...random(16)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Domains we accept for the Hall of Fame: a public-looking registrable name, no wildcards, underscores or IPs. */
export function claimDomain(input: unknown): { domain: string } | { error: string } {
  if (typeof input !== 'string' || !input.trim()) return { error: 'Enter a domain.' }
  const c = cleanName(input)
  if (c.error) return { error: c.error }
  const d = c.name
  if (d.startsWith('*.') || d.includes('_')) return { error: 'Use a plain domain name, without wildcards or underscores.' }
  if (!d.includes('.') || /^\d+(\.\d+){3}$/.test(d)) return { error: 'Use a domain name, such as contoso.com.' }
  if (/\.(local|localhost|internal|lan|home|corp|test|example|invalid)$/.test(d) || /(^|\.)example\.(com|net|org)$/.test(d)) return { error: 'That isn’t a public domain.' }
  return { domain: d }
}

/** Does one of the domain's TXT records carry exactly this token? */
export function txtHasToken(txt: string[], token: string): boolean {
  return txt.map((t) => txtValue(t).trim()).some((t) => t === txtRecord(token))
}

/** Which entries the daily job should look at now. */
export function isDue(e: HofEntry, now: Date): boolean {
  if (e.status === 'pending') return true
  if (e.status !== 'listed') return false
  return !e.lastCheckedAt || now.getTime() - Date.parse(e.lastCheckedAt) >= (RECHECK_DAYS - 0.5) * DAY
}

export type CheckOutcome = { txt: 'found' | 'missing' | 'error'; grade?: string; score?: number; error?: string }

/** Turn one check into the update to save. Lookup errors never drop or expire anything: try again next run. */
export function decide(e: HofEntry, o: CheckOutcome, now: Date): HofPatch {
  const at = now.toISOString()
  if (o.txt === 'error' || (o.txt === 'found' && !o.grade)) return { lastCheckedAt: at, note: `Couldn’t check: ${o.error ?? 'lookup failed'}. Will try again.` }
  const age = e.createdAt ? now.getTime() - Date.parse(e.createdAt) : 0
  if (e.status === 'pending') {
    if (o.txt === 'found' && o.grade === 'A') return { status: 'listed', grade: 'A', score: o.score ?? null, verifiedAt: at, lastCheckedAt: at, note: 'Verified' }
    const note = o.txt === 'missing' ? 'TXT record not found yet' : `Grade ${o.grade} (A needed)`
    if (age > PENDING_DAYS * DAY) return { status: 'expired', lastCheckedAt: at, grade: o.grade ?? null, note: `${note}; expired after ${PENDING_DAYS} days` }
    return { lastCheckedAt: at, grade: o.grade ?? null, score: o.score ?? null, note }
  }
  if (o.txt === 'missing') return { status: 'dropped', lastCheckedAt: at, note: 'TXT record removed' }
  if (o.grade !== 'A') return { status: 'dropped', grade: o.grade ?? null, score: o.score ?? null, lastCheckedAt: at, note: `Grade fell to ${o.grade}` }
  return { grade: 'A', score: o.score ?? null, lastCheckedAt: at, note: 'Still A' }
}
