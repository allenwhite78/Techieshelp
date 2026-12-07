import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, analyse, checks, csv, ics, importRows, summary } from './Renewals.logic'

const today = new Date('2026-12-07T00:00:00Z')
const by = (s: string) => analyse(SAMPLE, today).find((r) => r.supplier.startsWith(s))!

describe('contract renewal calendar', () => {
  it('rolls auto-renewals forward and sets deadlines', () => {
    const backup = by('Contoso')
    expect(backup.termEnd).toBe('2027-06-01')
    expect(backup.notice).toBe('2027-03-03')
    expect(backup.status).toBe('decide-soon')
    const net = by('Fabrikam')
    expect(net.termEnd).toBe('2027-07-01')
    expect(net.notice).toBe('2027-01-02')
    expect(net.status).toBe('act-now')
    const desk = by('Northwind')
    expect(desk.termStart).toBe('2027-01-15')
    expect(desk.status).toBe('locked-in')
    expect(desk.why).toMatch(/renews automatically on 2027-01-15/)
    const edr = by('Adatum')
    expect(edr.renewals).toBe(1)
    expect(edr.termEnd).toBe('2027-03-01')
    const mon = by('Litware')
    expect(mon.termStart).toBe('2025-10-01')
    expect(mon.termEnd).toBe('2028-10-01')
  })
  it('detects lock-in and ended contracts', () => {
    const lock = analyse({ leadDays: 90, contracts: [{ ...SAMPLE.contracts[3], start: '2025-12-01' }] }, today)[0]
    expect(lock.status).toBe('locked-in')
    const ended = analyse({ leadDays: 90, contracts: [{ ...SAMPLE.contracts[1], start: '2022-01-01' }] }, today)[0]
    expect(ended.status).toBe('ended')
  })
  it('summarises and advises', () => {
    const s = summary(SAMPLE, today)
    expect(s.annual).toBe(187500)
    expect(s.actNow).toBe(1)
    const t = checks(SAMPLE, today).map((a) => a.text).join('\n')
    expect(t).toMatch(/Fabrikam Networks: Notice must be given by 2027-01-02/)
    expect(t).toMatch(/Litware Monitoring: no owner/)
    expect(t).toMatch(/2 Monitoring contracts/)
    expect(t).toMatch(/180 days’ notice is long/)
    expect(checks(EMPTY, today)[0].level).toBe('info')
  })
  it('imports pasted rows', () => {
    const r = importRows('Supplier,Service,Category,Owner,Start,Term,Auto,Renew,Notice,Value,Uplift\nAcme,"Wi-Fi, all sites",Network,IT,01/04/2025,24,yes,12,60,"£12,000",3')
    expect(r.errors).toEqual([])
    expect(r.contracts[0]).toMatchObject({ supplier: 'Acme', service: 'Wi-Fi, all sites', start: '2025-04-01', autoRenew: true, annualValue: 12000, upliftPct: 3 })
  })
  it('exports CSV and ICS', () => {
    expect(csv(SAMPLE, today).split('\n')[0]).toContain('Give notice by')
    const c = ics(SAMPLE, today)
    expect(c.match(/BEGIN:VEVENT/g)).toHaveLength(8) // review dates already passed are left out
    expect(c).toContain('SUMMARY:NOTICE DEADLINE: Contoso Cloud Backup')
    expect(c).toContain('DTSTART;VALUE=DATE:20270303')
  })
})
