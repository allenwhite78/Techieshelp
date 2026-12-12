import { describe, expect, it } from 'vitest'
import { buildIcs, escapeText, fold, nextDay } from './ics'

const now = new Date('2026-12-12T17:00:00Z')

describe('ics', () => {
  it('escapes text and folds long lines at 75 octets without splitting characters', () => {
    expect(escapeText('a, b; c\\d\ne')).toBe('a\\, b\\; c\\\\d\\ne')
    const long = 'DESCRIPTION:' + '€'.repeat(40)
    const folded = fold(long)
    for (const part of folded.split('\r\n')) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75)
    expect(folded.split('\r\n').map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(long)
  })
  it('makes all-day events with an exclusive end date, reminders and CRLF line ends', () => {
    const ics = buildIcs([{ uid: 'x@techieshelp.com', title: 'Windows Server 2016: end of support', date: '2027-01-12', reminders: [{ daysBefore: 30 }, { daysBefore: 0 }] }], { now, calendarName: 'IT deadlines' })
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(ics).toContain('DTSTART;VALUE=DATE:20270112\r\nDTEND;VALUE=DATE:20270113')
    expect(ics).toContain('DTSTAMP:20261212T170000Z')
    expect(ics).toContain('TRIGGER:-P30D')
    expect(ics).toContain('TRIGGER:PT0S')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics.split('\r\n').filter((l) => l === 'BEGIN:VEVENT').length).toBe(1)
  })
  it('supports a monthly repeat (Cloud Cost Explorer reminder)', () => {
    expect(buildIcs([{ uid: 'm', title: 'Import this month’s bill', date: '2027-01-05', repeat: { freq: 'MONTHLY', count: 12 } }], { now })).toContain('RRULE:FREQ=MONTHLY;COUNT=12')
  })
  it('handles month and year ends, and rejects bad dates', () => {
    expect(nextDay('2027-12-31')).toBe('2028-01-01')
    expect(nextDay('2028-02-28')).toBe('2028-02-29')
    expect(() => buildIcs([{ uid: 'b', title: 'x', date: '12/01/2027' }])).toThrow()
  })
})
