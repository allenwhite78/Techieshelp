'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { applyOps, baseTree, frameOps, THEMES, toSvg } from './render'
import { finalFrame, frameAt, stateAfter, stepDuration } from './state'
import type { Scene } from './types'

/**
 * A small looping player for tiny scenes (the relationship examples on /reference/archimate). Same engine as the
 * full player; it plays only while on screen, has a pause button (WCAG 2.2.2) and shows the finished state when
 * the reader prefers reduced motion. Always drawn on white, like diagrams elsewhere on reference pages.
 */
export default function MiniPlayer({ scene, label }: { scene: Scene; label: string }) {
  const uid = `mp${useId().replace(/[^a-zA-Z0-9]/g, '')}-`
  const host = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const visible = useRef(false)

  useEffect(() => {
    const root = host.current
    if (!root) return
    const th = THEMES.light
    root.innerHTML = toSvg(baseTree(scene, th, uid))
    const r = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduced(r)
    const last = scene.steps.length - 1
    applyOps(root, frameOps(scene, finalFrame(scene, last, true), th, uid))
    if (r) return
    const prevs = scene.steps.map((_, i) => stateAfter(scene, i - 1))
    const durations = scene.steps.map(stepDuration)
    const total = durations.reduce((a, b) => a + b, 0)
    let raf = 0
    let t0 = performance.now()
    const io = new IntersectionObserver(([e]) => { visible.current = !!e?.isIntersecting })
    io.observe(root)
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (!visible.current || root.dataset.paused === '1') { t0 = now - (Number(root.dataset.t) || 0); return }
      let t = (now - t0) % total
      root.dataset.t = String(t)
      let n = 0
      while (n < last && t >= durations[n]!) { t -= durations[n]!; n++ }
      applyOps(root, frameOps(scene, frameAt(scene, n, t, { prev: prevs[n] }), th, uid))
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [scene, uid])

  useEffect(() => { if (host.current) host.current.dataset.paused = paused ? '1' : '0' }, [paused])

  return (
    <div className="mini-player">
      <div ref={host} className="mini-player-svg" role="img" aria-label={label} />
      {!reduced && (
        <button type="button" className="mini-player-btn" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? `Play the ${label} example` : `Pause the ${label} example`}>
          {paused ? '▶' : '❚❚'}
        </button>
      )}
    </div>
  )
}
