'use client'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useUrlState } from '@/apps/kit'
import { track } from '@/lib/track'
import { isLightFamily } from '@/lib/theme'
import { applyOps, baseTree, frameOps, frameSvg, ID, THEMES, toSvg, type Theme } from './render'
import ExploreBar, { exploreKey } from '@/viewer/ExploreBar'
import { decodeExplore, encodeExplore, litFor, type ExploreState, type Lit } from '@/viewer/graph'
import { exploreOps, sceneGraph } from '@/viewer/walkthrough'
import { atDepth, finalFrame, focusView, frameAt, hasDepths, stateAfter, stepDuration, type Persist } from './state'
import { DEPTH_LABELS, type CaptionDepth, type CloudId, type Scene } from './types'
import { hasArchimate, sceneIn4 } from './archimate4'
import { kindHelp, type KindHelp } from '../reference/kinds'
import CodePanel from './CodePanel'

type Props = { scene: Scene; query?: Record<string, string | string[] | undefined>; embed?: boolean; autoplay?: boolean; loop?: boolean }
const SPEEDS = [0.5, 1, 1.5, 2]
const DEPTHS: CaptionDepth[] = ['beginner', 'practitioner', 'expert']

const themeNow = (): Theme => (typeof document !== 'undefined' && isLightFamily(document.documentElement.dataset.theme) ? THEMES.light : THEMES.dark)

/**
 * The walkthrough player. The SVG is built once per theme; each animation frame only sets attributes
 * on it (no React render per frame). Step is in the URL (?step=4), so a shared link opens paused there.
 */
