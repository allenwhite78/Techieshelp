import { describe, expect, it } from 'vitest'
import { ELEMENT, inVersion, relAllowed } from '../../notation/archimate'
import { THEMES, frameSvg } from '../../walkthroughs/render'
import { finalFrame } from '../../walkthroughs/state'
import { getScene } from '../../walkthroughs/scenes'
import { ARTICLE_FIGURES, getFigure } from '.'

describe('article figures', () => {
  const figures = Object.values(ARTICLE_FIGURES)
  it('have fig- slugs that never clash with a walkthrough', () => {
    for (const f of figures) {
      expect(f.slug.startsWith('fig-'), f.slug).toBe(true)
      expect(getScene(f.slug), f.slug).toBeUndefined()
      expect(getFigure(f.slug)).toBe(f)
    }
  })
  it('only link nodes that exist and have unique ids', () => {
    for (const f of figures) {
      const ids = [...f.nodes.map((n) => n.id), ...(f.groups ?? []).map((g) => g.id)]
      expect(new Set(ids).size, f.slug).toBe(ids.length)
      for (const e of f.edges) expect(ids.includes(e.from) && ids.includes(e.to), `${f.slug} ${e.id}`).toBe(true)
    }
  })
  it('use ArchiMate 4 elements only', () => {
    for (const f of figures)
      for (const n of f.nodes) {
        if (!n.kind.startsWith('archimate:')) continue
        const def = ELEMENT[n.kind.slice(10)]
        expect(def, `${f.slug} ${n.kind}`).toBeTruthy()
        expect(inVersion(def!, '4'), `${f.slug} ${n.kind} isn't in ArchiMate 4`).toBe(true)
      }
  })
  it('use relationships ArchiMate 4 allows', () => {
    const bad: string[] = []
    for (const f of figures) {
      const kind = new Map(f.nodes.map((n) => [n.id, n.kind]))
      for (const e of f.edges) {
        const a = kind.get(e.from), b = kind.get(e.to)
        if (!e.kind.startsWith('archimate:') || !a?.startsWith('archimate:') || !b?.startsWith('archimate:')) continue
        if (!relAllowed('4', e.kind.slice(10), a.slice(10), b.slice(10))) bad.push(`${f.slug} ${e.id}: ${a} -${e.kind}-> ${b}`)
      }
    }
    expect(bad).toEqual([])
  })
  it('render in both themes with a text description', () => {
    for (const f of figures) {
      expect(f.summary.length, f.slug).toBeGreaterThan(80)
      const frame = finalFrame(f, f.steps.length - 1, true)
      for (const t of [THEMES.dark, THEMES.light]) expect(frameSvg(f, frame, t, 'x-')).toContain('<svg')
    }
  })
})
