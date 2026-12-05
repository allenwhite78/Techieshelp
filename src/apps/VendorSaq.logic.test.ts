import { describe, expect, it } from 'vitest'
import { DEFAULTS, QUESTIONS, build, tier, toCsv, toMarkdown } from './VendorSaq.logic'

describe('vendor security questionnaire', () => {
  it('tiers suppliers by risk', () => {
    expect(tier({ ...DEFAULTS, data: 'none', access: 'none', critical: 'low', service: 'hardware' }).tier).toBe(1)
    expect(tier(DEFAULTS).tier).toBe(2)
    expect(tier({ ...DEFAULTS, access: 'admin', critical: 'high' }).tier).toBe(3)
  })
  it('includes only relevant questions', () => {
    const low = build({ ...DEFAULTS, data: 'none', access: 'none', critical: 'low', service: 'hardware' })
    expect(low.questions.every((q) => q.tier === 1)).toBe(true)
    expect(low.questions.some((q) => q.id === 'DAT-1')).toBe(false)
    const pci = build({ ...DEFAULTS, data: 'payment' })
    expect(pci.questions.some((q) => q.id === 'DAT-7')).toBe(true)
    expect(build(DEFAULTS).questions.some((q) => q.id === 'DAT-5')).toBe(true)
  })
  it('ids are unique and exports work', () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length)
    expect(toCsv(DEFAULTS).split('\n')[0]).toBe('ID,Area,Question,Evidence requested,ISO 27001:2022,Cyber Essentials,Supplier answer,Rating')
    expect(toMarkdown(DEFAULTS)).toContain('# Supplier security questionnaire: Fabrikam CRM Ltd')
  })
})
