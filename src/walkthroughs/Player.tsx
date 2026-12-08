'use client'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useUrlState } from '@/apps/kit'
import { track } from '@/lib/track'
import { applyOps, baseTree, frameOps, frameSvg, ID, THEMES, toSvg, type Theme } from './render'
import { finalFrame, focusView, frameAt, stateAfter, stepDuration, type Persist } from './state'
import type { CloudId, Scene } from './types'
import { kindHelp, type KindHelp } from '../reference/kinds'
import CodePanel from './CodePanel'

type Props = { scene: Scene; query?: Record<string, string | string[] | undefined>; embed?: boolean }
const SPEEDS = [0.5, 1, 1.5, 2]

const themeNow = (): Theme => (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? THEMES.light : THEMES.dark)

/**
 * The walkthrough player. The SVG is built once per theme; each animation frame only sets attributes
 * on it (no React render per frame). Step is in the URL (?step=4), so a shared link opens paused there.
 */
export default function WalkthroughPlayer({ scene, query, embed }: Props) {
  const uid = `wt${useId().replace(/[^a-zA-Z0-9]/g, '')}-`
  const total = scene.steps.length
  const [url, setUrl] = useUrlState({ step: 1 }, query as Record<string, string>)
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
    applyOps(root, frameOps(scene, f, theme.current, uid))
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
    t.current = playing ? 0 : stepDuration(scene.steps[step])
    setProgress(playing ? 0 : 1)
    paint(step, t.current)
  }, [step, live, reduced]) // eslint-disable-line react-hooks/exhaustive-deps -- only on step changes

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
        if (n + 1 >= total) { t.current = dur; paint(n, dur); setProgress(1); setPlaying(false); return }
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
  }, [playing, live, speed, scene, total, paint, setStep])

  const play = () => {
    if (playing) { setPlaying(false); return }
    if (step === total - 1 && t.current >= stepDuration(scene.steps[step])) { setStep(0); t.current = 0 }
    else if (t.current >= stepDuration(scene.steps[step])) t.current = 0
    setPlaying(true)
    track('app_use', { app: `walkthrough:${scene.slug}`, action: 'run' })
  }
  const go = (n: number) => { if (n >= 0 && n < total) { t.current = 0; setStep(n) } }
  const restart = () => { t.current = 0; setStep(0); setPlaying(true) }

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('select, input, a')) return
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

  const s = scene.steps[step]
  return (
    <div className={`wt-player${embed ? ' wt-embed' : ''}`} onKeyDown={onKey} role="region" aria-label={`${scene.title}: animated walkthrough`} tabIndex={-1}>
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
        />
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
          <label className="wt-reduced" title="Show each step without movement">
            <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> Reduce motion
          </label>
          {narrow && !scene.decision && !scene.comparison && (
            <label className="wt-reduced" title="Zoom in on each step">
              <input type="checkbox" checked={following} onChange={(e) => { follow.current = e.target.checked; setFollowing(e.target.checked); paint(step, t.current) }} /> Zoom to step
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
