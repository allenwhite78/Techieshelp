import { describe, expect, it } from 'vitest'
import { layout } from './Archi.layout'
import { parseText } from './Archi.model'
import { SAMPLE_TEXT } from './Archi.sample'
import { plan, renderSvg } from './Archi.svg'
import { toArchiModel, viewIn4 } from './Archi.v4'

const m = parseText(SAMPLE_TEXT).model

describe('View in ArchiMate 4', () => {
  it('turns the landscape into a 3.2 model with every element and relationship', () => {
    const am = toArchiModel(m)
    expect(am.version).toBe('3.2')
    expect(am.elements.length).toBeGreaterThan(10)
    for (const r of am.relationships) {
      expect(am.elements.some((e) => e.id === r.source)).toBe(true)
      expect(am.elements.some((e) => e.id === r.target)).toBe(true)
    }
  })
  it('keeps every position and changes only element types', () => {
    const L = layout(m)
    const { layout: L4, summary } = viewIn4(m, L)
    expect(L4.boxes.map((b) => [b.id, b.x, b.y, b.w, b.h])).toEqual(L.boxes.map((b) => [b.id, b.x, b.y, b.w, b.h]))
    const fns = L4.boxes.filter((b) => b.kind === 'function')
    expect(fns.length).toBeGreaterThan(0)
    for (const b of fns) expect(['function', 'process', 'service', 'event', 'application-interface', 'data-object']).toContain(b.el)
    expect(summary.find((l) => l.from === 'Application Function')?.to).toBe('Function')
    expect(L4.legend.elements).not.toContain('application-function')
  })
  it('renders with the ArchiMate 4 note and leaves the 3.2 render unchanged', () => {
    const L = layout(m)
    const P = plan(m, L)
    const base = renderSvg(m, L, null, P, { style: 'archimate', palette: 'standard', showLabels: true })
    expect(base).not.toContain('ArchiMate 4 view')
    const v4 = renderSvg(m, viewIn4(m, L).layout, null, P, { style: 'archimate', palette: 'standard', showLabels: true, archimate4: true })
    expect(v4).toContain('ArchiMate 4 view (guidance)')
    expect(v4).toContain('>Function<')
  })
  it('never changes the landscape', () => {
    const before = JSON.stringify(m)
    viewIn4(m, layout(m))
    expect(JSON.stringify(m)).toBe(before)
  })
})
