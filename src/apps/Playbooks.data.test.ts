import { describe, expect, it } from 'vitest'
import { PLAYBOOKS } from './Playbooks.data'

describe('IR playbooks', () => {
  it('have unique step ids', () => {
    const ids = PLAYBOOKS.flatMap((p) => p.phases.flatMap((ph) => ph.steps.map((s) => s.id)))
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('cover the three scenarios', () => {
    expect(PLAYBOOKS.map((p) => p.id)).toEqual(['m365', 'phish', 'ransom'])
    for (const p of PLAYBOOKS) expect(p.phases.flatMap((x) => x.steps).length).toBeGreaterThan(8)
  })
})
