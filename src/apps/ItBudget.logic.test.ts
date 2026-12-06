import { describe, expect, it } from 'vitest'
import { SAMPLE, checks, money, renewals, summarise, toCsv, toMarkdown } from './ItBudget.logic'

describe('IT budget', () => {
  it('summarises the sample', () => {
    const s = summarise(SAMPLE)
    expect(s.total).toBe(1355500)
    expect(s.capex).toBe(165000 + 42000)
    expect(s.change).toBe(45000 + 42000 + 85000)
    expect(s.pnl).toBeCloseTo(s.opex + s.capex / 3, 6)
    expect(s.perUser).toBeCloseTo(1355500 / 450, 6)
    expect(s.byCat[0].c).toBe('People')
    expect(s.revenuePct).toBeCloseTo(2.82, 2)
  })
  it('groups renewals by month', () => {
    const r = renewals(SAMPLE, '2027-04')
    expect(r).toHaveLength(12)
    expect(r[0]).toMatchObject({ key: '2027-04', total: 30000 })
    expect(r.find((x) => x.key === '2027-07')!.items[0].name).toBe('Microsoft 365 E3')
    expect(r[11].key).toBe('2028-03')
  })
  it('checks against indicative ranges', () => {
    const c = checks(SAMPLE, summarise(SAMPLE)).map((x) => `${x.level}:${x.msg}`).join('\n')
    expect(c).toMatch(/ok:Run 87%|warn:87% goes on running/)
    expect(c).toMatch(/64 users per IT staff/)
    expect(c).toMatch(/Security is 4\.1%/)
    const noTraining = { ...SAMPLE, lines: SAMPLE.lines.filter((l) => l.category !== 'Training') }
    expect(checks(noTraining, summarise(noTraining)).some((x) => /No training/.test(x.msg))).toBe(true)
  })
  it('exports', () => {
    expect(toCsv(SAMPLE).split('\n')[1]).toBe('IT team salaries and on-costs,People,run,opex,455000,,Head of IT')
    const md = toMarkdown(SAMPLE, summarise(SAMPLE), '2027-04')
    expect(md).toContain('# IT budget 2027/28: Contoso Ltd')
    expect(md).toContain('**Jul 27:** Microsoft 365 E3')
    expect(money(-1500.4)).toBe('−£1,500')
  })
})
