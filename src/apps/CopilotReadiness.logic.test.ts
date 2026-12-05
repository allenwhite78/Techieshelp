import { describe, expect, it } from 'vitest'
import { ITEMS, actions, score, verdict, toMarkdown, type Answers } from './CopilotReadiness.logic'

const all = (v: 'yes' | 'no'): Answers => Object.fromEntries(ITEMS.map((i) => [i.id, v]))

describe('Copilot readiness', () => {
  it('has unique ids', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
  })
  it('scores weighted answers', () => {
    expect(score(all('yes'))).toBe(100)
    expect(score(all('no'))).toBe(0)
    expect(score({})).toBe(0)
    const half = Object.fromEntries(ITEMS.map((i) => [i.id, 'partial'])) as Answers
    expect(score(half)).toBe(50)
  })
  it('flags open blockers', () => {
    expect(verdict({}).label).toMatch(/Answer/)
    expect(verdict({ ...all('yes'), everyone: 'partial' }).label).toMatch(/1 blocker/)
    expect(verdict(all('yes')).label).toMatch(/wider rollout/)
  })
  it('orders actions blockers first', () => {
    const acts = actions({ ...all('yes'), training: 'no', mfa: 'no', labels: 'partial' })
    expect(acts.map((i) => i.id)).toEqual(['mfa', 'labels', 'training'])
    expect(toMarkdown({ mfa: 'no' }, 'Contoso')).toContain('# Microsoft 365 Copilot readiness: Contoso')
  })
})
