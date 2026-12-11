import { describe, expect, it } from 'vitest'
import { ARCHI_ELEMENTS } from '../../reference/archimate'
import { icon } from '../../apps/Archi.svg'
import { ELEMENT, ELEMENTS, RELATIONS, VALIDITY_SOURCE, allowedRelations, elementsFor, inVersion, relAllowed } from './index'

describe('ArchiMate catalogue', () => {
  it('has 60 elements in 3.2 and 42 in 4', () => {
    expect(elementsFor('3.2')).toHaveLength(60)
    expect(elementsFor('4')).toHaveLength(42)
  })
  it('matches the 3.2 reference page element for element (junction is a connector, not an element)', () => {
    const ref = ARCHI_ELEMENTS.filter((e) => e.id !== 'junction')
    expect(elementsFor('3.2').map((e) => e.key).sort()).toEqual(ref.map((e) => e.id).sort())
    for (const r of ref) {
      const e = ELEMENT[r.id]!
      expect(e.label, r.id).toBe(r.name)
      expect(e.aspect, r.id).toBe(r.aspect)
      expect(e.domain['3.2'], r.id).toBe(r.layer)
    }
  })
  it('removes and merges exactly the elements the public ArchiMate 4 summary lists', () => {
    const gone = elementsFor('3.2').filter((e) => !inVersion(e, '4')).map((e) => e.key).sort()
    expect(gone).toEqual([
      'application-collaboration', 'application-event', 'application-function', 'application-interaction', 'application-process', 'application-service',
      'business-collaboration', 'business-contract', 'business-event', 'business-function', 'business-interaction', 'business-process', 'business-role', 'business-service',
      'constraint', 'gap', 'implementation-event', 'representation',
      'technology-collaboration', 'technology-event', 'technology-function', 'technology-interaction', 'technology-process', 'technology-service',
    ])
    expect(elementsFor('4').filter((e) => e.domain['4'] === 'common').map((e) => e.key).sort()).toEqual(['collaboration', 'event', 'function', 'grouping', 'location', 'path', 'process', 'role', 'service'])
  })
  it('gives every removed element a replacement rule, pointing only at version 4 elements', () => {
    for (const e of ELEMENTS.filter((x) => inVersion(x, '3.2') && !inVersion(x, '4'))) {
      expect(e.replacedBy, e.key).toBeTruthy()
      expect(e.replacedBy!.rule.length, e.key).toBeGreaterThan(10)
      for (const t of e.replacedBy!.to) expect(inVersion(ELEMENT[t], '4'), `${e.key} → ${t}`).toBe(true)
    }
  })
  it('has a drawn glyph for every element except Grouping', () => {
    for (const e of ELEMENTS.filter((x) => x.key !== 'grouping')) expect(icon(e.glyph, 0, 0, '#fff'), e.key).not.toBe('')
  })
  it('keeps the eleven relationships in both versions', () => {
    expect(RELATIONS).toHaveLength(11)
    for (const r of RELATIONS) expect(r.in).toEqual(['3.2', '4'])
  })
  it('labels version 4 checks as guidance', () => {
    expect(VALIDITY_SOURCE['4'].label).toMatch(/guidance/i)
    expect(VALIDITY_SOURCE['4'].note).toMatch(/not the official relationship table/)
  })
})

describe('relAllowed', () => {
  it('3.2: the usual rules', () => {
    expect(relAllowed('3.2', 'serving', 'application-service', 'business-process')).toBe(true)
    expect(relAllowed('3.2', 'assignment', 'business-actor', 'business-role')).toBe(true)
    expect(relAllowed('3.2', 'access', 'application-function', 'data-object')).toBe(true)
    expect(relAllowed('3.2', 'flow', 'application-component', 'data-object')).toBe(false)
    expect(relAllowed('3.2', 'influence', 'driver', 'goal')).toBe(true)
    expect(relAllowed('3.2', 'specialization', 'node', 'device')).toBe(false)
    expect(relAllowed('3.2', 'triggering', 'plateau', 'plateau')).toBe(true)
    expect(relAllowed('4', 'triggering', 'plateau', 'plateau')).toBe(true)
  })
  it('never allows an element outside its version', () => {
    expect(relAllowed('4', 'serving', 'business-service', 'business-actor')).toBe(false)
    expect(relAllowed('3.2', 'serving', 'service', 'business-actor')).toBe(false)
    expect(relAllowed('4', 'nonsense', 'service', 'business-actor')).toBe(false)
  })
  it('4: generic behaviour works across domains', () => {
    expect(relAllowed('4', 'assignment', 'application-component', 'process')).toBe(true)
    expect(relAllowed('4', 'serving', 'service', 'business-actor')).toBe(true)
    expect(relAllowed('4', 'access', 'process', 'data-object')).toBe(true)
    expect(relAllowed('4', 'composition', 'process', 'process')).toBe(true)
    expect(relAllowed('4', 'aggregation', 'function', 'application-component')).toBe(true)
  })
  it('4: any internal active structure can be assigned to a Role, but not an interface', () => {
    expect(relAllowed('4', 'assignment', 'business-actor', 'role')).toBe(true)
    expect(relAllowed('4', 'assignment', 'application-component', 'role')).toBe(true)
    expect(relAllowed('4', 'assignment', 'node', 'role')).toBe(true)
    expect(relAllowed('4', 'assignment', 'application-interface', 'role')).toBe(false)
  })
  it('4: a Collaboration can aggregate active structure from any domain', () => {
    expect(relAllowed('4', 'aggregation', 'collaboration', 'business-actor')).toBe(true)
    expect(relAllowed('4', 'aggregation', 'collaboration', 'application-component')).toBe(true)
    expect(relAllowed('4', 'aggregation', 'collaboration', 'node')).toBe(true)
  })
  it('lists the allowed relationships, most specific first', () => {
    const r = allowedRelations('4', 'application-component', 'process')
    expect(r[0]).toBe('serving')
    expect(r).toContain('assignment')
    expect(r.at(-1)).toBe('association')
  })
})
