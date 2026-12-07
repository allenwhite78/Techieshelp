import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, checks, message, nextTime, pack } from './IncidentComms.logic'

const now = new Date('2026-11-18T09:20:00')

describe('incident comms', () => {
  it('writes a status page update with impact, cause, fix, workaround and next update', () => {
    const b = message(SAMPLE, 'status', 'identified', now).body
    expect(b).toMatch(/^\*\*We’ve found the cause of the problems with online checkout\*\*/)
    expect(b).toContain('Some card payments on the website and app fail with an error at the final step since 09:00 UK time.')
    expect(b).toContain('This affects about 6 in 10 online card payments')
    expect(b).toContain('The cause is an expired security certificate')
    expect(b).toContain('expect it to be fixed by 10:00 UK time, but we’ll confirm this')
    expect(b).toContain('We’ll update you by 09:50 UK time at https://status.contoso.example.com.')
  })
  it('keeps the cause out while investigating', () => {
    expect(message(SAMPLE, 'status', 'investigating', now).body).not.toMatch(/cause/i)
  })
  it('writes a resolved email with duration and apology', () => {
    const m = message(SAMPLE, 'email', 'resolved', now)
    expect(m.subject).toBe('Resolved: problems with online checkout (INC-20481)')
    expect(m.body).toContain('working normally since 09:47 UK time. The problem lasted 47 minutes.')
    expect(m.body).toContain('We’re sorry for the disruption.')
  })
  it('writes internal and exec updates with owner, business impact and decisions', () => {
    expect(message(SAMPLE, 'internal', 'identified', now).body).toMatch(/^🔴 \*\*SEV1 INC-20481 – online checkout – Identified\*\*/)
    const e = message(SAMPLE, 'exec', 'identified', now).body
    expect(e).toContain('**Business impact:** Estimated £15,000')
    expect(e).toContain('**Decisions needed:** None needed now')
  })
  it('works out the next update time', () => {
    expect(nextTime({ ...SAMPLE, nextMins: 45 }, now)).toBe('10:05')
    expect(nextTime({ ...SAMPLE, nextMins: 0 }, now)).toBe('')
  })
  it('flags jargon, blame, speculation and an early ETA', () => {
    const t = checks({ ...SAMPLE, stage: 'investigating', impact: 'API returns 503 because of human error, hopefully fixed soon' }, now).map((c) => c.text).join(' ')
    expect(t).toMatch(/technical terms: api, 503/)
    expect(t).toMatch(/human error/)
    expect(t).toMatch(/hopefully/)
    expect(t).toMatch(/ETA while still investigating/)
  })
  it('the sample has no jargon in customer text except the cause', () => {
    expect(checks({ ...SAMPLE, stage: 'investigating' }, now).some((c) => /technical terms/.test(c.text))).toBe(false)
  })
  it('warns about a missing next update', () => {
    expect(checks({ ...EMPTY, nextMins: 0 }, now).map((c) => c.text).join(' ')).toMatch(/No next update time/)
  })
  it('packs all stages', () => {
    expect(pack(SAMPLE, 'status').match(/^## /gm)).toHaveLength(4)
  })
})
