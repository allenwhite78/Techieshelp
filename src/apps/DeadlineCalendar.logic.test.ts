import { describe, expect, it } from 'vitest'
import { DEADLINES, SOURCES } from './DeadlineCalendar.data'
import { byMonth, daysUntil, deadlinesCsv, deadlinesIcs, displayDate, filterDeadlines } from './DeadlineCalendar.logic'

const all = { q: '', vendor: '', kind: '' as const, mineOnly: false, showPast: true }

describe('IT deadline calendar', () => {
  it('has unique ids, valid dates, a source each, and every source listed', () => {
    expect(new Set(DEADLINES.map((d) => d.id)).size).toBe(DEADLINES.length)
    for (const d of DEADLINES) {
      expect(d.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(d.date))).toBe(false)
      expect(d.source.url).toMatch(/^https:\/\//)
      expect(SOURCES.some((s) => s.url === d.source.url)).toBe(true)
      for (const h of d.help ?? []) expect(h.href).toMatch(/^\/(guides|articles|apps)\//)
    }
  })
  it('pins the headline dates to the checked sources', () => {
    const date = (id: string) => DEADLINES.find((d) => d.id === id)?.date
    expect(date('windows-server-2016')).toBe('2027-01-12')
    expect(date('system-center-2016')).toBe('2027-01-11')
    expect(date('uk-pstn')).toBe('2027-01-31')
    expect(date('tls-100-days')).toBe('2027-03-15')
    expect(date('sql-2014-esu')).toBe('2027-07-12')
    expect(date('vsphere-8')).toBe('2027-10-11')
    expect(date('sql-2017')).toBe('2027-10-12')
    expect(date('win11-24h2-enterprise')).toBe('2027-10-12')
    expect(date('eu-cra')).toBe('2027-12-11')
  })
  it('counts days, hides past dates unless asked, filters and groups by month', () => {
    expect(daysUntil('2027-01-12', '2026-12-12')).toBe(31)
    const upcoming = filterDeadlines({ ...all, showPast: false }, new Set(), '2027-02-01')
    expect(upcoming.some((d) => d.id === 'windows-server-2016')).toBe(false)
    expect(filterDeadlines({ ...all, vendor: 'Broadcom (VMware)' }, new Set(), '2026-12-12').map((d) => d.id)).toEqual(['vsphere-8'])
    expect(filterDeadlines({ ...all, mineOnly: true }, new Set(['sql-2017']), '2026-12-12').map((d) => d.id)).toEqual(['sql-2017'])
    expect(filterDeadlines({ ...all, q: 'pstn' }, new Set(), '2026-12-12').map((d) => d.id)).toEqual(['uk-pstn'])
    const months = byMonth(filterDeadlines(all, new Set(), '2026-12-12'))
    expect(months[0]!.month).toBe('December 2026')
    expect(months.find((m) => m.month === 'January 2027')!.items.length).toBeGreaterThan(5)
  })
  it('shows month-precision dates as the month only', () => {
    expect(displayDate({ date: '2026-12-31', precision: 'month' })).toBe('December 2026')
    expect(displayDate({ date: '2027-01-12' })).toBe('12 January 2027')
  })
  it('exports an .ics with one event and reminders per chosen deadline, and a safe CSV', () => {
    const chosen = DEADLINES.filter((d) => ['windows-server-2016', 'sql-2017'].includes(d.id))
    const ics = deadlinesIcs(chosen, [90, 30], new Date('2026-12-12T00:00:00Z'))
    expect(ics.split('\r\n').filter((l) => l === 'BEGIN:VEVENT').length).toBe(2)
    expect(ics).toContain('UID:windows-server-2016@techieshelp.com')
    expect(ics).toContain('TRIGGER:-P90D')
    expect(deadlinesCsv(chosen).split('\r\n')[0]).toBe('Date,Vendor,Product,Type,Extension,What to do,Source')
  })
})
