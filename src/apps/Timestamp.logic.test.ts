import { describe, expect, it } from 'vitest'
import { formats, inZone, parseTimestamp, relative } from './Timestamp.logic'

const first = (s: string) => parseTimestamp(s, 2026)[0]

describe('timestamp converter', () => {
  it('reads epoch in s, ms, µs and ns', () => {
    expect(first('1796381769').ms).toBe(1796381769000)
    expect(first('1796381769104').ms).toBe(1796381769104)
    expect(first('1796381769104000').ms).toBe(1796381769104)
    expect(first('1796381769104000000').as).toBe('Unix nanoseconds')
  })
  it('reads Windows FILETIME / AD timestamps', () => {
    const r = parseTimestamp('133777440000000000', 2026)[0]
    expect(r.as).toMatch(/^Windows FILETIME/)
    expect(new Date(r.ms).toISOString()).toBe('2024-12-04T00:00:00.000Z')
    expect(formats(Date.UTC(2024, 11, 4)).find((f) => f.label.startsWith('Windows'))!.value).toBe('133777440000000000')
  })
  it('reads ISO, Apache, syslog and US dates', () => {
    expect(first('2026-12-04T10:53:01+01:00').ms).toBe(Date.UTC(2026, 11, 4, 9, 53, 1))
    expect(first('2026-12-04').assumedUtc).toBe(true)
    expect(first('04/Dec/2026:10:53:01 +0000').ms).toBe(Date.UTC(2026, 11, 4, 10, 53, 1))
    expect(first('04/Dec/2026:10:53:01 -0500').ms).toBe(Date.UTC(2026, 11, 4, 15, 53, 1))
    expect(first('04/Dec/2026:10:53:01 -0030').ms).toBe(Date.UTC(2026, 11, 4, 11, 23, 1))
    expect(first('04/Dec/2026:10:53:01 +0530').ms).toBe(Date.UTC(2026, 11, 4, 5, 23, 1))
    expect(first('Dec  4 10:53:01').ms).toBe(Date.UTC(2026, 11, 4, 10, 53, 1))
    const both = parseTimestamp('4/12/2026 10:53:01 PM')
    expect(both).toHaveLength(2)
    expect(both[0].ms).toBe(Date.UTC(2026, 3, 12, 22, 53, 1))
    expect(both[1].ms).toBe(Date.UTC(2026, 11, 4, 22, 53, 1))
  })
  it('reads Excel serial dates and rejects nonsense', () => {
    expect(parseTimestamp('46360').some((r) => r.as.startsWith('Excel') && new Date(r.ms).toISOString().startsWith('2026-12-04'))).toBe(true)
    expect(parseTimestamp('banana')).toEqual([])
  })
  it('formats zones and relative time', () => {
    expect(inZone(Date.UTC(2026, 6, 1, 12), 'Europe/London')).toMatch(/13:00:00/)
    expect(inZone(0, 'Not/AZone')).toBeNull()
    expect(relative(0, 90_000)).toBe('2 minutes ago')
  })
  it('refuses dates that don’t exist, and reads day-first dates', () => {
    for (const x of ['2026-02-30', '31/Feb/2026:10:00:00 +0000', '13/13/2026 10:00']) expect(parseTimestamp(x), x).toEqual([])
    expect(parseTimestamp('25/12/2026 10:00')).toEqual([{ ms: Date.UTC(2026, 11, 25, 10), as: 'UK/EU date D/M/YYYY (read as UTC)', assumedUtc: true }])
    expect(parseTimestamp('25/12/2026')).toHaveLength(1)
  })
  it('puts a December syslog line in last year when read in January', () => {
    const jan = Date.UTC(2027, 0, 5)
    expect(parseTimestamp('Dec 28 10:00:00', 2027, jan)[0].ms).toBe(Date.UTC(2026, 11, 28, 10))
    expect(parseTimestamp('Jan  5 00:00:00', 2027, jan)[0].ms).toBe(jan)
  })
  it('keeps FILETIME and ticks exact', () => {
    const f = formats(1700000000123)
    expect(f.find((x) => x.label.startsWith('Windows'))!.value).toBe('133444736001230000')
    expect(f.find((x) => x.label === '.NET ticks')!.value).toBe('638355968001230000')
  })
})
