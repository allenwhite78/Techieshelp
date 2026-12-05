import { describe, expect, it } from 'vitest'
import { ROLES, TASKS, pimCommand, search } from './EntraRoles.data'

describe('Entra role finder', () => {
  it('every role referenced is defined', () => {
    for (const t of TASKS) {
      if (!t.least.startsWith('(')) expect(ROLES[t.least], t.task).toBeDefined()
      for (const a of t.alternatives) expect(ROLES[a], a).toBeDefined()
    }
  })
  it('never recommends Global Administrator as least privileged', () => {
    expect(TASKS.some((t) => t.least === 'Global Administrator')).toBe(false)
  })
  it('searches across words', () => {
    expect(search('bitlocker', 'all')[0].least).toBe('Cloud Device Administrator')
    expect(search('reset password admin', 'all').map((t) => t.least)).toContain('Privileged Authentication Administrator')
    expect(search('', 'Teams').every((t) => t.area === 'Teams')).toBe(true)
  })
  it('PIM command escapes quotes', () => {
    expect(pimCommand("Bob's role", 'a@contoso.com')).toContain("displayName eq 'Bob''s role'")
  })
})
