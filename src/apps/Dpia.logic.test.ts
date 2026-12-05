import { describe, expect, it } from 'vitest'
import { CRITERIA, assess, record } from './Dpia.logic'

describe('DPIA screening', () => {
  it('Article 35(3) and ICO list are mandatory', () => {
    expect(assess(['a2']).verdict).toBe('required')
    expect(assess(['i4']).verdict).toBe('required')
  })
  it('innovative technology needs another criterion', () => {
    expect(assess(['i1']).verdict).toBe('not-required')
    expect(assess(['i1', 'e3']).verdict).toBe('required')
  })
  it('two EDPB criteria → likely, one → not required', () => {
    expect(assess(['e3', 'e7']).verdict).toBe('likely')
    expect(assess(['e7']).verdict).toBe('not-required')
    expect(assess([]).verdict).toBe('not-required')
  })
  it('record lists every criterion with ticks', () => {
    const r = record('Staff monitoring', 'DPO', ['e3', 'e7'])
    expect(r).toContain('**A DPIA is likely to be required**')
    expect(r.match(/^- \[[ x]\]/gm)!.length).toBe(CRITERIA.length)
    expect(r.match(/^- \[x\]/gm)!.length).toBe(2)
  })
})
