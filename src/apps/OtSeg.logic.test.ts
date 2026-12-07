import { describe, expect, it } from 'vitest'
import { SAMPLE, analyse, document, firewall, flowStatus, matrix, type Plan } from './OtSeg.logic'

describe('OT segmentation', () => {
  it('flags the IT-to-PLC Modbus flow as not allowed', () => {
    const i = SAMPLE.flows.findIndex((f) => f.from === 'corp' && f.to === 'control')
    expect(flowStatus(SAMPLE, i)).toBe('bad')
    const t = analyse(SAMPLE).filter((f) => f.flow === i).map((f) => f.text).join(' ')
    expect(t).toMatch(/crosses between IT and OT/)
    expect(t).toMatch(/no authentication or encryption/)
  })
  it('accepts adjacent, secure flows', () => {
    expect(flowStatus(SAMPLE, SAMPLE.flows.findIndex((f) => f.from === 'scada' && f.to === 'ops'))).toBe('ok')
    expect(flowStatus(SAMPLE, SAMPLE.flows.findIndex((f) => f.from === 'ops' && f.to === 'dmz'))).toBe('ok')
  })
  it('notes safety system conduits', () => {
    const i = SAMPLE.flows.findIndex((f) => f.from === 'sis')
    expect(analyse(SAMPLE).some((f) => f.flow === i && /read-only from the safety system/.test(f.text))).toBe(true)
    const p: Plan = { ...SAMPLE, flows: [{ from: 'sis', to: 'ops', proto: 'opcua', purpose: 'x' }] }
    expect(analyse(p).some((f) => /never directly to level 3/.test(f.text))).toBe(true)
  })
  it('requires a DMZ between IT and OT', () => {
    const p: Plan = { ...SAMPLE, zones: SAMPLE.zones.filter((z) => z.id !== 'dmz'), flows: [] }
    expect(analyse(p).some((f) => /no industrial DMZ/.test(f.text))).toBe(true)
  })
  it('flags internet straight into OT', () => {
    const p: Plan = { ...SAMPLE, flows: [{ from: 'cloud', to: 'scada', proto: 'https', purpose: 'vendor' }] }
    expect(analyse(p).some((f) => /internet straight into OT/.test(f.text))).toBe(true)
  })
  it('builds a matrix, firewall outline and document', () => {
    const m = matrix(SAMPLE)
    expect(m.zones[0].level).toBe(5)
    expect(m.cell('scada', 'control')).toHaveLength(1)
    const fw = firewall(SAMPLE)
    expect(fw).toMatch(/# REVIEW: rule 07  allow  from Corporate IT/)
    expect(fw).toMatch(/rule 99  deny   from any  to any/)
    expect(document(SAMPLE)).toMatch(/\| SCADA and HMI \| 2 \| SL 3 \|/)
  })
})
