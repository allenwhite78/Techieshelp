import { describe, expect, it } from 'vitest'
import { CATS, TEMPLATES, fill, missing, search } from './PromptLib.data'

describe('IT prompt library', () => {
  it('every placeholder has a field, and every field is used', () => {
    for (const t of TEMPLATES) {
      const used = new Set([...t.text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]))
      for (const k of used) expect(t.fields.some((f) => f.key === k), `${t.id}: ${k}`).toBe(true)
      for (const f of t.fields) expect(used.has(f.key), `${t.id}: unused ${f.key}`).toBe(true)
      expect(CATS as readonly string[]).toContain(t.cat)
    }
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length)
  })
  it('fills values and drops empty optional lines', () => {
    const t = TEMPLATES.find((x) => x.id === 'log-triage')!
    const out = fill(t, { log: 'ERR 809', context: 'VPN down' })
    expect(out).toContain('Context: VPN down.')
    expect(out).not.toContain('Platform:')
    expect(fill(t, { log: 'x', context: 'y', platform: 'Windows 11' })).toContain('Platform: Windows 11')
  })
  it('shows labels for missing values', () => {
    const t = TEMPLATES.find((x) => x.id === 'inc-update')!
    expect(fill(t, {})).toContain('[Next update time]')
    expect(missing(t, { facts: 'x' })).toEqual(['Next update time'])
  })
  it('searches by text and category', () => {
    expect(search('powershell', '').map((t) => t.id)).toContain('script-ps')
    expect(search('', 'Security').every((t) => t.cat === 'Security')).toBe(true)
  })
})
