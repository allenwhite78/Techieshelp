import { describe, expect, it } from 'vitest'
import { memoryQ, SAMPLE_ZONE, type Q } from '../../src/apps/DomainHealth.logic'
import type { HofEntry } from '../../src/lib/hallOfFame'
import { checkEntry } from './job'

const now = new Date('2026-12-11T12:00:00Z')
const noNet = async () => { throw new TypeError('offline') }
const token = 'd'.repeat(32)
const e: HofEntry = { domain: 'contoso.example', token, status: 'pending', createdAt: '2026-12-10T00:00:00Z' }

describe('hall of fame job', () => {
  it('reports a missing record without running the full check', async () => {
    const calls: string[] = []
    const base = memoryQ(SAMPLE_ZONE)
    const q: Q = (n, t, o) => (calls.push(`${t} ${n}`), base(n, t, o))
    const r = await checkEntry(e, { q, fetcher: noNet, now })
    expect(r.outcome).toEqual({ txt: 'missing' })
    expect(calls).toEqual(['TXT contoso.example'])
  })
  it('grades the domain once the record is there (the sample zone is a C, so it stays pending)', async () => {
    const zone = { ...SAMPLE_ZONE, 'TXT contoso.example': [...SAMPLE_ZONE['TXT contoso.example'], `"techieshelp-verify=${token}"`] }
    const r = await checkEntry(e, { q: memoryQ(zone), fetcher: noNet, now })
    expect(r.outcome).toMatchObject({ txt: 'found', grade: 'C' })
    expect(r.patch).toMatchObject({ grade: 'C', note: 'Grade C (A needed)' })
  })
  it('treats a resolver failure as an error, never as a missing record', async () => {
    const q: Q = async () => ({ ok: false, provider: 'google', kind: 'blocked', message: 'down' })
    const r = await checkEntry({ ...e, status: 'listed' }, { q, now })
    expect(r.outcome.txt).toBe('error')
    expect(r.patch).not.toHaveProperty('status')
  })
})
