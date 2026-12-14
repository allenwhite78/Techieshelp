'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MILESTONE_LABEL, type ItEvent } from '../model'
import { displayDate, type Phase, type TimelineRow } from '../logic'
import { AXIS_H, DAY, ROW, ms, paintTimeline, screenPalette, timelineHeight } from './paint'

/**
 * The zoomable lifecycle timeline (handoff §6.3): one canvas from a week to ten years wide. Each row is a product
 * version; its bar is split into supported, extended, paid and ended, each with its own pattern as well as colour.
 * Wheel or pinch zooms at the pointer, drag pans, keys work when it has focus (← → pan, + − zoom, T today).
 * A text table below gives the same information for screen readers and for copying.
 */
const MIN_SPAN = 7 * DAY
const MAX_SPAN = 10 * 366 * DAY
const PHASE_LABEL: Record<Phase, string> = { supported: 'Supported', extended: 'Extended support', paid: 'Paid updates', ended: 'Ended' }

const t = ms

export default function Timeline({ rows, today, onSelect, selectedId }: { rows: TimelineRow[]; today: string; onSelect: (e: ItEvent) => void; selectedId?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(900)
  const now = t(today)
  const [view, setView] = useState<{ start: number; span: number }>(() => ({ start: now - 365 * DAY, span: 4 * 366 * DAY }))
  const drag = useRef<{ x: number; start: number } | null>(null)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const height = timelineHeight(rows.length)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(Math.max(320, el.clientWidth)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Narrower label column on a phone so the plot keeps most of the width.
  const LABEL_W = width < 640 ? 120 : 230
  const plotW = width - LABEL_W
  const x = useCallback((ms: number) => LABEL_W + ((ms - view.start) / view.span) * plotW, [view, plotW, LABEL_W])

  // Animate zoom changes unless the reader prefers less motion.
  const animateTo = useCallback((target: { start: number; span: number }) => {
    if (reduce) { setView(target); return }
    const from = view
    const t0 = performance.now()
    const step = (ts: number) => {
      const k = Math.min(1, (ts - t0) / 220)
      const e = 1 - (1 - k) ** 3
      setView({ start: from.start + (target.start - from.start) * e, span: from.span + (target.span - from.span) * e })
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [view, reduce])

  const zoom = useCallback((factor: number, anchorMs?: number) => {
    const span = Math.min(MAX_SPAN, Math.max(MIN_SPAN, view.span * factor))
    const a = anchorMs ?? view.start + view.span / 2
    const ratio = (a - view.start) / view.span
    return { start: a - ratio * span, span }
  }, [view])

  // Draw.
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = Math.round(width * dpr)
    c.height = Math.round(height * dpr)
    const g = c.getContext('2d')
    if (!g) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    paintTimeline(g, { rows, start: view.start, span: view.span, width, labelW: LABEL_W, now, selectedId, palette: screenPalette() })
  }, [rows, view, width, height, now, selectedId, LABEL_W])

  const hit = (clientX: number, clientY: number): ItEvent | undefined => {
    const rect = canvas.current!.getBoundingClientRect()
    const px = clientX - rect.left
    const i = Math.floor((clientY - rect.top - AXIS_H) / ROW)
    const r = rows[i]
    if (!r || px < LABEL_W) return undefined
    const ms = view.start + ((px - LABEL_W) / plotW) * view.span
    let best: ItEvent | undefined
    let bestD = Infinity
    for (const m of r.milestones) { const d = Math.abs(t(m.date) - ms); if (d < bestD) { bestD = d; best = m } }
    return best && Math.abs(x(t(best.date)) - px) < 40 ? best : r.milestones.find((m) => t(m.date) >= ms) ?? best
  }

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = c.getBoundingClientRect()
      const px = e.clientX - rect.left
      if (px < LABEL_W) return
      const ms = view.start + ((px - LABEL_W) / plotW) * view.span
      setView(zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18, ms))
    }
    c.addEventListener('wheel', onWheel, { passive: false })
    return () => c.removeEventListener('wheel', onWheel)
  }, [view, plotW, zoom, LABEL_W])

  const presets: [string, number][] = [['3 months', 92], ['1 year', 366], ['3 years', 3 * 366], ['10 years', 3660]]
  const sortedTable = useMemo(() => rows.map((r) => ({ label: r.label, phases: r.segments.filter((s) => s.to).map((s) => `${PHASE_LABEL[s.phase]} until ${displayDate({ date: s.to!, precision: 'day' })}`).join('; ') })), [rows])

  if (!rows.length) return <p className="ic-empty">The timeline shows the products in your stack. Add some with “Build my stack”, or try the sample.</p>

  return (
    <div className="ic-timeline">
      <div className="ic-tl-controls" role="toolbar" aria-label="Timeline zoom">
        <button type="button" className="btn ghost sm" onClick={() => animateTo(zoom(1 / 1.6))} aria-label="Zoom in">＋</button>
        <button type="button" className="btn ghost sm" onClick={() => animateTo(zoom(1.6))} aria-label="Zoom out">－</button>
        {presets.map(([l, d]) => <button key={l} type="button" className="btn ghost sm" onClick={() => animateTo({ start: now - d * DAY * 0.25, span: d * DAY })}>{l}</button>)}
        <button type="button" className="btn ghost sm" onClick={() => animateTo({ start: now - view.span * 0.25, span: view.span })}>Today</button>
        <span className="ic-tl-legend" aria-hidden="true"><i className="sw supported" />Supported <i className="sw extended" />Extended <i className="sw paid" />Paid updates <i className="sw ended" />Ended <i className="sw ms">◆</i>Milestone</span>
      </div>
      <div ref={wrap} className="ic-tl-wrap">
        <canvas
          ref={canvas}
          style={{ width: '100%', height }}
          tabIndex={0}
          role="img"
          aria-label={`Lifecycle timeline of ${rows.length} product versions. Use the table below for the same information. Arrow keys pan, plus and minus zoom.`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setView({ ...view, start: view.start - view.span * 0.1 })
            else if (e.key === 'ArrowRight') setView({ ...view, start: view.start + view.span * 0.1 })
            else if (e.key === '+' || e.key === '=') animateTo(zoom(1 / 1.4))
            else if (e.key === '-') animateTo(zoom(1.4))
            else if (e.key.toLowerCase() === 't') animateTo({ start: now - view.span * 0.25, span: view.span })
            else return
            e.preventDefault()
          }}
          onPointerDown={(e) => { drag.current = { x: e.clientX, start: view.start }; (e.target as HTMLElement).setPointerCapture(e.pointerId) }}
          onPointerMove={(e) => { if (drag.current) setView({ ...view, start: drag.current.start - ((e.clientX - drag.current.x) / plotW) * view.span }) }}
          onPointerUp={(e) => {
            const moved = drag.current && Math.abs(e.clientX - drag.current.x) > 4
            drag.current = null
            if (!moved) { const m = hit(e.clientX, e.clientY); if (m) onSelect(m) }
          }}
        />
      </div>
      <details className="ic-tl-table">
        <summary>Show the timeline as a table</summary>
        <table>
          <thead><tr><th scope="col">Product</th><th scope="col">Lifecycle</th><th scope="col">Milestones</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={`${r.product}/${r.cycle ?? ''}`}><th scope="row">{r.label}</th><td>{sortedTable[i]!.phases || 'No end date yet'}</td><td>{r.milestones.map((m) => `${MILESTONE_LABEL[m.milestone]}: ${displayDate(m)}`).join('; ')}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}
