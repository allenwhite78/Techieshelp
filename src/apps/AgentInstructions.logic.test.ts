import { describe, expect, it } from 'vitest'
import { BLANK, PRESETS, checks, render } from './AgentInstructions.logic'

const next = PRESETS[0].spec
describe('agent instructions', () => {
  it('renders CLAUDE.md with commands, structure and @ imports', () => {
    const c = render(next, 'claude')
    expect(c.startsWith('# contoso-portal\n')).toBe(true)
    expect(c).toContain('- Test: `npm test`')
    expect(c).toContain('- `src/app`: routes and pages (server components by default)')
    expect(c).toContain('- @README.md: setup')
    expect(c).not.toContain('Build: ``')
  })
  it('renders the other formats', () => {
    expect(render(next, 'agents')).toContain('# AGENTS.md')
    expect(render(next, 'agents')).toContain('- `README.md`: setup')
    expect(render(next, 'copilot').startsWith('# Copilot instructions for contoso-portal')).toBe(true)
    const cur = render(next, 'cursor')
    expect(cur.startsWith('---\ndescription: Project conventions for contoso-portal\nglobs:\nalwaysApply: true\n---')).toBe(true)
    expect(cur).toContain('# Commands')
  })
  it('skips empty sections', () => {
    const r = render({ ...BLANK, name: 'x', test: 'make test' }, 'claude')
    expect(r).toBe('# x\n\n## Commands\n\n- Test: `make test`\n')
  })
  it('warns about secrets, missing tests and vague rules', () => {
    const w = checks({ ...BLANK, dos: 'Write clean code', security: 'token ghp_abcdefghijklmnopqrstuvwxyz0123456789' }).map((x) => x.msg).join(' ')
    expect(w).toMatch(/contains a secret/)
    expect(w).toMatch(/No test command/)
    expect(w).toMatch(/Vague rules/)
    expect(checks(next).filter((x) => x.level === 'warn')).toEqual([])
  })
})
