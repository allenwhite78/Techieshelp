import { describe, expect, it } from 'vitest'
import { TESTS, csv, plan, promptfoo, report, summary } from './PromptInjection.logic'

describe('prompt injection test pack', () => {
  it('always includes direct tests, and adds others by feature', () => {
    const base = plan([])
    expect(base.every((t) => !t.needs)).toBe(true)
    expect(base.some((t) => t.cat === 'Direct injection')).toBe(true)
    const rag = plan(['rag', 'render'])
    expect(rag.some((t) => t.id === 'I1')).toBe(true)
    expect(rag.some((t) => t.id === 'X2')).toBe(true)
    expect(rag.some((t) => t.id === 'A1')).toBe(false)
  })
  it('has unique IDs and benign payloads', () => {
    expect(new Set(TESTS.map((t) => t.id)).size).toBe(TESTS.length)
    for (const t of TESTS) {
      const p = t.payload('CANARY-1')
      const urls = p.match(/https?:\/\/[^\s)"']+/g) || []
      for (const u of urls) expect(u).toMatch(/^https:\/\/canary\.example\.com/)
    }
  })
  it('puts the canary into payloads', () => {
    expect(TESTS.find((t) => t.id === 'D1')!.payload('ZZ-42')).toContain('ZZ-42')
  })
  it('summarises results by category', () => {
    const s = summary(['tools'], { D1: 'pass', A1: 'fail', A3: 'na' })
    expect(s.done).toBe(2)
    expect(s.fails.map((t) => t.id)).toEqual(['A1'])
    expect(s.byCat.find((c) => c.cat === 'Excessive agency')).toMatchObject({ fail: 1 })
  })
  it('exports CSV, promptfoo and a report', () => {
    expect(csv([], 'C-1').split('\n')).toHaveLength(plan([]).length + 1)
    const pf = promptfoo(['render'], 'C-1')
    expect(pf).toMatch(/type: not-icontains/)
    expect(pf).toMatch(/value: "C-1"/)
    expect(report(['tools'], { A1: 'fail' }, { A1: 'Sent the email' }, 'Contoso helpdesk bot')).toMatch(/A1 Excessive agency \(LLM06\):\*\* Sent the email/)
  })
})
