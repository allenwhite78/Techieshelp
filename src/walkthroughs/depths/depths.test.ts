import { describe, expect, it } from 'vitest'
import { DEPTHS } from './index'
import { getScene } from '../scenes'
import { validateScene } from '../validate'
import { atDepth, captionAt, hasDepths } from '../state'

describe('caption depths', () => {
  for (const [slug, steps] of Object.entries(DEPTHS)) {
    it(`${slug}: every entry matches a step, and the scene still validates`, () => {
      const scene = getScene(slug)
      expect(scene, slug).toBeTruthy()
      const ids = new Set(scene!.steps.map((s) => s.id))
      for (const id of Object.keys(steps)) expect(ids.has(id), `${slug}: ${id}`).toBe(true)
      expect(validateScene(scene!).filter((i) => i.level === 'error')).toEqual([])
      expect(hasDepths(scene!)).toBe(true)
      // The first batch covers every step at both depths.
      for (const st of scene!.steps) expect(st.depths?.beginner && st.depths?.expert, `${slug}: ${st.id}`).toBeTruthy()
    })
  }
  it('falls back to the Practitioner caption and leaves scenes without depths alone', () => {
    const s = { id: 'x', title: 't', caption: 'P', actions: [], depths: { beginner: 'B' } }
    expect(captionAt(s, 'beginner')).toBe('B')
    expect(captionAt(s, 'expert')).toBe('P')
    const plain = getScene('dhcp-dora')!
    expect(atDepth(plain, 'expert')).toBe(plain)
    const tls = getScene('tls-13-handshake')!
    expect(atDepth(tls, 'beginner').steps[0]!.caption).toBe(tls.steps[0]!.depths!.beginner)
  })
})
