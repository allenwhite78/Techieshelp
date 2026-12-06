import { describe, expect, it } from 'vitest'
import { DEFAULTS, class4, compare, corpTax, employeeNi, employerNi, equivalentSalary, incomeTax, limited, notes, perm, rateFor, soleTrader, umbrella } from './DayRate.logic'

describe('2026/27 tax engine', () => {
  it('income tax in each band', () => {
    expect(incomeTax(50000).total).toBeCloseTo(7486)
    expect(incomeTax(60000).total).toBeCloseTo(11432)
  })
  it('tapers the personal allowance over £100,000', () => {
    const t = incomeTax(110000)
    expect(t.pa).toBe(7570)
    expect(t.total).toBeCloseTo(33432)
    expect(incomeTax(130000).pa).toBe(0)
  })
  it('taxes dividends on top of salary at 10.75% and 35.75%', () => {
    const t = incomeTax(12570, 40000)
    expect(t.nsTax).toBe(0)
    expect(t.divTax).toBeCloseTo(37200 * 0.1075 + 2300 * 0.3575)
  })
  it('works out NI and corporation tax with marginal relief', () => {
    expect(employeeNi(50270)).toBeCloseTo(3016)
    expect(employeeNi(60000)).toBeCloseTo(3016 + 9730 * 0.02)
    expect(employerNi(12570)).toBeCloseTo(1135.5)
    expect(class4(50270)).toBeCloseTo(37700 * 0.06)
    expect(corpTax(40000)).toBe(7600)
    expect(corpTax(100000)).toBeCloseTo(22750)
    expect(corpTax(300000)).toBe(75000)
  })
})

describe('day rate comparison', () => {
  it('limited company outside IR35 keeps more than an umbrella inside IR35', () => {
    const [ltd, umb, sole] = compare(DEFAULTS)
    expect(ltd.r.takeHome).toBeGreaterThan(umb.r.takeHome)
    expect(sole.r.takeHome).toBeGreaterThan(umb.r.takeHome)
    // drawing every pound as dividends at this level: corporation tax plus dividend tax beats sole trader rates
    expect(notes(DEFAULTS).join(' ')).toMatch(/sole trader keeps more/)
  })
  it('umbrella costs add up to the assignment income', () => {
    const u = umbrella(DEFAULTS)
    const fee = u.lines[0].amount, gross = u.lines[1].amount
    const erNi = u.taxes[0].amount, levy = u.taxes[1].amount
    expect(gross + erNi + levy + fee).toBeCloseTo(DEFAULTS.rate * DEFAULTS.days, 2)
  })
  it('limited company take-home reconciles', () => {
    const l = limited(DEFAULTS)
    const [salary, , , dividends] = l.lines.map((x) => x.amount)
    const personal = l.taxes.slice(2).reduce((a, b) => a + b.amount, 0)
    expect(l.takeHome).toBeCloseTo(salary + dividends - personal)
  })
  it('the equivalent salary gives the same value back', () => {
    const r = limited(DEFAULTS)
    const s = equivalentSalary(r, DEFAULTS)
    expect(perm(s, DEFAULTS).value).toBeCloseTo(r.takeHome + r.pension, 0)
    expect(s).toBeGreaterThan(r.takeHome)
  })
  it('works out the day rate needed for a salary', () => {
    const rate = rateFor(75000, DEFAULTS, 'umbrella')
    const u = umbrella(DEFAULTS, rate)
    expect(u.takeHome + u.pension).toBeCloseTo(perm(75000, DEFAULTS).value, 0)
    expect(rateFor(75000, DEFAULTS, 'limited')).toBeLessThan(rate)
  })
  it('sole trader pays income tax and Class 4', () => {
    const r = soleTrader({ ...DEFAULTS, rate: 300, days: 200, expenses: 0 })
    expect(r.takeHome).toBeCloseTo(60000 - 11432 - (37700 * 0.06 + 9730 * 0.02))
  })
  it('flags the £100k trap and VAT', () => {
    const t = notes({ ...DEFAULTS, rate: 600 }).join(' ')
    expect(t).toMatch(/60% rate/)
    expect(t).toMatch(/VAT/)
  })
})
