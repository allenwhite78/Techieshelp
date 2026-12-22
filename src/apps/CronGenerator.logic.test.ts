import { describe as d, expect, it } from 'vitest'
import { describe, englishToCron, looksLikeCron, nextRuns, parseCron, toSystemd, toWindows, type Spec } from './CronGenerator.logic'

const P = (e: string) => {
  const s = parseCron(e)
  if (typeof s === 'string') throw new Error(s)
  return s as Spec
}

d('parseCron', () => {
  it('parses lists, ranges, steps and names', () => {
    const s = P('*/15 9-17 1,15 JAN-MAR MON-FRI')
    expect(s.sets.minute).toEqual([0, 15, 30, 45])
    expect(s.sets.hour).toHaveLength(9)
    expect(s.sets.month).toEqual([1, 2, 3])
    expect(s.sets.dow).toEqual([1, 2, 3, 4, 5])
  })
  it('treats 7 as Sunday and expands macros', () => {
    expect(P('0 0 * * 7').sets.dow).toEqual([0])
    expect(P('@daily').expr).toBe('0 0 * * *')
  })
  it('gives plain-English errors', () => {
    expect(parseCron('61 * * * *')).toMatch(/minute must be between 0 and 59/)
    expect(parseCron('* * * *')).toMatch(/5 fields/)
    expect(parseCron('0 0 0 * * *')).toMatch(/6 fields/)
    expect(parseCron('0 0 * * FOO')).toMatch(/day of week/)
    expect(parseCron('0 5-1 * * *')).toMatch(/backwards/)
  })
})

d('describe', () => {
  it('reads naturally', () => {
    expect(describe(P('*/5 * * * *'))).toBe('Every 5 minutes')
    expect(describe(P('0 2 * * *'))).toBe('At 02:00')
    expect(describe(P('0 9 * * 1-5'))).toBe('At 09:00, on Monday to Friday')
    expect(describe(P('30 3 * * 0'))).toBe('At 03:30, on Sundays')
    expect(describe(P('0 1 1 * *'))).toBe('At 01:00, on the 1st of the month')
    expect(describe(P('*/15 9-17 * * 1-5'))).toBe('Every 15 minutes between 09:00 and 17:59, on Monday to Friday')
    expect(describe(P('0 * * * *'))).toBe('Every hour, on the hour')
  })
})

d('nextRuns', () => {
  it('finds the next weekday 09:00', () => {
    const from = new Date(2026, 11, 4, 10, 0) // Fri 4 Dec 2026 10:00 local
    const runs = nextRuns(P('0 9 * * 1-5'), from, 2)
    expect(runs[0].getDay()).toBe(1) // Monday
    expect(runs[0].getHours()).toBe(9)
    expect(runs[1].getDay()).toBe(2)
  })
  it('uses OR when both day fields are restricted', () => {
    const runs = nextRuns(P('0 0 13 * 5'), new Date(2026, 0, 1), 6)
    expect(runs.every((r) => r.getDate() === 13 || r.getDay() === 5)).toBe(true)
  })
  it('handles Feb 29', () => {
    const runs = nextRuns(P('0 0 29 2 *'), new Date(2026, 0, 1), 1)
    expect(runs[0].getFullYear()).toBe(2028)
  })
})

d('englishToCron', () => {
  it.each([
    ['every 5 minutes', '*/5 * * * *'],
    ['every day at 2am', '0 2 * * *'],
    ['every weekday at 9:30', '30 9 * * 1-5'],
    ['every monday and friday at 17:30', '30 17 * * 1,5'],
    ['on the 1st of every month at 1am', '0 1 1 * *'],
    ['every hour', '0 * * * *'],
    ['every 15 minutes between 9am and 5pm on weekdays', '*/15 9-16 * * 1-5'],
    ['every sunday at 3:30am', '30 3 * * 0'],
    ['daily at noon', '0 12 * * *'],
  ])('%s -> %s', (en, cron) => expect(englishToCron(en)).toBe(cron))
  it('returns null when it does not understand', () => expect(englishToCron('whenever the moon is full')).toBeNull())
  it('detects cron vs English', () => {
    expect(looksLikeCron('*/5 * * * *')).toBe(true)
    expect(looksLikeCron('@daily')).toBe(true)
    expect(looksLikeCron('every day at 2am')).toBe(false)
  })
})

d('translations', () => {
  it('systemd', () => {
    expect(toSystemd(P('*/15 9-17 * * 1-5')).onCalendar).toBe('Mon..Fri *-*-* 09..17:00/15:00')
    expect(toSystemd(P('0 2 * * *')).onCalendar).toBe('*-*-* 02:00:00')
    expect(toSystemd(P('0 0 13 * 5')).caveat).toMatch(/BOTH/)
  })
  it('windows', () => {
    const w = toWindows(P('0 9 * * 1-5'), 'C:\\Scripts\\backup.ps1', 'Backup')
    expect('ps' in w && w.ps).toContain('-Weekly -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At \'09:00\'')
    expect('ps' in w && w.ps).toContain('powershell.exe')
    const daily = toWindows(P('0 2 * * *'), 'C:\\x.cmd', 'X')
    expect('schtasks' in daily && daily.schtasks).toContain('/SC DAILY /ST 02:00')
    expect('error' in toWindows(P('0 9,17 * * *'), 'x', 'x')).toBe(true)
  })
  it('needs both day fields when one starts with *, as crontab(5) says', () => {
    // Debian's own example: midnight on Sundays that fall on an odd date
    const s = parseCron('0 0 */2 * sun') as Spec
    expect(nextRuns(s, new Date(2026, 11, 22), 2).map((d) => d.getDate())).toEqual([27, 3])
    expect(describe(s)).toMatch(/but only on Sundays/)
    expect(toSystemd(s).caveat).toBeUndefined()
    expect(toSystemd(parseCron('0 0 1 * mon') as Spec).caveat).toMatch(/EITHER/)
  })
  it('says when a step starts again, and refuses a drifting Windows task', () => {
    expect(describe(parseCron('*/7 * * * *') as Spec)).toBe('Every 7 minutes, starting again at the top of each hour')
    expect(describe(parseCron('*/45 * * * *') as Spec)).toBe('At minutes 0 and 45 of every hour')
    expect(describe(parseCron('0 */5 * * *') as Spec)).toMatch(/starting again at midnight/)
    expect(toWindows(parseCron('*/7 * * * *') as Spec, 'x.cmd', 't')).toHaveProperty('error')
    expect(toWindows(parseCron('*/15 * * * *') as Spec, 'x.cmd', 't')).toHaveProperty('ps')
  })
  it('writes weekdays systemd accepts', () => {
    expect(toSystemd(parseCron('0 6 * * 0-2') as Spec).onCalendar).toBe('Mon,Tue,Sun *-*-* 06:00:00')
    expect(toSystemd(parseCron('0 6 * * */2') as Spec).onCalendar).toBe('Tue,Thu,Sat,Sun *-*-* 06:00:00')
    expect(toSystemd(parseCron('0 6 * * 1-5') as Spec).onCalendar).toBe('Mon..Fri *-*-* 06:00:00')
  })
  it('can work on a UTC clock whatever the computer is set to', () => {
    const s = parseCron('0 9 * * *') as Spec
    expect(nextRuns(s, new Date('2026-07-01T12:00:00Z'), 2, 'UTC').map((x) => x.toISOString())).toEqual(['2026-07-02T09:00:00.000Z', '2026-07-03T09:00:00.000Z'])
  })
})
