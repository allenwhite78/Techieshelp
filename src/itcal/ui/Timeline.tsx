'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MILESTONE_LABEL, type ItEvent } from '../model'
import { displayDate, type Phase, type TimelineRow } from '../logic'

/**
 * The zoomable lifecycle timeline (handoff §6.3): one canvas from a week to ten years wide. Each row is a product
 * version; its bar is split into supported, extended, paid and ended, each with its own pattern as well as colour.
 * Wheel or pinch zooms at the pointer, drag pans, keys work when it has focus (← → pan, + − zoom, T today).
 * A text table below gives the same information for screen readers and for copying.
 */
const DAY = 86_400_000
const ROW = 34
const AXIS_H = 30
const MIN_SPAN = 7 * DAY
const MAX_SPAN = 10 * 366 * DAY
const PHASE_LABEL: Record<Phase, string> = { supported: 'Supported', extended: 'Extended support', paid: 'Paid updates', ended: 'Ended' }

const t = (d: string) => Date.parse(`${d}T00:00:00Z`)

function colours() {
  const s = getComputedStyle(document.documentElement)
  const v = (n: string, f: string) => s.getPropertyValue(n).trim() || f
  return { text: v('--text', '#e6edf3'), muted: v('--muted', '#8b949e'), line: v('--line-2', '#30363d'), bg: v('--bg', '#0d1117'), accent: v('--cyan', '#39c5cf'), supported: '#3fb950', extended: '#d29922', paid: '#a371f7', ended: '#6e7681' }
}

export default function Timeline({ rows, today, onSelect, selectedId }: { rows: TimelineRow[]; today: string; onSelect: (e: ItEvent) => void; selectedId?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(900)
  const now = t(today)
  const [view, setView] = useState<{ start: number; span: number }>(() => ({ start: now - 365 * DAY, span: 4 * 366 * DAY }))
  const drag = useRef<{ x: number; start: number } | null>(null)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const height = AXIS_H + Math.max(1, rows.length) * ROW + 8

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
    const col = colours()
    g.clearRect(0, 0, width, height)
    g.font = '12px system-ui, sans-serif'
    // Axis ticks: years, quarters, months or weeks depending on the zoom.
    // Pick the finest tick unit whose labels stay at least 80px apart.
    const pxPerDay = plotW / (view.span / DAY)
    const unit = pxPerDay * 7 >= 80 ? 'week' : pxPerDay * 30.4 >= 80 ? 'month' : pxPerDay * 91.3 >= 80 ? 'quarter' : 'year'
    const d0 = new Date(view.start)
    let tick = unit === 'week' ? Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate() - ((d0.getUTCDay() + 6) % 7)) : Date.UTC(d0.getUTCFullYear(), unit === 'year' ? 0 : d0.getUTCMonth() - (unit === 'quarter' ? d0.getUTCMonth() % 3 : 0), 1)
    g.strokeStyle = col.line
    g.fillStyle = col.muted
    g.lineWidth = 1
    let guard = 0
    while (tick < view.start + view.span && guard++ < 400) {
      const px = x(tick)
      if (px >= LABEL_W) {
        g.beginPath(); g.moveTo(px + 0.5, AXIS_H - 6); g.lineTo(px + 0.5, height); g.globalAlpha = 0.35; g.stroke(); g.globalAlpha = 1
        const d = new Date(tick)
        const label = unit === 'year' ? String(d.getUTCFullYear()) : unit === 'quarter' ? `Q${Math.floor(d.getUTCMonth() / 3) + 1} ${d.getUTCFullYear()}` : unit === 'month' ? d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
        g.fillText(label, px + 4, 18)
      }
      const d = new Date(tick)
      tick = unit === 'year' ? Date.UTC(d.getUTCFullYear() + 1, 0, 1) : unit === 'quarter' ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 3, 1) : unit === 'month' ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) : tick + 7 * DAY
    }
    // Rows.
    rows.forEach((r, i) => {
      const y = AXIS_H + i * ROW
      g.fillStyle = col.text
      g.save()
      g.beginPath(); g.rect(0, y, LABEL_W - 8, ROW); g.clip()
      g.fillText(r.label, 8, y + ROW / 2 + 4)
      g.restore()
      for (const s of r.segments) {
        const from = s.from ? t(s.from) : view.start - DAY
        const to = s.to ? t(s.to) : view.start + view.span + DAY
        const a = Math.max(LABEL_W, x(from))
        const b = Math.min(width, x(to))
        if (b <= a) continue
        const top = y + 8
        const h = ROW - 16
        g.fillStyle = col[s.phase]
        g.globalAlpha = s.phase === 'ended' ? 0.35 : 0.9
        g.fillRect(a, top, b - a, h)
        g.globalAlpha = 1
        // Patterns so phase never relies on colour alone: extended hatched, paid dotted, ended thin.
        if (s.phase === 'extended' || s.phase === 'paid') {
          g.save(); g.beginPath(); g.rect(a, top, b - a, h); g.clip()
          g.strokeStyle = col.bg
          g.globalAlpha = 0.55
          if (s.phase === 'extended') { for (let k = a - h; k < b; k += 7) { g.beginPath(); g.moveTo(k, top + h); g.lineTo(k + h, top); g.stroke() } }
          else { g.fillStyle = col.bg; for (let k = a + 3; k < b; k += 6) for (let m = top + 3; m < top + h; m += 6) g.fillRect(k, m, 1.6, 1.6) }
          g.restore()
        }
      }
      for (const m of r.milestones) {
        const px = x(t(m.date))
        if (px < LABEL_W || px > width) continue
        g.fillStyle = m.id === selectedId ? col.accent : col.text
        g.beginPath(); g.moveTo(px, y + 5); g.lineTo(px + 5, y + ROW / 2); g.lineTo(px, y + ROW - 5); g.lineTo(px - 5, y + ROW / 2); g.closePath(); g.fill()
      }
      g.strokeStyle = col.line; g.globalAlpha = 0.5
      g.beginPath(); g.moveTo(0, y + ROW + 0.5); g.lineTo(width, y + ROW + 0.5); g.stroke(); g.globalAlpha = 1
    })
    // Today line.
    const tx = x(now)
    if (tx >= LABEL_W && tx <= width) {
      g.strokeStyle = col.accent; g.lineWidth = 2
      g.beginPath(); g.moveTo(tx, AXIS_H - 8); g.lineTo(tx, height); g.stroke()
      g.fillStyle = col.accent; g.fillText('Today', tx + 4, AXIS_H - 2)
    }
  }, [rows, view, width, height, x, now, selectedId, plotW, LABEL_W])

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
