import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, classify, obligations, record } from './AiAct.logic'

describe('EU AI Act classifier', () => {
  it('puts non-AI, non-EU and excluded uses out of scope', () => {
    expect(classify({ ...EMPTY, isAi: false }).tiers).toEqual(['out'])
    expect(classify({ ...EMPTY, eu: false }).tiers).toEqual(['out'])
    expect(classify({ ...EMPTY, excluded: 'military' }).reasons[0]).toMatch(/Article 2\(3\)/)
    expect(obligations({ ...EMPTY, isAi: false })).toEqual([])
  })
  it('flags prohibited practices', () => {
    const c = classify({ ...EMPTY, prohibited: ['emotion-work'] })
    expect(c.tiers).toContain('prohibited')
    expect(obligations({ ...EMPTY, prohibited: ['social'] }).map((g) => g.group)).toContain('Prohibited practice')
  })
  it('classifies the sample as high-risk with transparency duties', () => {
    const c = classify(SAMPLE)
    expect(c.tiers).toEqual(['high', 'limited'])
    const obs = obligations(SAMPLE)
    const deployer = obs.find((g) => g.group === 'High-risk: deployer')!
    expect(deployer.items[0].when).toMatch(/2 December 2027/)
    expect(deployer.items.some((i) => /Tell workers/.test(i.text))).toBe(true)
  })
  it('lets the Article 6(3) exception apply unless the system profiles people', () => {
    expect(classify({ ...SAMPLE, derogation: ['prep'], profiling: false }).tiers).toEqual(['limited'])
    expect(classify({ ...SAMPLE, derogation: ['prep'], profiling: true }).tiers).toContain('high')
  })
  it('dates Annex I products to August 2028', () => {
    const obs = obligations({ ...EMPTY, role: 'provider', annexI: true })
    expect(obs.find((g) => g.group === 'High-risk: provider')!.items[0].when).toMatch(/2 August 2028/)
  })
  it('requires a FRIA for credit scoring deployers', () => {
    const obs = obligations({ ...EMPTY, annexIII: ['services'] })
    expect(obs.find((g) => g.group === 'High-risk: deployer')!.items.some((i) => /fundamental rights impact/.test(i.text))).toBe(true)
  })
  it('handles synthetic content marking with the Omnibus grace period', () => {
    const t = obligations({ ...EMPTY, role: 'provider', transparency: ['synthetic'] }).find((g) => g.group === 'Transparency')!
    expect(t.items[0].when).toMatch(/2 December 2026/)
  })
  it('adds GPAI duties', () => {
    expect(obligations({ ...EMPTY, gpai: 'systemic' }).find((g) => /systemic/.test(g.group))!.items).toHaveLength(2)
  })
  it('is minimal risk with no triggers', () => {
    expect(classify(EMPTY).tiers).toEqual(['minimal'])
  })
  it('writes an assessment record', () => {
    const r = record(SAMPLE)
    expect(r).toMatch(/\*\*Result:\*\* High-risk \+ Transparency obligations/)
    expect(r).toMatch(/Art\. 26/)
  })
})

describe('prohibited-practice dates (tool audit, 11 Dec 2026)', () => {
  it('gives the intimate-imagery and CSAM ban its own date, 2 December 2026', async () => {
    const { prohibitedSince } = await import('./AiAct.logic')
    expect(prohibitedSince(['ncii'])).toMatch(/^Since 2 December 2026/)
    expect(prohibitedSince(['social-scoring'])).toBe('Since 2 February 2025')
    expect(prohibitedSince(['social-scoring', 'ncii'])).toMatch(/2 February 2025.*2 December 2026/)
  })
})
