import { describe, expect, it } from 'vitest'
import { DEFAULTS, calc, check, setup } from './ShutdownSavings.logic'

describe('dev/test shutdown savings', () => {
  it('12 hours on weekdays saves about 64% of compute', () => {
    const r = calc({ ...DEFAULTS, storageMonthly: 0 })
    expect(r.onHoursWeek).toBe(60)
    expect(r.savingPct).toBeCloseTo((108 / 168) * 100, 5)
  })
  it('storage keeps being charged', () => {
    const r = calc(DEFAULTS)
    expect(r.after).toBeGreaterThan(DEFAULTS.vms * DEFAULTS.storageMonthly)
    expect(r.annualSaving).toBeCloseTo(r.monthlySaving * 12)
  })
  it('validates times', () => {
    expect(check({ ...DEFAULTS, start: '19:00', end: '07:00' }).map((x) => x.field)).toContain('end')
    expect(check({ ...DEFAULTS, start: '25:00' }).map((x) => x.field)).toContain('start')
    expect(check(DEFAULTS)).toEqual([])
  })
  it('generates schedules in the chosen time zone', () => {
    const s = setup(DEFAULTS)
    expect(s.aws).toContain('cron(0 7 ? * MON-FRI *)')
    expect(s.aws).toContain('cron(0 19 ? * MON-FRI *)')
    expect(s.aws).toContain('Europe/London')
    expect(s.gcp).toContain('--vm-stop-schedule="0 19 * * 1-5"')
    expect(s.azure).toContain('--time 1900')
  })
})
