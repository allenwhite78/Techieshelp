import { describe, expect, it } from 'vitest'
import { WALKTHROUGHS } from './catalogue'
import { cameraBox, pointAt, route } from './geometry'
import { baseTree, frameOps, frameSvg, legend, THEMES, toSvg } from './render'
import { SCENES } from './scenes'
import { kerberosAuthentication as K } from './scenes/kerberos-authentication'
import { applyStep, finalFrame, frameAt, initial, stateAfter, stepDuration, timeline } from './state'
import type { Scene } from './types'
import { validateScene } from './validate'

const tiny: Scene = {
  slug: 'tiny', title: 'Tiny', summary: 's', category: 'networking', notation: 'network', canvas: { w: 600, h: 300 },
  nodes: [
    { id: 'a', kind: 'net:client', label: 'A', x: 20, y: 100 },
    { id: 'b', kind: 'net:server', label: 'B', x: 400, y: 100 },
    { id: 'c', kind: 'net:dns', label: 'C', x: 220, y: 10, hidden: true },
  ],
  edges: [{ id: 'ab', from: 'a', to: 'b', kind: 'net:flow', hidden: true }],
  steps: [
    { id: 's1', title: 'One', caption: 'Draw the link.', actions: [{ do: 'draw', edge: 'ab' }] },
    { id: 's2', title: 'Two', caption: 'Show C and label.', actions: [{ do: 'show', target: 'c' }, { do: 'label', edge: 'ab', text: 'hello' }, { do: 'badge', target: 'b', text: 'Up', sticky: true }] },
    { id: 's3', title: 'Three', caption: 'Move and send.', actions: [{ do: 'move', target: 'c', to: { x: 240 } }, { do: 'packet', edge: 'ab', label: 'SYN', reverse: true }, { do: 'hide', target: 'ab', at: 2000 }, { do: 'camera', focus: ['b'] }] },
  ],
  related: {},
}

describe('scene validator', () => {
  it('passes every built scene with no errors', () => {
    for (const s of Object.values(SCENES)) expect(validateScene(s).filter((i) => i.level === 'error')).toEqual([])
    expect(validateScene(tiny).filter((i) => i.level === 'error')).toEqual([])
  })

  it('catches broken references, unknown kinds, duplicates and long captions', () => {
    const bad: Scene = {
      ...tiny,
      nodes: [...tiny.nodes, { id: 'a', kind: 'archimate:not-a-thing' as never, label: 'x', x: 0, y: 0 }],
      edges: [{ id: 'ab', from: 'a', to: 'zzz', kind: 'archimate:flowish' as never }],
      steps: [{ id: 's1', title: 'T', caption: 'x'.repeat(300), actions: [{ do: 'packet', edge: 'nope' }, { do: 'badge', target: 'ab', text: 'hi' }] }],
    }
    const msgs = validateScene(bad).map((i) => i.msg).join(' | ')
    expect(msgs).toContain('duplicate id "a"')
    expect(msgs).toContain('unknown kind "archimate:not-a-thing"')
    expect(msgs).toContain('"zzz" is not a node')
    expect(msgs).toContain('unknown kind "archimate:flowish"')
    expect(msgs).toContain('caption is 300 characters')
    expect(msgs).toContain('packet: "nope" doesn\'t exist')
    expect(msgs).toContain('is a edge, expected node or group')
  })

  it('lists every walkthrough in the catalogue once, with the built ones registered', () => {
    expect(WALKTHROUGHS).toHaveLength(200)
    expect(new Set(WALKTHROUGHS.map((w) => w.slug)).size).toBe(200)
    for (const w of WALKTHROUGHS.filter((x) => x.status !== 'planned')) {
      expect(SCENES[w.slug], w.slug).toBeDefined()
      expect(w.intro, w.slug).toBeTruthy()
      expect(w.notation, `${w.slug} notation`).toBe(SCENES[w.slug].notation)
    }
  })
})

