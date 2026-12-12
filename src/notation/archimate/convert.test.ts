import { describe, expect, it } from 'vitest'
import { ORIGINAL_TYPE, convert32to4, convert4to32, type ArchiModel } from './convert'
import { ELEMENT, elementsFor, inVersion } from './catalogue'

// A small fictional Contoso model in 3.2.
const sample = (): ArchiModel => ({
  version: '3.2',
  elements: [
    { id: 'clerk', type: 'business-actor', name: 'Contoso clerk' },
    { id: 'role', type: 'business-role', name: 'Order handler' },
    { id: 'proc', type: 'business-process', name: 'Handle order' },
    { id: 'app', type: 'application-component', name: 'Order system' },
    { id: 'svc', type: 'application-service', name: 'Order service', props: { owner: 'Fabrikam' } },
    { id: 'int', type: 'business-interaction', name: 'Agree terms' },
    { id: 'rep', type: 'representation', name: 'Printed invoice' },
    { id: 'con', type: 'business-contract', name: 'Supply contract' },
    { id: 'gap', type: 'gap', name: 'Order tracking gap' },
    { id: 'p1', type: 'plateau', name: 'Baseline' },
    { id: 'p2', type: 'plateau', name: 'Target' },
  ],
  relationships: [
    { id: 'r1', type: 'assignment', source: 'clerk', target: 'role' },
    { id: 'r2', type: 'assignment', source: 'role', target: 'proc' },
    { id: 'r3', type: 'serving', source: 'svc', target: 'proc' },
    { id: 'r4', type: 'realization', source: 'app', target: 'svc' },
    { id: 'r5', type: 'association', source: 'gap', target: 'p1' },
    { id: 'r6', type: 'triggering', source: 'p1', target: 'p2' },
  ],
})

describe('convert32to4', () => {
  it('never changes the input', () => {
    const m = sample()
    const before = JSON.stringify(m)
    convert32to4(m)
    expect(JSON.stringify(m)).toBe(before)
  })
  it('maps every element to version 4, keeping the old type, and reports each change', () => {
    const { model, report } = convert32to4(sample())
    expect(model.version).toBe('4')
    for (const e of model.elements) expect(inVersion(ELEMENT[e.type], '4'), e.type).toBe(true)
    const t = Object.fromEntries(model.elements.map((e) => [e.id, e.type]))
    expect(t).toMatchObject({ clerk: 'business-actor', role: 'role', proc: 'process', app: 'application-component', svc: 'service', int: 'process', rep: 'material', con: 'business-object', gap: 'assessment' })
    expect(model.elements.find((e) => e.id === 'svc')!.props).toEqual({ owner: 'Fabrikam', [ORIGINAL_TYPE]: 'application-service' })
    expect(report.changed.map((l) => l.id).sort()).toEqual(['con', 'gap', 'proc', 'role', 'svc'])
    expect(report.choices.map((l) => l.id).sort()).toEqual(['int', 'rep'])
    expect(report.choices[0]!.note).toMatch(/We chose/)
  })
  it('turns a Gap into an Assessment and keeps its relationships to the Plateaus (ArchiMate 4 guidance)', () => {
    const { model, report } = convert32to4(sample())
    expect(model.elements.find((e) => e.id === 'gap')).toMatchObject({ type: 'assessment', name: 'Order tracking gap' })
    expect(model.relationships.find((r) => r.id === 'r5')).toBeTruthy()
    expect(report.dropped).toEqual([])
    expect(model.relationships).toHaveLength(6)
  })
  it('offers Material, Data Object or Artifact for a Representation, choosing Material (paper forms)', () => {
    const { report } = convert32to4(sample())
    const rep = report.choices.find((l) => l.id === 'rep')!
    expect(rep.to).toBe('Material')
    expect(rep.note).toMatch(/Data Object/)
    expect(rep.note).toMatch(/Artifact/)
  })
  it('flags relationships the version 4 rules don’t accept, without removing them', () => {
    const m = sample()
    m.relationships.push({ id: 'bad', type: 'flow', source: 'app', target: 'rep' })
    const { model, report } = convert32to4(m)
    expect(model.relationships.find((r) => r.id === 'bad')).toBeTruthy()
    expect(report.check.map((l) => l.id)).toEqual(['bad'])
  })
  it('handles every 3.2 element type', () => {
    const m: ArchiModel = { version: '3.2', elements: elementsFor('3.2').map((e) => ({ id: e.key, type: e.key, name: e.label })), relationships: [] }
    const { model, report } = convert32to4(m)
    expect(model.elements.length).toBe(60)
    expect(report.dropped).toEqual([])
  })
  it('refuses a model in the wrong version', () => {
    expect(() => convert32to4({ version: '4', elements: [], relationships: [] })).toThrow()
  })
})

describe('convert4to32', () => {
  it('round-trips a converted model exactly', () => {
    const original = sample()
    const back = convert4to32(convert32to4(original).model).model
    expect(back.elements).toEqual(original.elements.map((e) => ({ ...e, props: e.props })))
    expect(back.relationships.map((r) => r.id)).toEqual(['r1', 'r2', 'r3', 'r4', 'r5', 'r6'])
  })
  it('places new generic elements in the layer of what’s assigned to them, or business by default', () => {
    const m: ArchiModel = {
      version: '4',
      elements: [
        { id: 'app', type: 'application-component', name: 'Billing' },
        { id: 'p', type: 'process', name: 'Run billing' },
        { id: 'e', type: 'event', name: 'Month end' },
        { id: 'r', type: 'role', name: 'Approver' },
      ],
      relationships: [{ id: 'a', type: 'assignment', source: 'app', target: 'p' }],
    }
    const { model, report } = convert4to32(m)
    const t = Object.fromEntries(model.elements.map((e) => [e.id, e.type]))
    expect(t).toEqual({ app: 'application-component', p: 'application-process', e: 'business-event', r: 'business-role' })
    expect(report.choices.map((l) => l.id)).toEqual(['e'])
  })
})
