import { describe, expect, it } from 'vitest'
import { CERTS, ROLES } from './CertPath.data'
import { DEFAULTS, checks, csv, ics, markdown, plan, renewals } from './CertPath.logic'

const today = new Date('2026-12-07T00:00:00Z')

describe('certification path planner', () => {
  it('has a consistent catalogue', () => {
    const ids = new Set(CERTS.map((c) => c.id))
    expect(ids.size).toBe(CERTS.length)
    for (const r of ROLES) for (const id of r.path) expect(ids.has(id), `${r.id}:${id}`).toBe(true)
    for (const c of CERTS) for (const n of c.needs ?? []) expect(ids.has(n)).toBe(true)
    expect(CERTS.some((c) => c.code === 'AZ-500' || c.code === 'AI-102' || c.code === 'SOA-C02')).toBe(false)
  })
  it('plans a path with dates', () => {
    const p = plan({ ...DEFAULTS, start: '2027-01-04' }, today)
    expect(p.steps.map((s) => s.cert.code)).toEqual(['AZ-900', 'AZ-104', 'AZ-700', 'Terraform Associate', 'AZ-305'])
    expect(p.steps[0].weeks).toBe(3)
    expect(p.steps[0].exam).toBe('2027-01-25')
    expect(p.steps[1].from).toBe('2027-02-01')
    expect(p.fees).toBe(99 + 165 + 165 + 71 + 165)
  })
  it('skips held certs and adds prerequisites', () => {
    const p = plan({ ...DEFAULTS, role: 'azadmin', held: [{ id: 'az900', earned: '2024-05-01' }], skip: ['az104'], start: '2027-01-04' }, today)
    expect(p.steps.map((s) => s.cert.id)).toEqual(['az700', 'tf', 'az104', 'az305']) // AZ-104 pulled back in as a prerequisite
  })
  it('never plans a retired exam, and stops renewals at retirement', () => {
    for (const r of ROLES) for (const s of plan({ ...DEFAULTS, role: r.id, start: '2027-01-04' }, today).steps) expect(s.cert.retires, `${r.id}: ${s.cert.code}`).toBeUndefined()
    expect(plan({ ...DEFAULTS, extra: ['ms102'] }, today).steps.some((s) => s.cert.id === 'ms102')).toBe(false)
    const held = { ...DEFAULTS, held: [{ id: 'ms102', earned: '2026-06-01' }, { id: 'az400', earned: '2026-06-01' }] }
    expect(renewals(held, today).some((x) => x.source === 'held')).toBe(false)
    const tips = checks(held, today).map((a) => a.text).join(' ')
    expect(tips).toMatch(/MS-102 retired on 2026-11-30, so it can’t be renewed/)
    expect(tips).toMatch(/AZ-400 retires on 2027-02-01/)
    expect(checks({ ...DEFAULTS, extra: ['az400'], start: '2027-01-04' }, today).some((a) => a.level === 'warn' && /AZ-400 retires/.test(a.text))).toBe(true)
  })
  it('works out renewals', () => {
    const r = renewals({ ...DEFAULTS, role: 'awsops', held: [{ id: 'saa', earned: '2024-02-10' }], start: '2027-01-04' }, today)
    expect(r[0]).toMatchObject({ code: 'SAA-C03', due: '2027-02-10', source: 'held' })
    expect(checks({ ...DEFAULTS, role: 'awsops', held: [{ id: 'saa', earned: '2024-02-10' }] }, today).some((a) => /Renewal due within 90 days: SAA-C03/.test(a.text))).toBe(true)
    expect(r.some((x) => x.source === 'plan' && x.code === 'CLF-C02')).toBe(true)
  })
  it('advises and exports', () => {
    expect(checks({ ...DEFAULTS, hoursPerWeek: 2 }, today).some((a) => /stretches each exam/.test(a.text))).toBe(true)
    expect(checks({ ...DEFAULTS, role: 'secanalyst' }, today).some((a) => /five years’ paid security experience/.test(a.text))).toBe(true)
    expect(markdown({ ...DEFAULTS, start: '2027-01-04' }, today)).toContain('# Certification plan: Azure administrator')
    expect(csv(DEFAULTS, today).split('\n')).toHaveLength(7)
    const c = ics({ ...DEFAULTS, start: '2027-01-04' }, today)
    expect(c).toContain('SUMMARY:Exam target: AZ-900 Azure Fundamentals')
    expect(c).toContain('DTSTART;VALUE=DATE:20270125')
    expect(c).toContain('SUMMARY:Renew AZ-104')
  })
})