describe('step state', () => {
  it('is the same at step n whatever order you jump in', () => {
    const direct = stateAfter(tiny, 2)
    let s = initial(tiny)
    tiny.steps.forEach((st, i) => { s = applyStep(tiny, s, st, i) })
    expect(s).toEqual(direct)
    // Jumping around and coming back gives the same answer.
    for (const n of [2, 0, 1, 2, 0, 2]) expect(stateAfter(tiny, n)).toEqual(stateAfter(tiny, n))
    expect(JSON.stringify(stateAfter(K, 6))).toBe(JSON.stringify(stateAfter(K, 6)))
  })

  it('tracks shows, draws, labels, sticky badges, moves and the camera', () => {
    const s0 = stateAfter(tiny, -1)
    expect(s0.visible.c).toBe(false)
    expect(s0.drawn.ab).toBe(false)
    expect(stateAfter(tiny, 0).drawn.ab).toBe(true)
    const s1 = stateAfter(tiny, 1)
    expect(s1.visible.c).toBe(true)
    expect(s1.labels.ab.text).toBe('hello')
    expect(s1.sticky.b.text).toBe('Up')
    const s2 = stateAfter(tiny, 2)
    expect(s2.over.c).toEqual({ x: 240 })
    expect(s2.drawn.ab).toBe(false)
    expect(s2.camera).toEqual({ focus: ['b'], zoom: 1 })
  })

  it('builds frames: packets travel, reduced motion parks them halfway, the step finishes cleanly', () => {
    const start = frameAt(tiny, 2, 0)
    const mid = frameAt(tiny, 2, 600)
    const end = finalFrame(tiny, 2, false)
    expect(start.packets[0].f).toBe(1) // reversed: starts at the far end
    expect(mid.packets[0].f).toBeLessThan(1)
    expect(end.packets[0].f).toBe(0)
    expect(finalFrame(tiny, 2, true).packets[0].f).toBe(0.5)
    expect(end.opacity.ab).toBe(0) // hidden at 2s
    expect(end.over.c.x).toBe(240)
    expect(mid.over.c.x).toBeGreaterThan(220)
    expect(end.view.w).toBeLessThan(tiny.canvas.w)
    // Sticky badge from step 2 is still there in step 3; the label too.
    expect(end.badges.map((b) => b.text)).toEqual(['Up'])
    expect(end.labels.map((l) => l.text)).toEqual(['hello'])
  })

  it('dims everything except the kept items, their containers and edges between them', () => {
    const f = finalFrame(K, 8)
    expect(f.opacity.as).toBeLessThan(0.5)
    expect(f.opacity.share).toBe(1)
    expect(f.opacity.fs).toBe(1)
    expect(f.opacity['ap-req']).toBe(1)
  })

  it('times steps from animation plus reading time', () => {
    const { starts, total } = timeline(K)
    expect(starts).toHaveLength(K.steps.length)
    expect(total).toBe(K.steps.reduce((a, s) => a + stepDuration(s), 0))
    for (const s of K.steps) expect(stepDuration(s)).toBeGreaterThan(5000)
  })
})

