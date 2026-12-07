import { describe, expect, it } from 'vitest'
import { rank } from './kit/advisor'
import * as cloud from './CloudSelector.data'
import * as db from './DbSelector.data'
import * as integ from './Integration.data'
import * as iot from './IotProtocol.data'
import * as aim from './AiModel.data'
import * as dpa from './DataPattern.data'

const top = (m: typeof cloud, a: Record<string, string[]>) => rank(m.CANDIDATES, m.QUESTIONS, a)[0].candidate.id

describe('advisor data', () => {
  it('every effect points at a real candidate', () => {
    for (const m of [cloud, db, integ, iot, aim, dpa] as (typeof cloud)[]) {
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
  it('IoT protocol selector gives sensible answers', () => {
    const t = (a: Record<string, string[]>) => top(iot as unknown as typeof cloud, a)
    expect(t({ range: ['site'], power: ['years'], data: ['tiny'], infra: ['own'], fees: ['no'] })).toBe('lorawan')
    expect(t({ range: ['room'], power: ['years'], infra: ['phone'], market: ['wearable'] })).toBe('ble')
    expect(t({ range: ['building'], power: ['years'], market: ['home'] })).toBe('thread')
    expect(t({ range: ['wide'], market: ['assets'], power: ['recharge'] })).toBe('ltem')
    expect(t({ range: ['building'], power: ['mains'], data: ['media'], infra: ['existing'] })).toBe('wifi')
    expect(t({ power: ['mains'], downlink: ['realtime'], market: ['building'] })).toBe('ethernet')
    expect(t({ range: ['wide'], power: ['years'], data: ['tiny'], market: ['outdoor'], infra: ['carrier'] })).toBe('nbiot')
    expect(new Set(iot.SPECS.map((x) => x.id))).toEqual(new Set(iot.CANDIDATES.map((c) => c.id)))
  })
  it('AI model selector gives sensible answers', () => {
    const t = (a: Record<string, string[]>) => top(aim as unknown as typeof cloud, a)
    expect(t({ task: ['staff'], team: ['none'] })).toBe('buy')
    expect(t({ task: ['docs'], data: ['regulated'], hosting: ['ourcloud'] })).toBe('rag')
    expect(t({ task: ['reason'], data: ['public'], volume: ['low'] })).toBe('frontier')
    expect(t({ task: ['product'], data: ['regulated'], hosting: ['ourcloud'] })).toBe('cloud')
    expect(t({ task: ['extract'], volume: ['high'], latency: ['instant'] })).toBe('small')
    expect(t({ task: ['product'], data: ['airgap'], hosting: ['onprem'], team: ['ml'] })).toBe('selfhost')
    expect(t({ task: ['product'], hosting: ['offline'] })).toBe('device')
    expect(t({ task: ['numbers'] })).toBe('classic')
  })
  it('data integration pattern advisor gives sensible answers', () => {
    const t = (a: Record<string, string[]>) => top(dpa as unknown as typeof cloud, a)
    expect(t({ direction: ['in'], source: ['db'], latency: ['minutes'], changes: ['all'], 'source-load': ['fragile'] })).toBe('cdc')
    expect(t({ direction: ['in'], source: ['saas'], latency: ['daily'], team: ['small'] })).toBe('batch')
    expect(t({ direction: ['in'], source: ['apps'], latency: ['seconds'], volume: ['large'], team: ['platform'] })).toBe('stream')
    expect(t({ direction: ['in'], source: ['files'], latency: ['daily'] })).toBe('files')
    expect(t({ direction: ['out'], latency: ['hourly'] })).toBe('reverse')
    expect(t({ direction: ['partner'], source: ['platform'], latency: ['live'] })).toBe('share')
    expect(t({ direction: ['app'], source: ['saas'], volume: ['small'], latency: ['seconds'] })).toBe('api')
    expect(t({ direction: ['in'], source: ['db'], latency: ['hourly'], changes: ['new'] })).toBe('incremental')
  })
})
