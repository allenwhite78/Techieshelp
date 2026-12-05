import { describe, expect, it } from 'vitest'
import { LIBRARY, checkList, markdown, toChosen } from './Principles.data'

describe('architecture principles', () => {
  it('library entries are complete and unique', () => {
    expect(new Set(LIBRARY.map((p) => p.id)).size).toBe(LIBRARY.length)
    for (const p of LIBRARY) { expect(p.statement).toBeTruthy(); expect(p.rationale).toBeTruthy(); expect(p.implications.length).toBeGreaterThan(0) }
  })
  it('renders TOGAF-style Markdown', () => {
    const md = markdown('Contoso', [toChosen(LIBRARY[0])])
    expect(md).toContain('# Contoso architecture principles')
    expect(md).toContain('## P1. Business value first')
    expect(md).toContain('**Rationale:**')
    expect(md).toContain('- Every initiative')
  })
  it('warns about empty implications and long lists', () => {
    expect(checkList([{ id: 'x', name: 'X', statement: 's', rationale: '', implications: '' }])[0]).toMatch(/no implications/)
    expect(checkList(LIBRARY.map(toChosen))[0]).toMatch(/is a lot/)
  })
})