describe('geometry and drawing', () => {
  it('shows a morphed label from the step it changes in', () => {
    const s = SCENES['resilience-patterns']!
    const svg0 = toSvg(baseTree(s, THEMES.light, 'm-'))
    expect(svg0).toContain('Circuit breaker: open')
    const at = (n: number) => frameOps(s, finalFrame(s, n, false), THEMES.light, 'm-')
    const open = s.steps.findIndex((st) => st.id === 'open')
    const variants = ['Circuit breaker: closed', 'Circuit breaker: open', 'Circuit breaker: half-open']
    const shown = (n: number) => variants.filter((_, i) => at(n)[`m-n-cb-v${i}`]?.opacity === '1')
    expect(shown(open)).toEqual(['Circuit breaker: open'])
    expect(shown(open + 1)).toEqual(['Circuit breaker: closed'])
  })

  it('shows a morphed sublabel too', () => {
    const s = SCENES['quantisation-webgpu']!
    expect(toSvg(baseTree(s, THEMES.light, 'm-'))).toContain('7 billion × ½ byte ≈ 3.5 GB')
    const at = (n: number) => frameOps(s, finalFrame(s, n, false), THEMES.light, 'm-')
    const q4 = s.steps.findIndex((st) => st.id === 'q4')
    const on = (n: number) => [0, 1, 2, 3, 4].filter((i) => at(n)[`m-n-model-v${i}`]?.opacity === '1')
    expect(on(0)).toEqual([0])
    expect(on(q4)).toEqual([3])
  })

  it('routes orthogonally and finds points along a route', () => {
    const pts = route({ id: 'e', from: 'a', to: 'b', kind: 'net:link' }, { x: 0, y: 0, w: 100, h: 50 }, { x: 300, y: 200, w: 100, h: 50 })
    expect(pts[0]).toEqual([100, 25])
    expect(pts[pts.length - 1]).toEqual([300, 225])
    expect(pts.every((p, i) => !i || p[0] === pts[i - 1][0] || p[1] === pts[i - 1][1])).toBe(true)
    expect(pointAt([[0, 0], [10, 0], [10, 10]], 0.75).p).toEqual([10, 5])
    expect(cameraBox(tiny, 'all')).toEqual({ x: 0, y: 0, w: 600, h: 300 })
  })

  it('draws every element with a unique id, and frames only touch ids that exist', () => {
    for (const th of [THEMES.light, THEMES.dark]) {
      const svg = toSvg(baseTree(K, th))
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
      expect(new Set(ids).size).toBe(ids.length)
      const ops = frameOps(K, finalFrame(K, 9, false), th)
      for (const id of Object.keys(ops)) expect(ids, id).toContain(id)
      expect(svg).toContain('Kerberos realm')
      expect(frameSvg(K, finalFrame(K, 3), th)).toContain('TGT')
    }
  })

  it('builds a legend from the notation used', () => {
    const labels = legend(K).map((l) => l.label)
    expect(labels).toEqual(expect.arrayContaining(['Business Actor', 'Device', 'Node', 'System Software', 'Technology Service', 'Grouping', 'Flow', 'Association']))
  })
})

describe('comparison and decision modes', () => {
  it('comparison scenes have a line for every pane on every step, and pane ids prefix their nodes', async () => {
    const { SCENES } = await import('./scenes')
    const { comparisonIssues } = await import('./comparison')
    const cmp = Object.values(SCENES).filter((s) => s.comparison)
    expect(cmp.length).toBeGreaterThan(0)
    for (const s of cmp) {
      expect(comparisonIssues(s)).toEqual([])
      for (const n of s.nodes) expect(s.comparison!.panes.some((p) => n.id.startsWith(`${p.id}-`))).toBe(true)
      for (const d of s.comparison!.differences) expect(s.nodes.some((n) => n.id === d)).toBe(true)
    }
  })
  it('decision scenes: scenarios cover every step once, outcomes exist, code lines are in range', async () => {
    const { SCENES } = await import('./scenes')
    const dec = Object.values(SCENES).filter((s) => s.decision)
    expect(dec.length).toBeGreaterThan(0)
    for (const s of dec) {
      const d = s.decision!
      expect(d.scenarios.reduce((n, sc) => n + sc.count, 0)).toBe(s.steps.length)
      d.scenarios.forEach((sc, i) => expect(sc.first).toBe(i === 0 ? 0 : d.scenarios[i - 1]!.first + d.scenarios[i - 1]!.count))
      expect(d.scenarios.some((sc) => sc.outcome === 'allow')).toBe(true)
      expect(d.scenarios.some((sc) => sc.outcome === 'deny')).toBe(true)
      for (const [stepId, at] of Object.entries(d.code)) {
        expect(s.steps.some((st) => st.id === stepId)).toBe(true)
        const doc = d.documents.find((x) => x.id === at.doc)!
        if (at.lines) expect(at.lines[1]).toBeLessThanOrEqual(doc.code.split('\n').length)
        if (doc.lang === 'json') expect(() => JSON.parse(doc.code)).not.toThrow()
      }
      for (const sc of d.scenarios) {
        const last = s.steps[sc.first + sc.count - 1]!
        expect(last.actions.some((a) => a.do === 'badge')).toBe(true)
      }
      expect(d.source.url).toMatch(/^https:\/\//)
    }
  })
})
