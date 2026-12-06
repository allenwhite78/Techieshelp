import { describe, expect, it } from 'vitest'
import { BLANK_DETAILS, DEFAULT_ANSWERS, SAMPLE, assess, checks, summary } from './ChangeRisk.logic'

describe('change risk', () => {
  it('rates a routine, tested change as low', () => {
    const r = assess({ ...DEFAULT_ANSWERS, service: 0, users: 0, complexity: 0, testing: 0, backout: 0 })
    expect(r.level).toBe('Low')
    expect(r.type).toBe('Normal')
    expect(assess({ ...DEFAULT_ANSWERS, service: 0, users: 0, complexity: 0, testing: 0, backout: 0, preApproved: true }).type).toBe('Standard')
  })
  it('rates a big untested change in a freeze as very high', () => {
    const r = assess({ ...DEFAULT_ANSWERS, service: 3, users: 3, complexity: 3, experience: 3, testing: 3, backout: 3, timing: 2 })
    expect(r.level).toBe('Very high')
    expect(r.approvals).toContain('Head of IT or delegated authority')
    expect(r.mitigations.join(' ')).toMatch(/No backout/)
    expect(r.reasons.length).toBeGreaterThan(4)
  })
  it('raises impact for security and likelihood for suppliers and no monitoring', () => {
    const base = assess(DEFAULT_ANSWERS)
    expect(assess({ ...DEFAULT_ANSWERS, security: true }).impact).toBe(base.impact + 1)
    expect(assess({ ...DEFAULT_ANSWERS, supplier: true, monitoring: false }).likelihood).toBeGreaterThan(base.likelihood)
  })
  it('routes emergencies to the ECAB', () => {
    const r = assess({ ...DEFAULT_ANSWERS, emergency: true })
    expect(r.type).toBe('Emergency')
    expect(r.approvals[0]).toMatch(/ECAB/)
    expect(r.leadDays).toBe(0)
  })
  it('checks details and writes a summary', () => {
    const r = assess(SAMPLE.a)
    expect(checks({ ...SAMPLE.d, end: '2026-12-10T20:00' }, r).join(' ')).toMatch(/ends before/)
    expect(checks({ ...BLANK_DETAILS }, { ...r, level: 'High' }).join(' ')).toMatch(/backout plan/)
    const md = summary(SAMPLE.d, SAMPLE.a, r)
    expect(md).toContain('# Change request: Upgrade Contoso VPN gateways')
    expect(md).toContain('## Backout plan')
    expect(md).toMatch(/\*\*Risk\*\* \| (Medium|High)/)
  })
})
