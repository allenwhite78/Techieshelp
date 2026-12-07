import { describe, expect, it } from 'vitest'
import { QUESTIONS, ROLES } from './Interview.data'
import { DEFAULTS, bank, checks, pack, scoresheet, screen, suggest, timing } from './Interview.logic'

describe('interview question bank', () => {
  it('has questions for every role and unique ids', () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length)
    for (const r of Object.keys(ROLES)) expect(bank(r, 'senior').length, r).toBeGreaterThanOrEqual(6)
    for (const q of QUESTIONS) expect(q.good.length).toBeGreaterThanOrEqual(3)
  })
  it('filters by level', () => {
    expect(bank('desk', 'junior').every((q) => q.level === 'junior')).toBe(true)
    expect(bank('cloud', 'senior').some((q) => q.level === 'senior')).toBe(true)
  })
  it('suggests a balanced set that fits the time', () => {
    const ids = suggest('sysadmin', 'mid', 60)
    const t = timing({ ...DEFAULTS, picked: ids })
    expect(t.total).toBeLessThanOrEqual(60)
    expect(t.mix.behavioural).toBeGreaterThan(0)
    expect(t.mix.scenario).toBeGreaterThan(0)
    expect(t.mix.technical).toBeGreaterThan(0)
  })
  it('screens questions for protected characteristics', () => {
    expect(screen('Do you have children?')).toEqual(['marriage, pregnancy or family plans'])
    expect(screen('How old are you?')).toEqual(['age'])
    expect(screen('How many sick days did you take last year?')[0]).toMatch(/health/)
    expect(screen('How would you design a VLAN?')).toEqual([])
    const c = checks({ ...DEFAULTS, picked: suggest('sysadmin', 'mid', 60), custom: [{ q: 'Are you planning a family soon?', good: '', kind: 'behavioural' }] })
    expect(c.some((a) => /Equality Act 2010/.test(a.text))).toBe(true)
  })
  it('flags overruns and missing behavioural questions', () => {
    const tech = QUESTIONS.filter((q) => q.kind === 'technical').map((q) => q.id)
    const t = checks({ ...DEFAULTS, picked: tech, minutes: 45 }).map((a) => a.text).join('\n')
    expect(t).toMatch(/minutes of questions for a 45-minute slot/)
    expect(t).toMatch(/No behavioural questions/)
  })
  it('writes a pack and a scoresheet', () => {
    const p = { ...DEFAULTS, picked: ['s1', 'b2'], interviewers: 'Ana, Raj', custom: [{ q: 'Why this job?', good: 'Knows what we do; Clear motivation', kind: 'behavioural' as const }] }
    const md = pack(p)
    expect(md).toContain('## 1. How does Conditional Access decide')
    expect(md).toContain('- [ ] Report-only mode for testing')
    expect(md).toContain('## 3. Why this job?')
    expect(md).toContain('- [ ] Clear motivation')
    const csv = scoresheet(p).trim().split('\n')
    expect(csv[0]).toBe('"#","Question","Type","Ana","Raj","Agreed"')
    expect(csv[csv.length - 1]).toContain('=SUM(D2:D4)')
  })
})
