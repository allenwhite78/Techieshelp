import { describe, expect, it } from 'vitest'
import { EMPTY, PRESETS, SAMPLE, checks, iso, policy, register, summary } from './AiPolicy.logic'

describe('AI acceptable use policy', () => {
  it('writes a policy with the organisation, tools and contact', () => {
    const p = policy(SAMPLE)
    expect(p).toMatch(/^# Contoso Ltd AI Acceptable Use Policy/)
    expect(p).toContain('GitHub Copilot Business')
    expect(p).toContain('security@contoso.example.com')
    expect(p).toMatch(/Free consumer chatbots/)
  })
  it('lists which tools can take each classification', () => {
    const p = policy(SAMPLE)
    expect(p).toMatch(/\| Confidential \| Microsoft 365 Copilot \(work account\), GitHub Copilot Business \|/)
    expect(p).toMatch(/\| Restricted .* \| No AI tools \|/)
  })
  it('numbers sections without gaps when disclosure is off', () => {
    const p = policy({ ...SAMPLE, disclose: [], training: 'none', extra: '' })
    const nums = [...p.matchAll(/^## (\d+)\./gm)].map((m) => Number(m[1]))
    expect(nums).toEqual(nums.map((_, i) => i + 1))
  })
  it('warns about an empty policy', () => {
    const t = checks(EMPTY).map((c) => c.text).join(' ')
    expect(t).toMatch(/No approved tools/)
    expect(t).toMatch(/No contact/)
  })
  it('warns when restricted data is allowed and when people decisions are unreviewed', () => {
    const s = { ...SAMPLE, tools: [{ name: 'X', status: 'approved' as const, maxData: 'restricted' as const, personal: true, notes: '' }], review: [], prohibited: [] }
    const t = checks(s).map((c) => c.text).join(' ')
    expect(t).toMatch(/allows Restricted data/)
    expect(t).toMatch(/Articles 22A to 22D/)
    expect(t).toMatch(/Credentials/)
  })
  it('is clean for the sample', () => {
    expect(checks(SAMPLE).filter((c) => c.level === 'warn')).toHaveLength(0)
  })
  it('makes a staff summary and a CSV register', () => {
    expect(summary(SAMPLE)).toMatch(/If in doubt, leave it out/)
    const r = register({ ...SAMPLE, tools: [{ name: 'A, B', status: 'approved', maxData: 'internal', personal: false, notes: 'say "hi"' }] })
    expect(r.split('\n')[1]).toBe('"A, B",Approved,Internal,No,"say ""hi"""')
  })
  it('maps to ISO 42001 Annex A themes', () => {
    const m = iso(SAMPLE)
    expect(m.map((x) => x.a)).toEqual(['A.2', 'A.3', 'A.4', 'A.5', 'A.6', 'A.7', 'A.8', 'A.9', 'A.10'])
    expect(m.every((x) => x.ok)).toBe(true)
  })
  it('has presets', () => expect(PRESETS.length).toBe(3))
})
