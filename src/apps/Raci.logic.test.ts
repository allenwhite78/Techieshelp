import { describe, expect, it } from 'vitest'
import { TEMPLATES, addRole, addTask, check, nextCode, removeRole, toCsv, toMarkdown, type Matrix } from './Raci.logic'

describe('RACI matrix builder', () => {
  it('every template is valid', () => {
    for (const [k, t] of Object.entries(TEMPLATES)) expect(check(t.matrix).filter((i) => i.level === 'error'), k).toEqual([])
  })
  it('catches missing or multiple Accountables and missing Responsibles', () => {
    const m: Matrix = { title: '', roles: ['A', 'B', 'C'], tasks: [{ name: 'One', cells: ['A', 'A', 'I'] }, { name: 'Two', cells: ['C', 'I', 'I'] }] }
    const msgs = check(m).map((i) => i.msg).join('\n')
    expect(msgs).toMatch(/“One” has 2 Accountable/)
    expect(msgs).toMatch(/“One” has nobody Responsible/)
    expect(msgs).toMatch(/“Two” has nobody Accountable/)
  })
  it('flags bottlenecks and idle roles', () => {
    const m: Matrix = { title: '', roles: ['Boss', 'Dev', 'Idle'], tasks: [0, 1, 2, 3].map((i) => ({ name: `T${i}`, cells: ['A', 'R', ''] })) as Matrix['tasks'] }
    const msgs = check(m).map((i) => i.msg).join('\n')
    expect(msgs).toMatch(/“Boss” is Accountable for 4 of 4/)
    expect(msgs).toMatch(/“Idle” isn’t involved/)
  })
  it('keeps cells aligned when editing', () => {
    let m: Matrix = { title: '', roles: ['A'], tasks: [{ name: 'T', cells: ['A/R'] }] }
    m = addRole(m, 'B')
    expect(m.tasks[0].cells).toEqual(['A/R', ''])
    m = addTask(m, 'U')
    expect(m.tasks[1].cells).toEqual(['', ''])
    m = removeRole(m, 0)
    expect(m.roles).toEqual(['B'])
    expect(m.tasks[0].cells).toEqual([''])
    expect(nextCode('I')).toBe('')
  })
  it('exports CSV and Markdown', () => {
    const m = TEMPLATES.change.matrix
    expect(toCsv(m).split('\n')[0]).toBe('Task,Change Manager,Service Owner,Engineer,Security,Service Desk,Business Owner')
    expect(toMarkdown(m)).toContain('| Approve change (CAB) | A/R | C | I | C | I | C |')
  })
})
