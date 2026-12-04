import { describe, expect, it } from 'vitest'
import { rank } from './kit/advisor'
import * as cloud from './CloudSelector.data'
import * as db from './DbSelector.data'
import * as integ from './Integration.data'

const top = (m: typeof cloud, a: Record<string, string[]>) => rank(m.CANDIDATES, m.QUESTIONS, a)[0].candidate.id

describe('advisor data', () => {
  it('every effect points at a real candidate', () => {
    for (const m of [cloud, db, integ]) {
      const ids = new Set(m.CANDIDATES.map((c) => c.id))
      for (const q of m.QUESTIONS) for (const c of q.choices) for (const e of c.effects) expect(ids.has(e.c), `${q.id}/${c.v} → ${e.c}`).toBe(true)
    }
  })
  it('cloud selector gives sensible answers', () => {
    expect(top(cloud, { kind: ['site'] })).toBe('static')
    expect(top(cloud, { kind: ['events'], traffic: ['idle'], ops: ['none'] })).toBe('functions')
    expect(top(cloud, { kind: ['legacy'], state: ['stateful'] })).toBe('vms')
    expect(top(cloud, { kind: ['micro'], ops: ['full'], needs: ['portable'] })).toBe('k8s')
    expect(top(cloud, { kind: ['web'], traffic: ['spiky'], ops: ['none'], needs: ['long'] })).toBe('containers')
  })
  it('database selector gives sensible answers', () => {
    expect(top(db, { data: ['business'], consistency: ['strict'], scale: ['small'], access: ['adhoc'] })).toBe('rdbms')
    expect(top(db, { data: ['metrics'] })).toBe('timeseries')
    expect(top(db, { data: ['business'], consistency: ['strict'], scale: ['global'] })).toBe('distsql')
    expect(top(db, { data: ['files'] })).toBe('object')
  })
  it('integration advisor gives sensible answers', () => {
    expect(top(integ, { who: ['public'], timing: ['sync'] })).toBe('rest')
    expect(top(integ, { who: ['internal'], timing: ['sync'], volume: ['high'] })).toBe('grpc')
    expect(top(integ, { timing: ['async'], fanout: ['replay'] })).toBe('stream')
    expect(top(integ, { who: ['frontend'], timing: ['push'] })).toBe('realtime')
    expect(top(integ, { who: ['systems'], volume: ['bulk'], timing: ['async'] })).toBe('batch')
  })
})
