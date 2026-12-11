'use client'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { applyOps, baseTree, frameOps, frameSvg, THEMES, toSvg, type Theme } from '@/walkthroughs/render'
import { finalFrame, frameAt, stepDuration, type Frame } from '@/walkthroughs/state'
import type { Scene } from '@/walkthroughs/types'
import { hasArchimate, sceneIn4 } from '@/walkthroughs/archimate4'
import { track } from '@/lib/track'
import { isLightFamily } from '@/lib/theme'
import { overviewSpeed } from '../diagram'

const themeNow = (): Theme => (typeof document !== 'undefined' && isLightFamily(document.documentElement.dataset.theme) ? THEMES.light : THEMES.dark)

/** Highlight the open step's nodes on top of a frame. */
const withFocus = (f: Frame, focus: string[]): Frame => ({ ...f, highlights: [...f.highlights.filter((h) => !focus.includes(h.id)), ...focus.map((id) => ({ id, colour: 'cyan' as const, strength: 1 }))] })

/**
 * "What you'll build": the walkthrough engine drawing the guide's scene, full width above the steps. It starts on
 * the finished build; once the reader opens a step it follows that step (`sceneStep` + `focus`). "Play overview"
 * runs the whole build in about 25 seconds. Reuses the walkthrough
 * renderer as-is: the SVG is built once per theme and frames only set attributes.
 */
export default function GuidePlayer({ scene: authored, sceneStep, focus, title, status, onReset }: { scene: Scene; sceneStep: number; focus: string[]; title: string; status?: string; onReset?: () => void }) {
  const uid = `gp${useId().replace(/[^a-zA-Z0-9]/g, '')}-`
  // “View in ArchiMate 4” (AM4), as in the walkthrough player: the scene is authored in 3.2 and converted on screen.
  // Always offered for ArchiMate scenes; ?am=4 deep-links to it.
  const am4Offered = hasArchimate(authored)
  const [am4, setAm4] = useState(false)
  useEffect(() => { if (am4Offered && new URLSearchParams(window.location.search).get('am') === '4') setAm4(true) }, [am4Offered])
  const v4 = useMemo(() => (am4Offered && am4 ? sceneIn4(authored) : null), [am4Offered, am4, authored])
  const scene = v4?.scene ?? authored
  const chooseVersion = (on: boolean) => {
    setAm4(on)
    const u = new URL(window.location.href)
    if (on) u.searchParams.set('am', '4')
    else u.searchParams.delete('am')
    window.history.replaceState(null, '', u)
    track('app_use', { app: 'guide-diagram', action: on ? 'archimate4' : 'archimate32' })
  }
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
        {am4Offered && (
          <span className="wt-depth" role="group" aria-label="ArchiMate version">
            {([false, true] as const).map((on) => (
              <button key={String(on)} type="button" className={`chip-btn${am4 === on ? ' on' : ''}`} aria-pressed={am4 === on} onClick={() => chooseVersion(on)} title={on ? 'Show this diagram in ArchiMate 4 (guidance)' : 'Show it as authored, in ArchiMate 3.2'}>
                {on ? 'ArchiMate 4' : 'ArchiMate 3.2'}
              </button>
            ))}
          </span>
        )}
        {live && <button type="button" className="chip-btn gd-full" onClick={fullScreen} aria-label="Show the diagram full screen">⤢ Full screen</button>}
      </figcaption>
      {v4 && (
        <details className="wt-am4" open>
          <summary>What changed in ArchiMate 4{v4.changes.length ? ` (${v4.changes.reduce((n, c) => n + c.count, 0)})` : ''}</summary>
          {v4.changes.length || v4.noEquivalent.length || v4.check.length ? (
            <ul>
              {v4.changes.map((c) => <li key={`${c.from}-${c.to}`}><b>{c.from} → {c.to}</b>{c.count > 1 ? ` (${c.count})` : ''}: {c.names.slice(0, 4).join(', ')}{c.names.length > 4 ? '…' : ''}. {c.rule}</li>)}
              {v4.noEquivalent.map((l) => <li key={l} className="warn">{l}</li>)}
              {v4.check.map((l) => <li key={l} className="warn">Check: {l} doesn’t fit the ArchiMate 4 guidance rules.</li>)}
            </ul>
          ) : <p>Nothing changes: every element in this diagram is the same in ArchiMate 4.</p>}
          <p className="muted">The diagram is drawn in ArchiMate 3.2; this is an on-screen conversion. ArchiMate 4 is shown as guidance, built from public summaries of the specification. The guide’s text still uses the 3.2 names.</p>
        </details>
      )}
    </figure>
  )
}
