import { describe, expect, it } from 'vitest'
import { ALL_ITEMS, PILLARS, overall, report, risks, scorePillar, type Answer } from './WellArchitected.logic'

describe('Well-Architected checklist', () => {
  it('has unique ids', () => {
    expect(new Set(ALL_ITEMS.map((i) => i.id)).size).toBe(ALL_ITEMS.length)
  })
  it('scores with weights and ignores N/A', () => {
    const rel = PILLARS.find((p) => p.key === 'rel')!
    expect(scorePillar(rel, {}).score).toBeNull()
    const all: Record<string, Answer> = Object.fromEntries(rel.items.map((i) => [i.id, 'yes']))
    expect(scorePillar(rel, all).score).toBe(100)
    expect(scorePillar(rel, { ...all, rel1: 'no' }).score).toBe(Math.round(((15 - 3) / 15) * 100))
    expect(scorePillar(rel, { ...all, rel1: 'na' }).score).toBe(100)
  })
  it('ranks risks by weight and severity', () => {
    const r = risks({ sus1: 'partial', rel1: 'no', cost2: 'no' })
    expect(r.map((x) => x.level)).toEqual(['High', 'Medium', 'Low'])
  })
  it('averages pillars and writes a report', () => {
    expect(overall({})).toBeNull()
    const md = report('Portal', { sec1: 'no', ops1: 'yes' }, { sec1: 'Two admins without MFA' }, '2026-12-04')
    expect(md).toContain('# Well-Architected review: Portal')
    expect(md).toContain('- **High** (Security)')
    expect(md).toContain('[No] All human access uses SSO with MFA, and nobody uses root/global admin day to day: _Two admins without MFA_')
  })
})
