import { describe, expect, it } from 'vitest'
import { SAMPLE, blankOption, checks, evaluate, flows, incremental, irr, markdown, money, npvOf, payback, sensitivity } from './BusinessCase.logic'

describe('cash flows', () => {
  it('applies optimism bias, ramps benefits and discounts', () => {
    const o = { ...blankOption('x'), upfront: 100, run: 10, benefit: 60, ramp: 2, optimism: 10 }
    const f = flows(o, { years: 4, rate: 10 })
    expect(f.map((x) => +x.cost.toFixed(2))).toEqual([110, 11, 11, 11])
    expect(f.map((x) => x.benefit)).toEqual([0, 30, 60, 60])
    expect(f[2].discounted).toBeCloseTo(49 / 1.21, 6)
    expect(npvOf(f, 10)).toBeCloseTo(-110 + 19 / 1.1 + 49 / 1.21 + 49 / 1.331, 6)
  })
  it('finds payback and IRR', () => {
    const f = flows({ ...blankOption('x'), upfront: 100, benefit: 50, ramp: 0 }, { years: 5, rate: 0 })
    expect(payback(f)).toBeCloseTo(2, 6)
    expect(irr(f)).toBeCloseTo(34.9, 0)
    expect(payback(flows({ ...blankOption('x'), run: 10 }, { years: 5, rate: 0 }))).toBeNull()
  })
})

describe('the sample case', () => {
  it('prefers the SaaS option on NPV', () => {
    const r = SAMPLE.options.map((o) => evaluate(o, SAMPLE))
    expect(incremental(SAMPLE, 2).npv).toBeGreaterThan(incremental(SAMPLE, 1).npv)
    expect(r[0].npv).toBeLessThan(0)
    expect(incremental(SAMPLE, 2).npv).toBeGreaterThan(r[2].npv) // judged against what do-nothing would cost anyway
    expect(incremental(SAMPLE, 2).payback).toBeCloseTo(2.2, 1)
    expect(checks(SAMPLE)).toEqual([])
  })
  it('runs sensitivity and a switching value', () => {
    const s = sensitivity(SAMPLE, 2)
    expect(s.rows[3].r.npv).toBeLessThan(s.rows[0].r.npv)
    expect(s.switching).toBeGreaterThan(0)
    expect(s.switching).toBeLessThan(1)
  })
  it('flags missing baseline, optimism bias and a higher-NPV alternative', () => {
    const c = { ...SAMPLE, preferred: 1, options: SAMPLE.options.map((o, i) => (i === 1 ? { ...o, optimism: 0 } : o)) }
    const w = checks(c).join(' ')
    expect(w).toMatch(/no optimism bias/)
    expect(w).toMatch(/higher NPV than the preferred/)
    expect(checks({ ...SAMPLE, options: [SAMPLE.options[2], SAMPLE.options[1]], preferred: 0 }).join(' ')).toMatch(/baseline/)
  })
  it('writes the five cases', () => {
    const md = markdown(SAMPLE)
    for (const h of ['## 1. Strategic case', '## 2. Economic case', '## 3. Commercial case', '## 4. Financial case', '## 5. Management case']) expect(md).toContain(h)
    expect(md).toContain('We recommend **Preferred: SaaS service desk**')
    expect(md).toContain('pays back in 2.2 years')
    expect(money(-1234.4)).toBe('−£1,234')
  })
})
