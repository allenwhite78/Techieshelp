import { describe, expect, it } from 'vitest'
import { SAMPLE, blank, checks, heatmap, ids, rating, score, sorted, toCsv, toMarkdown } from './RaidLog.logic'

describe('RAID log', () => {
  it('scores and rates on a 5×5 scale', () => {
    expect(score({ ...blank(), likelihood: 4, impact: 5 })).toBe(20)
    expect(score({ ...blank('I'), likelihood: 1, impact: 2 })).toBe(10) // issues have happened
    expect([3, 4, 6, 8, 12, 15, 25].map(rating)).toEqual(['low', 'medium', 'medium', 'high', 'high', 'critical', 'critical'])
  })
  it('numbers items per type and sorts open, highest first', () => {
    expect(ids(SAMPLE.items)).toEqual(['R01', 'R02', 'R03', 'A01', 'I01', 'D01'])
    const s = sorted([{ ...blank(), title: 'low', likelihood: 1, impact: 1 }, { ...blank(), title: 'closed', likelihood: 5, impact: 5, status: 'closed' }, { ...blank(), title: 'high', likelihood: 5, impact: 4 }])
    expect(s.map((x) => x.item.title)).toEqual(['high', 'low', 'closed'])
  })
  it('builds the heat map from open risks only', () => {
    const g = heatmap([{ ...blank(), likelihood: 4, impact: 2 }, { ...blank(), likelihood: 4, impact: 2, status: 'closed' }, { ...blank('I'), impact: 2 }])
    expect(g[1][3]).toBe(1)
    expect(g.flat().reduce((a, b) => a + b)).toBe(1)
  })
  it('flags missing owners, unmitigated high risks and overdue items', () => {
    const c = checks([{ ...blank(), title: 'Big', likelihood: 5, impact: 5, due: '2026-01-01' }, { ...blank('D'), title: 'Dep', owner: 'x' }], '2026-12-05')
    const msgs = c.map((x) => x.msg).join(' ')
    expect(msgs).toMatch(/“Big” has no owner/)
    expect(msgs).toMatch(/critical but has no mitigation/)
    expect(msgs).toMatch(/overdue/)
    expect(msgs).toMatch(/“Dep” needs a date/)
    expect(checks([{ ...blank(), status: 'closed' }], '2026-12-05')).toEqual([])
  })
  it('exports CSV safely and Markdown', () => {
    const csv = toCsv({ project: '', items: [{ ...blank(), title: '=HYPERLINK("x")', owner: 'a, b' }] })
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
    expect(csv).toContain('"a, b"')
    const md = toMarkdown(SAMPLE, '2026-12-05')
    expect(md).toContain('## Risks')
    expect(md).toContain('| R02 |')
    expect(md).toContain('6 open')
  })
})
