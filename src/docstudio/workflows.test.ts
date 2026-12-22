import { describe, expect, it } from 'vitest'
import { BUILT_IN } from './policy'
import { MODULES } from './project'
import { BUILT_IN_WORKFLOWS, blockedStep, describeSteps, STEPS, toWorkflow } from './workflows'

describe('workflows', () => {
  it('ready-made workflows use real modules and real policies', () => {
    const modules = new Set(MODULES.map((m) => m.id))
    const policies = new Set(BUILT_IN.map((p) => p.name))
    for (const w of BUILT_IN_WORKFLOWS) for (const s of w.steps) {
      expect(modules.has(STEPS[s.step].module), `${w.id}: ${s.step}`).toBe(true)
      if (s.policy) expect(policies.has(s.policy), `${w.id}: ${s.policy}`).toBe(true)
    }
    expect(describeSteps(BUILT_IN_WORKFLOWS[0])).toBe('Redact → Clean before sharing → Bundle')
  })
  it('says which step can’t open a file type', () => {
    const [dsar, vendor, board] = BUILT_IN_WORKFLOWS
    expect(blockedStep(dsar, 'pdf')).toBeNull()
    expect(blockedStep(dsar, 'xlsx')).toEqual({ index: 2, name: 'Bundle' })
    expect(blockedStep(vendor, 'text')).toEqual({ index: 1, name: 'Clean before sharing' })
    expect(blockedStep(board, 'docx')).toEqual({ index: 0, name: 'Merge' })
    expect(blockedStep(board, 'png')).toBeNull()
  })
  it('has the contract review workflow, with Compare taking Word, PDF and text', () => {
    const contract = BUILT_IN_WORKFLOWS.find((w) => w.id === 'contract')!
    expect(describeSteps(contract)).toBe('Compare versions')
    for (const t of ['docx', 'pdf', 'text']) expect(blockedStep(contract, t)).toBeNull()
    expect(blockedStep(contract, 'xlsx')).toEqual({ index: 0, name: 'Compare versions' })
    expect(toWorkflow({ name: 'Review then bundle', steps: [{ step: 'compare' }, { step: 'bundle' }] })?.steps).toEqual([{ step: 'compare' }, { step: 'bundle' }])
  })
  it('has the form and how-to workflows, each for the files it can open', () => {
    const by = (id: string) => BUILT_IN_WORKFLOWS.find((w) => w.id === id)!
    expect(describeSteps(by('form'))).toBe('Fill, annotate and sign → Clean before sharing')
    expect(blockedStep(by('form'), 'pdf')).toBeNull()
    expect(blockedStep(by('form'), 'docx')).toEqual({ index: 0, name: 'Fill, annotate and sign' })
    for (const t of ['png', 'jpeg', 'webp']) expect(blockedStep(by('howto'), t)).toBeNull()
    expect(blockedStep(by('howto'), 'pdf')).toEqual({ index: 0, name: 'Images and screenshots' })
  })
  it('checks saved workflows', () => {
    expect(toWorkflow({ name: '  Monthly pack ', steps: [{ step: 'pdf:merge' }, { step: 'format-c' }, { step: 'pdf:numbers', policy: 7 }] })).toEqual({
      id: 'own-monthly-pack', name: 'Monthly pack', summary: 'Merge → Page numbers', steps: [{ step: 'pdf:merge' }, { step: 'pdf:numbers' }],
    })
    expect(toWorkflow({ name: 'Nothing', steps: [{ step: 'nope' }] })).toBeNull()
    expect(toWorkflow({ steps: [{ step: 'clean' }] })).toBeNull()
    expect(toWorkflow('x')).toBeNull()
  })
})
