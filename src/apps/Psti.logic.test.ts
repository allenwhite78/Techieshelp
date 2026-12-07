import { describe, expect, it } from 'vitest'
import { EMPTY, PSTI, SAMPLE, disclosure, gapReport, scope, securityTxt, statement, summary, warnings } from './Psti.logic'

describe('PSTI readiness', () => {
  it('applies Schedule 3 exceptions', () => {
    expect(scope({ ...EMPTY, type: 'smart' }).inScope).toBe(true)
    expect(scope({ ...EMPTY, type: 'computer' }).inScope).toBe(false)
    expect(scope({ ...EMPTY, type: 'kids-computer' }).inScope).toBe(true)
    expect(scope({ ...EMPTY, type: 'vehicle' }).why).toMatch(/25 February 2025/)
  })
  it('lists legal gaps for anything not done', () => {
    const s = summary(SAMPLE)
    const ids = s.legalGaps.map((g) => g.i.id)
    expect(ids).toEqual(expect.arrayContaining(['pw-serial', 'vr-status', 'sp-price', 'soc-std', 'soc-ship']))
    expect(s.ready).toBe(false)
  })
  it('is ready when every legal item is done', () => {
    const answers = Object.fromEntries(PSTI.flatMap((g) => g.items.map((i) => [i.id, 'yes' as const])))
    expect(summary({ ...SAMPLE, answers }).ready).toBe(true)
  })
  it('ignores N/A items in scores', () => {
    const s = summary({ ...EMPTY, answers: { 'pw-unique': 'yes', 'pw-counter': 'na', 'pw-public': 'na', 'pw-serial': 'na', 'pw-guess': 'na' } })
    expect(s.legal[0].pct).toBe(1)
  })
  it('writes a statement of compliance with the Schedule 4 contents', () => {
    const t = statement(SAMPLE)
    for (const x of ['Contoso Home Indoor air quality sensor AQ-200', 'batch 2026-41', 'Contoso Devices Ltd', 'prepared by or on behalf of', 'ETSI EN 303 645 V3.1.3 (2024-09), provisions 5.1-1, 5.1-2, 5.2-1 and 5.3-13', '31 December 2031', 'Alex Morgan', 'Head of Product Security', 'Sunderland']) expect(t).toContain(x)
  })
  it('writes a disclosure policy with timings and security.txt', () => {
    expect(disclosure(SAMPLE)).toMatch(/within 5 working days/)
    expect(disclosure(SAMPLE)).toMatch(/every 30 days/)
    expect(securityTxt(SAMPLE)).toMatch(/^Contact: mailto:security@contoso-home\.example\.com\nExpires: \d{4}-\d\d-\d\dT/)
  })
  it('warns about serial-derived passwords, EU rules and importers', () => {
    const w = warnings({ ...SAMPLE, role: 'importer' }).join(' ')
    expect(w).toMatch(/keyed hash/)
    expect(w).toMatch(/11 December 2027/)
    expect(w).toMatch(/importer/)
  })
  it('makes a gap report', () => {
    expect(gapReport(SAMPLE)).toMatch(/\[Missing\] A published way to report security issues/)
  })
})
