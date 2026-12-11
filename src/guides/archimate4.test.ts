import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hasArchimate, sceneIn4 } from '../walkthroughs/archimate4'
import { GUIDE_SEEDS } from '../seed/guides'
import { getGuideScene } from './scenes'

/** Guide diagrams drawn in ArchiMate get the same 3.2 / 4 switch as walkthroughs (competitive §1.3). */
describe('ArchiMate 4 view in guide diagrams', () => {
  const archimate = GUIDE_SEEDS.map((g) => getGuideScene(g.sceneSlug)).filter((s) => s && hasArchimate(s))
  it('at least one guide is drawn in ArchiMate', () => expect(archimate.length).toBeGreaterThan(0))
  for (const s of archimate) {
    it(`${s!.slug} converts with its structure intact and no broken links`, () => {
      const v4 = sceneIn4(s!)
      expect(v4.scene.nodes.map((n) => n.id)).toEqual(s!.nodes.map((n) => n.id))
      expect(v4.scene.steps.length).toBe(s!.steps.length)
      expect(v4.check).toEqual([])
    })
  }
  it('the guide player offers the switch and the “What changed” panel', () => {
    const src = readFileSync(join(__dirname, 'components/GuidePlayer.tsx'), 'utf8')
    expect(src).toMatch(/hasArchimate\(authored\)/)
    expect(src).toMatch(/What changed in ArchiMate 4/)
  })
})
