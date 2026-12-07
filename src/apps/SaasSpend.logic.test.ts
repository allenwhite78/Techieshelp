import { describe, expect, it } from 'vitest'
import { SAMPLE, annual, blank, checks, overlaps, renewals, toCsv, totals, unusedCost } from './SaasSpend.logic'

describe('SaaS spend tracker', () => {
  it('works out annual and unused cost', () => {
    const s = { ...blank(), seats: 10, used: 6, price: 10, billing: 'monthly' as const }
    expect(annual(s)).toBe(1200)
    expect(unusedCost(s)).toBe(480)
    expect(annual({ ...s, billing: 'annual' })).toBe(100)
    expect(unusedCost({ ...s, used: 12 })).toBe(0)
  })
  it('lists renewals in the window, soonest notice first', () => {
    const r = renewals(SAMPLE.subs, '2026-12-05')
    expect(r.map((x) => x.sub.name)).toEqual(['DocuSign Standard', 'Zoom Pro', 'Dropbox Business', 'Slack Pro', 'Asana', 'Microsoft 365 Business Premium'])
    expect(r[0]).toMatchObject({ noticeBy: '2026-12-03', daysToNotice: -2 }) // deadline passed
    expect(r[1]).toMatchObject({ noticeBy: '2026-12-21', daysToNotice: 16, daysToRenewal: 46 })
    expect(renewals(SAMPLE.subs, '')).toEqual([])
    expect(renewals([{ ...blank(), renewal: '2026-01-01' }], '2026-12-05')).toEqual([])
  })
  it('finds overlapping categories', () => {
    const o = overlaps(SAMPLE.subs)
    expect(o.map((x) => x.category)).toEqual(['Collaboration', 'Project management'])
    expect(overlaps([{ ...blank(), category: 'Other' }, { ...blank(), category: 'Other' }])).toEqual([])
  })
  it('totals and checks', () => {
    const t = totals(SAMPLE.subs)
    expect(t.seats).toBe(255)
    expect(t.idleSeats).toBe(53)
    const c = checks(SAMPLE.subs).join(' ')
    expect(c).toMatch(/DocuSign Standard has no owner/)
    expect(c).toMatch(/Zoom Pro: only 40%/)
    expect(checks([{ ...blank(), name: 'X', owner: 'a', seats: 2, used: 3, renewal: '2027-01-01' }])[0]).toMatch(/more people use it/)
  })
  it('exports CSV', () => {
    const csv = toCsv(SAMPLE)
    expect(csv.split('\r\n')[0]).toContain('Annual cost (GBP)')
    expect(csv).toContain('Zoom Pro,Video meetings,Sales,15,6,120.00,annual,1800.00,1080.00,2027-01-20,30')
  })
})
