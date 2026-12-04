import { describe, expect, it } from 'vitest'
import { rank, type Candidate, type Question } from './advisor'

const C: Candidate[] = [{ id: 'a', name: 'A', summary: '' }, { id: 'b', name: 'B', summary: '' }, { id: 'c', name: 'C', summary: '' }]
const Q: Question[] = [
  { id: 'q1', text: '', choices: [{ v: 'x', label: '', effects: [{ c: 'a', w: 2, why: 'a likes x' }, { c: 'b', w: 1 }] }, { v: 'y', label: '', effects: [{ c: 'b', w: 3 }] }] },
  { id: 'q2', text: '', multi: true, choices: [{ v: 'z', label: '', effects: [{ c: 'a', w: -Infinity, why: 'a cannot z' }] }, { v: 'w', label: '', effects: [{ c: 'c', w: 1, why: 'c fine' }, { c: 'b', w: -1, why: 'b meh' }] }] },
]

describe('advisor engine', () => {
  it('ranks by score with reasons', () => {
    const r = rank(C, Q, { q1: ['x'], q2: ['w'] })
    expect(r.map((x) => x.candidate.id)).toEqual(['a', 'c', 'b'])
    expect(r[0].reasons).toEqual(['a likes x'])
    expect(r[2].against).toEqual(['b meh'])
  })
  it('puts vetoed candidates last', () => {
    const r = rank(C, Q, { q1: ['x'], q2: ['z'] })
    expect(r[r.length - 1]).toMatchObject({ excluded: true, against: ['a cannot z'] })
  })
})
