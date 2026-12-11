import { describe, expect, it } from 'vitest'
import { claimDomain, decide, isDue, newToken, txtHasToken, txtRecord, type HofEntry } from './hallOfFame'

const now = new Date('2026-12-11T12:00:00Z')
const day = 86_400_000
const ago = (d: number) => new Date(now.getTime() - d * day).toISOString()
const entry = (o: Partial<HofEntry> = {}): HofEntry => ({ domain: 'techieshelp.com', token: 'a'.repeat(32), status: 'pending', createdAt: ago(1), ...o })

describe('hall of fame: claims', () => {
  it('accepts public domains only', () => {
    expect(claimDomain('https://TechiesHelp.com/x')).toEqual({ domain: 'techieshelp.com' })
    expect(claimDomain('user@techieshelp.com')).toEqual({ domain: 'techieshelp.com' })
    for (const bad of ['', 'localhost', '*.techieshelp.com', '_dmarc.techieshelp.com', '192.0.2.1', 'contoso.example', 'corp.local', 'example.com', 42]) expect(claimDomain(bad)).toHaveProperty('error')
  })
  it('makes 32-hex tokens and matches the exact TXT value only', () => {
    expect(newToken()).toMatch(/^[0-9a-f]{32}$/)
    expect(newToken()).not.toBe(newToken())
    const t = 'b'.repeat(32)
    expect(txtHasToken(['"v=spf1 -all"', `"${txtRecord(t)}"`], t)).toBe(true)
    expect(txtHasToken([`"${txtRecord(t)}"`], 'c'.repeat(32))).toBe(false)
    expect(txtHasToken([`"${txtRecord(t)}x"`], t)).toBe(false)
  })
})

describe('hall of fame: decisions', () => {
  it('lists a pending claim once the record is found and the grade is A', () => {
    expect(decide(entry(), { txt: 'found', grade: 'A', score: 96 }, now)).toMatchObject({ status: 'listed', grade: 'A', score: 96, verifiedAt: now.toISOString() })
    expect(decide(entry(), { txt: 'found', grade: 'B', score: 84 }, now)).toMatchObject({ note: 'Grade B (A needed)' })
    expect(decide(entry(), { txt: 'missing' }, now)).not.toHaveProperty('status')
  })
  it('expires pending claims after 14 days, but never on a lookup error', () => {
    expect(decide(entry({ createdAt: ago(15) }), { txt: 'missing' }, now).status).toBe('expired')
    expect(decide(entry({ createdAt: ago(15) }), { txt: 'error', error: 'timeout' }, now)).not.toHaveProperty('status')
  })
  it('drops a listed domain when the grade falls or the record goes, and keeps it on errors', () => {
    const listed = entry({ status: 'listed', createdAt: ago(60) })
    expect(decide(listed, { txt: 'found', grade: 'A', score: 92 }, now)).toMatchObject({ note: 'Still A' })
    expect(decide(listed, { txt: 'found', grade: 'B', score: 85 }, now)).toMatchObject({ status: 'dropped', note: 'Grade fell to B' })
    expect(decide(listed, { txt: 'missing' }, now)).toMatchObject({ status: 'dropped', note: 'TXT record removed' })
    expect(decide(listed, { txt: 'error' }, now)).not.toHaveProperty('status')
  })
  it('checks pending claims daily and listed domains weekly', () => {
    expect(isDue(entry(), now)).toBe(true)
    expect(isDue(entry({ status: 'listed', lastCheckedAt: ago(2) }), now)).toBe(false)
    expect(isDue(entry({ status: 'listed', lastCheckedAt: ago(7) }), now)).toBe(true)
    expect(isDue(entry({ status: 'dropped' }), now)).toBe(false)
  })
})