export default function WalkthroughPlayer({ scene: authored, query, embed, autoplay, loop }: Props) {
  const uid = `wt${useId().replace(/[^a-zA-Z0-9]/g, '')}-`
  const [url, setUrl] = useUrlState({ step: 1, x: '', depth: 'practitioner', am: '' }, query as Record<string, string>)
  // “View in ArchiMate 4” (AM4): the scene is authored in 3.2 and converted on screen; ?am=4 deep-links to it.
  // Always offered: the Site settings notation switches apply to the designer tools only (Chalks, 11 Dec 2026).
  const am4Offered = hasArchimate(authored)
  const v4 = useMemo(() => (am4Offered && url.am === '4' ? sceneIn4(authored) : null), [am4Offered, url.am, authored])
  const source = v4?.scene ?? authored
  const total = source.steps.length
  // Caption depth (Diagram Studio §7): Beginner, Practitioner (default) or Expert, when the walkthrough has them.
  const depths = hasDepths(source)
  const depth: CaptionDepth = depths && (url.depth === 'beginner' || url.depth === 'expert') ? url.depth : 'practitioner'
  const scene = useMemo(() => atDepth(source, depth), [source, depth])
  const cycleDepth = () => setUrl({ depth: DEPTHS[(DEPTHS.indexOf(depth) + 1) % DEPTHS.length] })
  const step = Math.min(total, Math.max(1, Math.round(url.step) || 1)) - 1
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [reduced, setReduced] = useState(false)
  const [progress, setProgress] = useState(1) // 0–1 through the current step, for the timeline
  const [live, setLive] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const [following, setFollowing] = useState(true)
  const [narrow, setNarrow] = useState(false)
  const theme = useRef<Theme>(THEMES.dark)
  const t = useRef(stepDuration(scene.steps[step]))
  const prev = useRef<{ n: number; s: Persist } | null>(null)
  const stepRef = useRef(step)
  useEffect(() => { stepRef.current = step }, [step])
  const setStep = useCallback((n: number) => setUrl({ step: n + 1 }), [setUrl])
  // Explore mode (Diagram Studio §3): focus, reach, route and impact over what's visible at this step.
  const graph = useMemo(() => sceneGraph(scene, stateAfter(scene, step).visible), [scene, step])
  const explore = useMemo(() => decodeExplore(url.x || undefined, (id) => graph.nodes.has(id)), [url.x, graph])
  const setExplore = useCallback((x: ExploreState) => setUrl({ x: encodeExplore(x) }), [setUrl])
  const litRef = useRef<Lit | null>(null)
  const startRef = useRef<string | undefined>(undefined)
  const [showHelp, setShowHelp] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [presenting, setPresenting] = useState(false)
  const [laser, setLaser] = useState(false)
  const laserRef = useRef<HTMLDivElement>(null)
  const mini = useRef<HTMLDivElement>(null)
  const viewRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const manualView = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const [zoomed, setZoomed] = useState(false)
  // Comparison mode: which pane is in focus (null = all), and the Differences toggle.
  const cmp = scene.comparison
  const [pane, setPane] = useState<CloudId | null>(null)
  const [diffs, setDiffs] = useState(false)
  const paneRef = useRef<CloudId | null>(null)
  const diffRef = useRef(false)
  // Hover, tap or focus a shape: what it is and where to learn more (handoff part 2 §4.5).
  const [tip, setTip] = useState<{ help: KindHelp; label: string; x: number; y: number; below: boolean } | null>(null)
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const showTip = useCallback((el: Element | null) => {
    if (tipTimer.current) clearTimeout(tipTimer.current)
    const node = el?.closest('[data-kind]')
    const stage = host.current?.parentElement
    if (!node || !stage || node.getAttribute('opacity') === '0') return
    const help = kindHelp(node.getAttribute('data-kind') ?? '')
    if (!help) return
    const r = node.getBoundingClientRect()
    const sr = stage.getBoundingClientRect()
    const below = r.top - sr.top < 120
    setTip({ help, label: node.getAttribute('data-label') ?? '', x: Math.min(Math.max(r.left - sr.left + r.width / 2, 140), sr.width - 140), y: below ? r.bottom - sr.top + 8 : r.top - sr.top - 8, below })
  }, [])
  const hideTip = useCallback(() => {
    if (tipTimer.current) clearTimeout(tipTimer.current)
    tipTimer.current = setTimeout(() => setTip(null), 250)
  }, [])

  const prevState = useCallback((n: number) => {
    if (prev.current?.n !== n) prev.current = { n, s: stateAfter(scene, n - 1) }
    return prev.current.s
  }, [scene])

  const paint = useCallback((n: number, ms: number) => {
    const root = host.current
    if (!root) return
    const f = reduced ? finalFrame(scene, n, true) : frameAt(scene, n, ms, { prev: prevState(n) })
    if (cmp) {
      // Comparison: show one pane when focused, and always one at a time on narrow screens.
      const id = paneRef.current ?? (root.clientWidth < 720 ? cmp.panes[0]!.id : null)
      const r = id ? cmp.panes.find((p) => p.id === id) : null
      if (r) f.view = { x: r.x - 8, y: r.y - 8, w: r.w + 16, h: r.h + 16 }
    } else if (follow.current && root.clientWidth < 720 && !scene.decision) {
      // On narrow screens, follow the action so labels stay readable.
      f.view = focusView(scene, n, ms, scene.canvas.w * 0.55, reduced)
    }
    if (manualView.current) f.view = manualView.current
    const ops = frameOps(scene, f, theme.current, uid)
    exploreOps(ops, scene, f, litRef.current, theme.current, uid, startRef.current)
    applyOps(root, ops)
    // Mini-map: the part of the canvas in view, drawn as a box over the whole diagram.
    viewRef.current = f.view
    const z = f.view.w < scene.canvas.w * 0.92 || f.view.h < scene.canvas.h * 0.92
    if (mini.current) {
      const box = mini.current.querySelector<HTMLElement>('.wt-mini-view')
      if (box) Object.assign(box.style, { left: `${(f.view.x / scene.canvas.w) * 100}%`, top: `${(f.view.y / scene.canvas.h) * 100}%`, width: `${(f.view.w / scene.canvas.w) * 100}%`, height: `${(f.view.h / scene.canvas.h) * 100}%` })
    }
    setZoomed((was) => (was === z ? was : z))
    if (cmp) {
      // Differences: a dashed amber ring around elements with no equivalent in the other clouds (never a recolour).
      for (const id of cmp.differences) {
        const hl = root.querySelector(`#${CSS.escape(ID.hl(uid, id))}`)
        if (!hl) continue
        if (diffRef.current && (f.opacity[id] ?? 1) > 0) {
          hl.setAttribute('opacity', '1')
          hl.setAttribute('stroke', theme.current.accents.amber)
          hl.setAttribute('stroke-dasharray', '6 4')
        } else hl.removeAttribute('stroke-dasharray')
      }
    }
  }, [scene, reduced, prevState, uid, cmp])

  const build = useCallback(() => {
    const root = host.current
    if (!root) return
    theme.current = themeNow()
    root.innerHTML = toSvg(baseTree(scene, theme.current, uid))
    root.querySelectorAll('[data-kind]').forEach((n) => {
      const help = kindHelp(n.getAttribute('data-kind') ?? '')
      n.setAttribute('role', 'img')
      n.setAttribute('aria-label', help ? `${n.getAttribute('data-label')}: ${help.name}` : (n.getAttribute('data-label') ?? ''))
      n.setAttribute('tabindex', '0')
    })
    setLive(true)
  }, [scene, uid])

  // Build the live SVG, and rebuild when the site theme changes.
  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    build()
    const ro = new ResizeObserver(() => { const n = (host.current?.clientWidth ?? 1000) < 720; setNarrow(n); paint(stepRef.current, t.current) })
    if (host.current) ro.observe(host.current)
    const mo = new MutationObserver(() => { build(); paint(stepRef.current, t.current) })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { mo.disconnect(); ro.disconnect() }
  }, [build]) // eslint-disable-line react-hooks/exhaustive-deps -- paint reads refs


  // Jumping to a step while paused shows it finished; while playing, starts it from the beginning.
  useEffect(() => {
    if (!live) return
    manualView.current = null
    t.current = playing ? 0 : stepDuration(scene.steps[step])
    setProgress(playing ? 0 : 1)
    paint(step, t.current)
  }, [step, live, reduced]) // eslint-disable-line react-hooks/exhaustive-deps -- only on step changes

  // Exploring pauses the story and repaints with everything outside the lit set dimmed.
  useEffect(() => {
    const r = litFor(graph, explore)
    litRef.current = r.lit
    startRef.current = explore.mode === 'route' ? explore.from : explore.mode === 'off' ? undefined : explore.id
    if (r.lit) setPlaying(false)
    if (live) paint(stepRef.current, t.current)
  }, [explore, graph, live]) // eslint-disable-line react-hooks/exhaustive-deps -- paint reads refs

  useEffect(() => {
    const onFs = () => setPresenting(document.fullscreenElement === rootRef.current)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])
  const present = () => {
    const el = rootRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (el.requestFullscreen) { void el.requestFullscreen().catch(() => setPresenting((p) => !p)); track('app_use', { app: `walkthrough:${scene.slug}`, action: 'present' }) }
    else setPresenting((p) => !p)
  }

  /** Click or Enter on a shape: focus it, or finish a route. */
  const pick = (el: Element | null) => {
    const node = el?.closest(`[id^="${uid}n-"]`)
    if (!node) return false
    const id = node.id.slice(`${uid}n-`.length)
    if (!graph.nodes.has(id)) return false
    if (explore.mode === 'route' && !explore.to && id !== explore.from) setExplore({ ...explore, to: id, index: 0 })
    else if (explore.mode === 'focus' && explore.id === id) setExplore({ mode: 'off' })
    else setExplore({ mode: 'focus', id })
    return true
  }

  useEffect(() => {
    if (!playing || !live) return
    let raf = 0
    let last = performance.now()
    let shown = -1
    const tick = (now: number) => {
      const n = stepRef.current
      const dur = stepDuration(scene.steps[n])
      t.current += (now - last) * speed
      last = now
      if (t.current >= dur) {
        if (n + 1 >= total) {
          // The home page preview (loop) holds the last step for a moment, then starts again.
          if (loop && t.current < dur + 2500) { paint(n, dur); raf = requestAnimationFrame(tick); return }
          if (loop) { t.current = 0; setStep(0); raf = requestAnimationFrame(tick); return }
          t.current = dur; paint(n, dur); setProgress(1); setPlaying(false); return
        }
        t.current = 0
        setStep(n + 1)
      } else {
        paint(n, t.current)
        const p = Math.round((t.current / dur) * 50) / 50
        if (p !== shown) { shown = p; setProgress(p) }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, live, speed, scene, total, paint, setStep, loop])

  // Autoplay (the home page demo): start once the drawing is ready, unless the visitor prefers reduced motion,
  // in which case step 1 stays on screen with the Play button.
  const autoplayed = useRef(false)
  useEffect(() => {
    if (!autoplay || !live || autoplayed.current) return
    autoplayed.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    t.current = 0
    setPlaying(true)
  }, [autoplay, live])

  const play = () => {
    if (playing) { setPlaying(false); return }
    if (explore.mode !== 'off') setExplore({ mode: 'off' })
    if (step === total - 1 && t.current >= stepDuration(scene.steps[step])) { setStep(0); t.current = 0 }
    else if (t.current >= stepDuration(scene.steps[step])) t.current = 0
    setPlaying(true)
    track('app_use', { app: `walkthrough:${scene.slug}`, action: 'run' })
  }
  /** Mini-map: put the view's top left corner here, kept inside the diagram. */
  const moveView = (x: number, y: number) => {
    const v = viewRef.current ?? { x: 0, y: 0, w: scene.canvas.w, h: scene.canvas.h }
    follow.current = false
    setFollowing(false)
    manualView.current = { x: Math.max(0, Math.min(scene.canvas.w - v.w, x)), y: Math.max(0, Math.min(scene.canvas.h - v.h, y)), w: v.w, h: v.h }
    paint(stepRef.current, t.current)
  }

  const go = (n: number) => { if (n >= 0 && n < total) { t.current = 0; setStep(n) } }
  const restart = () => { t.current = 0; setStep(0); setPlaying(true) }

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('select, input, a')) return
    if (e.key === 'Enter' && pick(e.target as Element)) { e.preventDefault(); return }
    const x = embed ? null : exploreKey(e.key, explore)
    if (x === 'help') { e.preventDefault(); e.stopPropagation(); setShowHelp((v) => !v); return }
    if (x === 'search') { e.preventDefault(); e.stopPropagation(); searchRef.current?.focus(); return }
    if (x) { e.preventDefault(); e.stopPropagation(); setExplore(x); return }
    if (e.key === 'Escape' && showHelp) { setShowHelp(false); return }
    if (!embed && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); present(); return }
    if (depths && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); cycleDepth(); return }
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); play() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(step + 1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(step - 1) }
    else if (e.key === 'Home') { e.preventDefault(); go(0) }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1) }
  }

  const [job, setJob] = useState<{ kind: string; p: number; ctl: AbortController } | null>(null)
  const [exportErr, setExportErr] = useState('')
  const save = (blob: Blob, name: string) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  const menu = useRef<HTMLDetailsElement>(null)
  const exportFilm = async (kind: 'mp4' | 'gif') => {
    if (menu.current) menu.current.open = false
    setPlaying(false)
    setExportErr('')
    const ctl = new AbortController()
    setJob({ kind, p: 0, ctl })
    try {
      const ex = await import('./export')
      const opts = { reduced, signal: ctl.signal, onProgress: (p: number) => setJob((j) => (j ? { ...j, p } : j)) }
      const blob = kind === 'mp4' ? await ex.renderMp4(scene, themeNow(), opts) : await ex.renderGif(scene, themeNow(), opts)
      save(blob, `${scene.slug}.${kind}`)
      track('app_use', { app: `walkthrough:${scene.slug}`, action: `export_${kind}` })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setExportErr((e as Error).message)
    }
    setJob(null)
  }

  const exportPng = async () => {
    if (menu.current) menu.current.open = false
    const th = themeNow()
    const svg = frameSvg(scene, reduced ? finalFrame(scene, step, true) : finalFrame(scene, step, false), th, 'x-')
    const { renderPng } = await import('./export')
    const blob = await renderPng(svg, scene, th, step)
    save(blob, `${scene.slug}-step-${step + 1}.png`)
    track('app_use', { app: `walkthrough:${scene.slug}`, action: 'export_png' })
  }

  // Server render: the finished state of the linked step, in both themes (CSS shows the right one).
  const ssr = useMemo(() => {
    const f = finalFrame(scene, step, false)
    return { dark: frameSvg(scene, f, THEMES.dark, `${uid}sd-`), light: frameSvg(scene, f, THEMES.light, `${uid}sl-`) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- first paint only

  // The mini-map shows the whole canvas at this step (only while zoomed in).
  const miniSvg = useMemo(() => {
    if (!zoomed) return null
    const f = finalFrame(scene, step, true)
    f.view = { x: 0, y: 0, w: scene.canvas.w, h: scene.canvas.h }
    return { dark: frameSvg(scene, f, THEMES.dark, `${uid}md-`), light: frameSvg(scene, f, THEMES.light, `${uid}ml-`) }
  }, [zoomed, step, scene, uid])

  const s = scene.steps[step]
  return (
    <div ref={rootRef} className={`wt-player${embed ? ' wt-embed' : ''}${presenting ? ' wt-present' : ''}${explore.mode !== 'off' ? ' vx-on' : ''}`} onKeyDown={onKey} role="region" aria-label={`${scene.title}: animated walkthrough`} tabIndex={-1}>
      {scene.decision && (
        <div className="wt-scenarios" role="group" aria-label="Scenarios">
          {scene.decision.scenarios.map((sc) => {
            const on = step >= sc.first && step < sc.first + sc.count
            return (
              <button key={sc.id} type="button" className={`chip-btn${on ? ' on' : ''}`} aria-pressed={on} onClick={() => go(sc.first)}>
                <span className={`wt-outcome ${sc.outcome}`} aria-hidden="true">{sc.outcome === 'allow' ? '✓' : '✕'}</span> {sc.title}
              </button>
            )
          })}
        </div>
      )}
      <div className={scene.decision ? 'wt-decision' : undefined}>
      <div className="wt-stage" style={{ aspectRatio: `${scene.canvas.w} / ${scene.canvas.h}` }}>
        <div
          ref={host}
          className="wt-svg"
          aria-hidden={false}
          onPointerOver={(e) => showTip(e.target as Element)}
          onPointerOut={hideTip}
          onFocus={(e) => showTip(e.target as Element)}
          onBlur={hideTip}
          onClick={(e) => { if (!embed) pick(e.target as Element) }}
          onPointerMove={(e) => {
            if (!laser || !laserRef.current) return
            const r = e.currentTarget.getBoundingClientRect()
            laserRef.current.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`
          }}
        />
        {laser && presenting && <div ref={laserRef} className="wt-laser" aria-hidden="true" />}
        {!embed && live && zoomed && (
          <div
            ref={mini}
            className="wt-mini"
            style={{ aspectRatio: `${scene.canvas.w} / ${scene.canvas.h}` }}
          >
            {miniSvg && <div className="wt-mini-svg wt-ssr-dark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: miniSvg.dark }} />}
            {miniSvg && <div className="wt-mini-svg wt-ssr-light" aria-hidden="true" dangerouslySetInnerHTML={{ __html: miniSvg.light }} />}
            <span className="wt-mini-view" />
            <button
              type="button"
              className="wt-mini-btn"
              aria-label="Mini-map: click or use the arrow keys to move the view, Escape to reset it"
              title="Click to move the view"
              onClick={(e) => {
                if (e.detail === 0) return // pressed with the keyboard: there is no position to go to
                const r = e.currentTarget.getBoundingClientRect()
                const v = viewRef.current ?? { x: 0, y: 0, w: scene.canvas.w, h: scene.canvas.h }
                moveView(((e.clientX - r.left) / r.width) * scene.canvas.w - v.w / 2, ((e.clientY - r.top) / r.height) * scene.canvas.h - v.h / 2)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') { manualView.current = null; rootRef.current?.focus(); paint(stepRef.current, t.current); return } // the map goes away with the zoom
                const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
                if (!dir) return
                e.preventDefault()
                e.stopPropagation() // the player uses the arrow keys to change step
                const v = viewRef.current ?? { x: 0, y: 0, w: scene.canvas.w, h: scene.canvas.h }
                moveView(v.x + dir[0]! * v.w * 0.25, v.y + dir[1]! * v.h * 0.25)
              }}
            />
          </div>
        )}
        {tip && (
          <div
            className={`wt-tip${tip.below ? ' below' : ''}`}
            role="tooltip"
            style={{ left: tip.x, top: tip.y }}
            onPointerEnter={() => tipTimer.current && clearTimeout(tipTimer.current)}
            onPointerLeave={hideTip}
          >
            <span className="wt-tip-type">{tip.help.type}</span>
            <strong>{tip.help.name}{tip.label && tip.help.type !== 'TOGAF ADM' && tip.label !== tip.help.name ? <span className="muted">: {tip.label}</span> : null}</strong>
            <span>{tip.help.meaning}</span>
            {tip.help.href && !embed && !tip.help.href.startsWith('http') && <a href={tip.help.href}>Learn more →</a>}
            {tip.help.href && (embed || tip.help.href.startsWith('http')) && <a href={tip.help.href} target="_blank" rel="noopener">{tip.help.href.startsWith('http') ? 'Product page ↗' : 'Learn more →'}</a>}
          </div>
        )}
        {!live && (
          <>
            <div className="wt-svg wt-ssr-dark" dangerouslySetInnerHTML={{ __html: ssr.dark }} />
            <div className="wt-svg wt-ssr-light" dangerouslySetInnerHTML={{ __html: ssr.light }} />
          </>
        )}
      </div>

      {scene.decision && <CodePanel decision={scene.decision} stepId={s.id} />}
      </div>

      <div className="wt-caption" aria-live="polite">
        <div className="wt-caption-head"><span className="wt-count mono">{step + 1} / {total}</span><h2 className="wt-step-title">{s.title}</h2></div>
        <p>{s.caption}</p>
        {cmp && (
          <ul className="wt-lines">
            {cmp.panes.map((p) => <li key={p.id} className={pane && pane !== p.id ? 'dim' : ''}><b>{p.label}:</b> {cmp.lines[s.id]?.[p.id]}</li>)}
          </ul>
        )}
      </div>
      {!embed && (
        <ExploreBar g={graph} state={explore} set={setExplore} app={`walkthrough:${scene.slug}`} searchRef={searchRef} showHelp={showHelp} setShowHelp={setShowHelp} />
      )}
      {cmp && (
        <div className="wt-panes" role="group" aria-label="Clouds">
          <button type="button" className={`chip-btn wt-all${pane === null ? ' on' : ''}`} aria-pressed={pane === null} onClick={() => { paneRef.current = null; setPane(null); paint(step, t.current) }}>All</button>
          {cmp.panes.map((p, i) => {
            const on = pane === p.id || (pane === null && narrow && i === 0)
            return <button key={p.id} type="button" className={`chip-btn${on ? ' on' : ''}`} aria-pressed={on} onClick={() => { paneRef.current = p.id; setPane(p.id); paint(step, t.current) }}>{p.label}</button>
          })}
          {cmp.differences.length > 0 && (
            <label className="wt-reduced wt-diff">
              <input type="checkbox" checked={diffs} onChange={(e) => { diffRef.current = e.target.checked; setDiffs(e.target.checked); paint(step, t.current) }} /> Differences
            </label>
          )}
        </div>
      )}

      <div className="wt-controls">
        <div className="wt-buttons">
          <button type="button" className="icon-btn" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous step" title="Previous step (←)">⏮</button>
          <button type="button" className="btn primary sm wt-play" onClick={play} aria-label={playing ? 'Pause' : 'Play'} title="Play or pause (Space)">{playing ? '❚❚ Pause' : '▶ Play'}</button>
          <button type="button" className="icon-btn" onClick={() => go(step + 1)} disabled={step === total - 1} aria-label="Next step" title="Next step (→)">⏭</button>
          <button type="button" className="icon-btn" onClick={restart} aria-label="Restart" title="Restart">↺</button>
        </div>
        <ol className="wt-timeline" aria-label="Steps">
          {scene.steps.map((st, i) => (
            <li key={st.id}>
              <button type="button" onClick={() => go(i)} aria-label={`Step ${i + 1}: ${st.title}`} aria-current={i === step ? 'step' : undefined} title={`${i + 1}. ${st.title}`} className={i < step ? 'done' : i === step ? 'now' : ''}>
                <span style={i === step ? { width: `${Math.round(progress * 100)}%` } : undefined} />
              </button>
            </li>
          ))}
        </ol>
        <div className="wt-options">
          <label className="wt-speed">
            <span className="sr-only">Speed</span>
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Speed">
              {SPEEDS.map((v) => <option key={v} value={v}>{v}×</option>)}
            </select>
          </label>
          {depths && (
            <div className="wt-depth" role="group" aria-label="Caption depth">
              {DEPTHS.map((d) => (
                <button key={d} type="button" className={`chip-btn${depth === d ? ' on' : ''}`} aria-pressed={depth === d} onClick={() => setUrl({ depth: d })} title={`${DEPTH_LABELS[d]} captions (C to switch)`}>
                  {DEPTH_LABELS[d]}
                </button>
              ))}
            </div>
          )}
          {am4Offered && (
            <div className="wt-depth" role="group" aria-label="ArchiMate version">
              {(['', '4'] as const).map((v) => (
                <button key={v || '3.2'} type="button" className={`chip-btn${(url.am === '4') === (v === '4') ? ' on' : ''}`} aria-pressed={(url.am === '4') === (v === '4')} onClick={() => setUrl({ am: v })} title={v ? 'Show this walkthrough in ArchiMate 4 (guidance)' : 'Show it as authored, in ArchiMate 3.2'}>
                  {v ? 'ArchiMate 4' : 'ArchiMate 3.2'}
                </button>
              ))}
            </div>
          )}
          <label className="wt-reduced" title="Show each step without movement">
            <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> Reduce motion
          </label>
          {narrow && !scene.decision && !scene.comparison && (
            <label className="wt-reduced" title="Zoom in on each step">
              <input type="checkbox" checked={following} onChange={(e) => { follow.current = e.target.checked; setFollowing(e.target.checked); paint(step, t.current) }} /> Zoom to step
            </label>
          )}
          {!embed && (
            <button type="button" className="btn ghost sm" onClick={present} aria-pressed={presenting} title="Present full screen (P)">{presenting ? 'Exit presentation' : 'Present'}</button>
          )}
          {presenting && (
            <label className="wt-reduced" title="Show a pointer dot for your audience">
              <input type="checkbox" checked={laser} onChange={(e) => setLaser(e.target.checked)} /> Laser pointer
            </label>
          )}
          {!embed && (
            <details className="wt-export" ref={menu}>
              <summary className="btn ghost sm">Export</summary>
              <div className="wt-export-menu">
                <button type="button" onClick={() => void exportFilm('mp4')} disabled={!!job}>Video (MP4, 1080p)</button>
                <button type="button" onClick={() => void exportFilm('gif')} disabled={!!job}>Animated GIF (960 px)</button>
                <button type="button" onClick={() => void exportPng()} disabled={!!job}>This step as PNG</button>
                <p className="muted">Made in your browser. Includes captions and a small techieshelp.com credit.</p>
              </div>
            </details>
          )}
        </div>
      </div>
      {v4 && (
        <details className="wt-am4" open={!embed}>
          <summary>What changed in ArchiMate 4{v4.changes.length ? ` (${v4.changes.reduce((n, c) => n + c.count, 0)})` : ''}</summary>
          {v4.changes.length || v4.noEquivalent.length || v4.check.length ? (
            <ul>
              {v4.changes.map((c) => <li key={`${c.from}-${c.to}`}><b>{c.from} → {c.to}</b>{c.count > 1 ? ` (${c.count})` : ''}: {c.names.slice(0, 4).join(', ')}{c.names.length > 4 ? '…' : ''}. {c.rule}</li>)}
              {v4.noEquivalent.map((l) => <li key={l} className="warn">{l}</li>)}
              {v4.check.map((l) => <li key={l} className="warn">Check: {l} doesn’t fit the ArchiMate 4 guidance rules.</li>)}
            </ul>
          ) : <p>Nothing changes: every element in this walkthrough is the same in ArchiMate 4.</p>}
          <p className="muted">The walkthrough is written in ArchiMate 3.2; this is an on-screen conversion. ArchiMate 4 is shown as guidance, built from public summaries of the specification. Captions still use the 3.2 names.</p>
        </details>
      )}
      {(job || exportErr) && (
        <div className="wt-job" role="status">
          {job && <>
            <span>Exporting {job.kind === 'mp4' ? 'video' : 'GIF'}… {Math.round(job.p * 100)}%</span>
            <progress max={1} value={job.p} />
            <button type="button" className="btn ghost sm" onClick={() => job.ctl.abort()}>Cancel</button>
          </>}
          {exportErr && <span className="st-error">{exportErr}</span>}
        </div>
      )}
    </div>
  )
}
