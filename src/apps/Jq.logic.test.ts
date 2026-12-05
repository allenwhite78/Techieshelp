import { describe, expect, it } from 'vitest'
import { EXAMPLES, SAMPLE_JSON, jq, jsonpath } from './Jq.logic'

const data = JSON.parse(SAMPLE_JSON)
const run = (q: string, v: unknown = data) => { const r = jq(q, v); if (!r.ok) throw new Error(r.error); return r.outputs }

describe('jq subset', () => {
  it('paths, iteration and pipes', () => {
    expect(run('.value[0].name')).toEqual(['vm-web-01'])
    expect(run('.value[].name')).toHaveLength(4)
    expect(run('.value[-1].vmSize')).toEqual(['Standard_E4s_v5'])
    expect(run('.value[1:3] | length')).toEqual([2])
    expect(run('.value | length')).toEqual([4])
    expect(run('.missing')).toEqual([null])
  })
  it('select, objects, arrays and arithmetic', () => {
    expect(run('.value[] | select(.powerState == "running" and .location == "uksouth") | .name')).toEqual(['vm-web-01', 'vm-web-02', 'vm-sql-01'])
    expect(run('.value[0] | {name, env: .tags.env}')).toEqual([{ name: 'vm-web-01', env: 'prod' }])
    expect(run('[.value[].disks[]] | add')).toEqual([1440])
    expect(run('.value | map(.disks | length) | max')).toEqual([3])
    expect(run('1 + 2 * 3')).toEqual([7])
    expect(run('.value[0].tags.owner // "none", .value[2].tags.owner // "none"')).toEqual(['web', 'none'])
  })
  it('builtins', () => {
    expect(run('.value | group_by(.location) | map({location: .[0].location, count: length})')).toEqual([[{ location: 'uksouth', count: 3 }, { location: 'ukwest', count: 1 }]])
    expect(run('.value | map(.location) | unique')).toEqual([['uksouth', 'ukwest']])
    expect(run('.value[0].tags | keys')).toEqual([['env', 'owner']])
    expect(run('.value[0].tags | to_entries | map(.key)')).toEqual([['env', 'owner']])
    expect(run('.value[] | select(.name | test("^vm-web")) | .name')).toEqual(['vm-web-01', 'vm-web-02'])
    expect(run('"a,b,c" | split(",") | join("-")')).toEqual(['a-b-c'])
    expect(run('if .value | length > 3 then "many" elif .value | length > 1 then "some" else "few" end')).toEqual(['many'])
    expect(run('[limit(2; .value[].name)]')).toEqual([['vm-web-01', 'vm-web-02']])
    expect(run('[.. | numbers] | add', { a: 1, b: { c: 2 } })).toEqual([3])
  })
  it('every example runs', () => {
    for (const e of EXAMPLES) {
      const r = e.mode === 'jq' ? jq(e.q, data) : jsonpath(e.q, data)
      expect(r.ok, e.q).toBe(true)
    }
  })
  it('reports errors instead of throwing', () => {
    expect(jq('.value[', data)).toMatchObject({ ok: false })
    expect(jq('.value | foo', data)).toMatchObject({ ok: false, error: 'Unknown function foo/0' })
    expect(jq('.value[0].name[0]', data)).toMatchObject({ ok: false })
    expect(jq('range(1000000)', data)).toMatchObject({ ok: false })
  })
})

describe('JSONPath', () => {
  it('wildcards, filters, slices and deep scan', () => {
    const p = (q: string) => { const r = jsonpath(q, data); if (!r.ok) throw new Error(r.error); return r.outputs }
    expect(p('$.value[*].name')).toHaveLength(4)
    expect(p("$.value[?(@.location == 'ukwest')].name")).toEqual(['vm-test-01'])
    expect(p('$.value[?(@.tags.owner)].name')).toEqual(['vm-web-01', 'vm-web-02', 'vm-sql-01'])
    expect(p('$..owner')).toEqual(['web', 'web', 'data'])
    expect(p('$.value[0:2].name')).toEqual(['vm-web-01', 'vm-web-02'])
    expect(p("$.value[0]['name','vmSize']")).toEqual(['vm-web-01', 'Standard_D2s_v5'])
    expect(jsonpath('value', data)).toMatchObject({ ok: false })
  })
})
