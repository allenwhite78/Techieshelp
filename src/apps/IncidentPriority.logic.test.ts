import { describe, expect, it } from 'vitest'
import { DEFAULT_ANSWERS, DEFAULT_CONFIG, PRESETS, addTime, checks, classify, fmtDuration, isWorkday, matrixMarkdown, type Config, type Priority } from './IncidentPriority.logic'

describe('classification', () => {
  it('raises impact for critical services and urgency when damage grows', () => {
    expect(classify(DEFAULT_ANSWERS, DEFAULT_CONFIG).priority).toBe(4) // team, workaround
    const outage = classify({ ...DEFAULT_ANSWERS, users: 'org', workaround: false, growing: true }, DEFAULT_CONFIG)
    expect(outage).toMatchObject({ impact: 0, urgency: 0, priority: 1 })
    const crit = classify({ ...DEFAULT_ANSWERS, users: 'one', critical: true }, DEFAULT_CONFIG)
    expect(crit.impact).toBe(1)
    expect(crit.reasons.join(' ')).toMatch(/business-critical/)
    expect(classify({ ...DEFAULT_ANSWERS, users: 'one', request: true }, DEFAULT_CONFIG).priority).toBe(5)
  })
  it('maps onto a 3 × 3 matrix', () => {
    const c: Config = { ...DEFAULT_CONFIG, ...PRESETS[3] }
    expect(classify({ ...DEFAULT_ANSWERS, users: 'org', growing: true }, c).priority).toBe(1)
    expect(classify({ ...DEFAULT_ANSWERS, users: 'one', request: true }, c).priority).toBe(5)
    expect(classify(DEFAULT_ANSWERS, c)).toMatchObject({ impact: 1, urgency: 1, priority: 3 })
  })
})

describe('due times', () => {
  it('adds 24×7 time directly', () => {
    expect(addTime(new Date(2026, 11, 4, 23, 0), 120, '24x7').getHours()).toBe(1)
  })
  it('counts business hours over a weekend and bank holidays', () => {
    // Friday 4 Dec 2026 16:45 + 2 business hours → Monday 7 Dec 10:15
    const d = addTime(new Date(2026, 11, 4, 16, 45), 120, 'business')
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([7, 10, 15])
    // Thursday 24 Dec 17:00 + 1 hour: Christmas (Fri) and the substitute Boxing Day (Mon 28) are skipped
    const x = addTime(new Date(2026, 11, 24, 17, 0), 60, 'business')
    expect([x.getDate(), x.getHours(), x.getMinutes()]).toEqual([29, 9, 30])
    expect(isWorkday(new Date(2027, 2, 29))).toBe(false) // Easter Monday 2027
    const early = addTime(new Date(2026, 11, 7, 7, 0), 30, 'business')
    expect([early.getHours(), early.getMinutes()]).toEqual([9, 30])
  })
  it('formats durations', () => {
    expect(fmtDuration(30, '24x7')).toBe('30 min')
    expect(fmtDuration(240, '24x7')).toBe('4 hours')
    expect(fmtDuration(1530, 'business')).toBe('3 business days')
  })
})

describe('checks and output', () => {
  it('passes the defaults', () => {
    expect(checks(DEFAULT_CONFIG)).toEqual([])
  })
  it('catches inverted cells, too many P1s and business-hours P1', () => {
    const m = DEFAULT_CONFIG.matrix.map((r) => [...r]) as Priority[][]
    m[1][0] = 5
    const w = checks({ ...DEFAULT_CONFIG, matrix: m, targets: { ...DEFAULT_CONFIG.targets, 1: { ...DEFAULT_CONFIG.targets[1], hours: 'business' } } }).join(' ')
    expect(w).toMatch(/Lower impact/)
    expect(w).toMatch(/Friday-evening/)
    const all1 = checks({ ...DEFAULT_CONFIG, matrix: DEFAULT_CONFIG.matrix.map((r) => r.map(() => 1 as Priority)) }).join(' ')
    expect(all1).toMatch(/nothing is/)
  })
  it('writes the matrix as Markdown', () => {
    const md = matrixMarkdown(DEFAULT_CONFIG)
    expect(md).toContain('| **Extensive** | P1 | P1 | P2 | P3 |')
    expect(md).toContain('| P1 Critical | 15 min | 4 hours | every 30 min | 24×7 | Yes |')
  })
})
