import { describe, expect, it } from 'vitest'
import { ELEMENT, inVersion } from '../notation/archimate'
import { hasArchimate, sceneIn4 } from './archimate4'
import { SCENES } from './scenes'
import { validateScene } from './validate'

const archimateScenes = Object.values(SCENES).filter(hasArchimate)

describe('View in ArchiMate 4: every ArchiMate walkthrough (dual-version CI check)', () => {
  it('finds the ArchiMate walkthroughs', () => {
    expect(archimateScenes.length).toBeGreaterThan(100)
  })
  it.each(archimateScenes.map((s) => [s.slug, s] as const))('%s converts, keeps its structure and still validates', (_slug, s) => {
    const { scene, changes } = sceneIn4(s)
    expect(scene.nodes.map((n) => n.id)).toEqual(s.nodes.map((n) => n.id))
    expect(scene.edges).toBe(s.edges)
    expect(scene.steps).toBe(s.steps)
    for (const n of scene.nodes) {
      if (!n.kind.startsWith('archimate:')) continue
      const k = n.kind.slice(10)
      if (k === 'gap' || k === 'grouping') continue
      expect(inVersion(ELEMENT[k], '4'), `${s.slug}: ${n.id} is ${k}`).toBe(true)
    }
    expect(validateScene(scene).filter((i) => i.level === 'error')).toEqual([])
    for (const c of changes) expect(c.count).toBe(c.names.length)
    // Converting must not break a link that was valid in 3.2.
    expect(sceneIn4(s).check).toEqual([])
  })
  it('never changes the authored scene', () => {
    const s = archimateScenes[0]!
    const before = JSON.stringify(s)
    sceneIn4(s)
    expect(JSON.stringify(s)).toBe(before)
  })
  it('leaves scenes without ArchiMate alone', () => {
    const net = Object.values(SCENES).find((s) => !hasArchimate(s))!
    expect(sceneIn4(net).changes).toEqual([])
  })
})
