'use client'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { applyOps, baseTree, frameOps, frameSvg, THEMES, toSvg, type Theme } from '@/walkthroughs/render'
import { finalFrame, frameAt, stepDuration, type Frame } from '@/walkthroughs/state'
import type { Scene } from '@/walkthroughs/types'
import { track } from '@/lib/track'
import { overviewSpeed } from '../diagram'

const themeNow = (): Theme => (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? THEMES.light : THEMES.dark)

/** Highlight the open step's nodes on top of a frame. */
const withFocus = (f: Frame, focus: string[]): Frame => ({ ...f, highlights: [...f.highlights.filter((h) => !focus.includes(h.id)), ...focus.map((id) => ({ id, colour: 'cyan' as const, strength: 1 }))] })

/**
 * "What you'll build": the walkthrough engine drawing the guide's scene, full width above the steps. It starts on
 * the finished build; once the reader opens a step it follows that step (`sceneStep` + `focus`). "Play overview"
 * runs the whole build in about 25 seconds. Reuses the walkthrough
 * renderer as-is: the SVG is built once per theme and frames only set attributes.
 */
export default function GuidePlayer({ scene, sceneStep, focus, title, status, onReset }: { scene: Scene; sceneStep: number; focus: string[]; title: string; status?: string; onReset?: () => void }) {
  const uid = `gp${useId().replace(/[^a-zA-Z0-9]/g, '')}-`
  const host = useRef<HTMLDivElement>(null)
  const theme = useRef<Theme>(THEMES.dark)
  const [live, setLive] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [overviewStep, setOverviewStep] = useState<number | null>(null)
  const raf = useRef(0)
  const focusKey = focus.join(',')

  const paintStill = useCallback(() => {
    if (!host.current) return
    applyOps(host.current, frameOps(scene, withFocus(finalFrame(scene, sceneStep, true), focus), theme.current, uid))
  }, [scene, sceneStep, focusKey, uid]) // eslint-disable-line react-hooks/exhaustive-deps -- focusKey stands for focus

  const build = useCallback(() => {
    if (!host.current) return
    theme.current = themeNow()
    host.current.innerHTML = toSvg(baseTree(scene, theme.current, uid))
    const svg = host.current.querySelector('svg')
    svg?.setAttribute('role', 'img')
    svg?.setAttribute('aria-label', `Diagram: ${title}`)
    setLive(true)
  }, [scene, uid, title])

  useEffect(() => {
    build()
    const mo = new MutationObserver(() => { build(); paintStill() })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [build]) // eslint-disable-line react-hooks/exhaustive-deps -- paintStill runs below

  useEffect(() => { if (live && !playing) paintStill() }, [live, playing, paintStill])

  const stop = () => { cancelAnimationFrame(raf.current); setPlaying(false); setOverviewStep(null) }
  const play = () => {
    if (playing) { stop(); return }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Reduced motion: step through finished states instead of animating.
      setPlaying(true)
      let n = 0
      const next = () => {
        if (!host.current || n >= scene.steps.length) { stop(); return }
        setOverviewStep(n)
        applyOps(host.current, frameOps(scene, finalFrame(scene, n, true), theme.current, uid))
        n++
        raf.current = window.setTimeout(next, 2500) as unknown as number
      }
      next()
      return
    }
    track('app_use', { app: 'guide-diagram', action: 'run' })
    const speed = overviewSpeed(scene)
    let n = 0, t = 0, last = performance.now()
    setPlaying(true)
    setOverviewStep(0)
    const tick = (now: number) => {
      t += (now - last) * speed
      last = now
      const dur = stepDuration(scene.steps[n]!)
      if (t >= dur) {
        if (n + 1 >= scene.steps.length) { setPlaying(false); setOverviewStep(null); return }
        n++; t = 0; setOverviewStep(n)
      }
      if (host.current) applyOps(host.current, frameOps(scene, frameAt(scene, n, t), theme.current, uid))
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(raf.current) }, [])

  // Server render: the step's finished state in both themes; CSS shows the right one until the live SVG is ready.
  const ssr = useMemo(() => {
    const f = withFocus(finalFrame(scene, sceneStep, true), focus)
    return { dark: frameSvg(scene, f, THEMES.dark, `${uid}sd-`), light: frameSvg(scene, f, THEMES.light, `${uid}sl-`) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- first paint only

  const fig = useRef<HTMLElement>(null)
  const fullScreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void fig.current?.requestFullscreen?.() }
  const caption = overviewStep !== null ? scene.steps[overviewStep] : null
  return (
    <figure className="gd-player" ref={fig}>
      <div className="wt-stage gd-stage" style={{ aspectRatio: `${scene.canvas.w} / ${scene.canvas.h}` }}>
        <div ref={host} className="wt-svg" />
        {!live && (
          <>
            <div className="wt-svg wt-ssr-dark" role="img" aria-label={`Diagram: ${title}`} dangerouslySetInnerHTML={{ __html: ssr.dark }} />
            <div className="wt-svg wt-ssr-light" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ssr.light }} />
          </>
        )}
      </div>
      <figcaption className="gd-player-bar">
        <button type="button" className="btn ghost sm" onClick={play} aria-pressed={playing}>{playing ? '■ Stop overview' : '▶ Play overview'}</button>
        <span className="muted" aria-live="polite">{caption ? `${(overviewStep ?? 0) + 1}/${scene.steps.length} · ${caption.title}` : status ?? 'Follows the step you have open.'}</span>
        {onReset && !caption && <button type="button" className="chip-btn" onClick={onReset}>Show finished build</button>}
        {live && <button type="button" className="chip-btn gd-full" onClick={fullScreen} aria-label="Show the diagram full screen">⤢ Full screen</button>}
      </figcaption>
    </figure>
  )
}
