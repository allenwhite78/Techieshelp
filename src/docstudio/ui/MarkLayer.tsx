'use client'
/**
 * Marks over a page or picture (marks.ts): drawn as SVG in the page's own points, so what's on screen matches the
 * file, with a focusable handle over each one for moving, resizing and deleting by mouse, touch or keyboard.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PDFFont } from 'pdf-lib'
import { arrowHead, CALLOUT_PAD, cssColor, LINE, loadMetrics, MARK_LABEL, onColor, stampSizes, strokeOf, textExtent, type Mark, type MarkColor, type MarkKind } from '../marks'

export type Metrics = { regular: PDFFont; bold: PDFFont }
export function useMetrics(): Metrics | null {
  const [m, setM] = useState<Metrics | null>(null)
  useEffect(() => { let on = true; void loadMetrics().then((x) => { if (on) setM(x) }); return () => { on = false } }, [])
  return m
}

/** Drawn by dragging; the others are placed with a click. */
export const DRAG_KINDS = new Set<MarkKind>(['highlight', 'underline', 'strike', 'box', 'arrow', 'redact', 'crop'])
/** How strongly a highlight tints a picture (multiplying, as on paper, would vanish on a dark screenshot). */
export const WASH = 0.4
export type NewMark = { kind: MarkKind; color: MarkColor }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Keep a mark's top left on the page, and its size sensible. Arrows can point any way, so only their start is held. */
export function keepOn(m: Mark): Mark {
  if (m.kind === 'arrow') return { ...m, x: clamp(m.x, 0, 1), y: clamp(m.y, 0, 1) }
  const w = clamp(m.w, 0.005, 1), h = clamp(m.h, 0.003, 1)
  return { ...m, w, h, x: clamp(m.x, 0, 1 - Math.min(w, 0.98)), y: clamp(m.y, 0, 1 - Math.min(h, 0.98)) }
}

function ImageMark({ m, vw, vh }: { m: Mark & { kind: 'image' }; vw: number; vh: number }) {
  const url = useMemo(() => URL.createObjectURL(new Blob([m.image.bytes.slice()], { type: `image/${m.image.kind}` })), [m.image])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return <image href={url} x={m.x * vw} y={m.y * vh} width={m.w * vw} height={m.h * vh} preserveAspectRatio="none" />
}

function Shape({ m, vw, vh, metrics, wash }: { m: Mark; vw: number; vh: number; metrics: Metrics; wash?: boolean }) {
  const x = m.x * vw, y = m.y * vh, w = m.w * vw, h = m.h * vh
  const c = cssColor(m.color), s = strokeOf(vw)
  const pen = { stroke: c, strokeWidth: s, strokeLinecap: 'round' as const, fill: 'none' }
  if (m.kind === 'text') return <text fill={c} fontSize={m.size} fontFamily="Helvetica, Arial, sans-serif" style={{ whiteSpace: 'pre' }}>{m.text.split(/\r?\n/).map((t, i) => <tspan key={i} x={x} y={y + m.size * (0.95 + i * LINE)}>{t.replace(/\t/g, '    ')}</tspan>)}</text>
  if (m.kind === 'highlight') return <rect x={x} y={y} width={w} height={h} fill={c} {...(wash ? { opacity: WASH } : { style: { mixBlendMode: 'multiply' as const } })} />
  if (m.kind === 'redact') return <rect x={x} y={y} width={w} height={h} fill="#000" />
  if (m.kind === 'crop') return <><path d={`M0 0H${vw}V${vh}H0ZM${x} ${y}V${y + h}H${x + w}V${y}Z`} fill="#000" fillOpacity={0.55} fillRule="evenodd" /><rect x={x} y={y} width={w} height={h} fill="none" stroke="#fff" strokeWidth={s} strokeDasharray={`${s * 4} ${s * 3}`} /></>
  if (m.kind === 'step') return <g><circle cx={x + w / 2} cy={y + h / 2} r={w / 2} fill={c} stroke="#fff" strokeWidth={w * 0.06} /><text x={x + w / 2} y={y + h / 2 + w * 0.19} textAnchor="middle" fill={onColor(m.color)} fontSize={w * (m.n > 9 ? 0.46 : 0.54)} fontWeight={700} fontFamily="Helvetica, Arial, sans-serif">{m.n}</text></g>
  if (m.kind === 'callout') {
    const e = textExtent(metrics.regular, m.text || ' ', m.size), p = m.size * CALLOUT_PAD
    return <g><rect x={x} y={y} width={e.w + 2 * p} height={e.h + 2 * p} rx={m.size * 0.3} fill={c} /><text fill={onColor(m.color)} fontSize={m.size} fontFamily="Helvetica, Arial, sans-serif" style={{ whiteSpace: 'pre' }}>{m.text.split(/\r?\n/).map((t, i) => <tspan key={i} x={x + p} y={y + p + m.size * (0.92 + i * LINE)}>{t.replace(/\t/g, '    ')}</tspan>)}</text></g>
  }
  if (m.kind === 'box') return <rect x={x} y={y} width={w} height={h} {...pen} />
  if (m.kind === 'underline') return <line x1={x} x2={x + w} y1={y + h} y2={y + h} {...pen} />
  if (m.kind === 'strike') return <line x1={x} x2={x + w} y1={y + h / 2} y2={y + h / 2} {...pen} />
  if (m.kind === 'arrow') { const [a, b] = arrowHead(x, y, x + w, y + h, s); return <path d={`M${x} ${y}L${x + w} ${y + h}M${a[0]} ${a[1]}L${x + w} ${y + h}L${b[0]} ${b[1]}`} {...pen} strokeLinejoin="round" /> }
  if (m.kind === 'ink') return <g stroke={c} strokeWidth={m.pen * h} strokeLinecap="round" strokeLinejoin="round" fill="none">{m.strokes.map((st, i) => <polyline key={i} points={(st.length === 1 ? [st[0], st[0]] : st).map(([a, b]) => `${x + a * w},${y + b * h}`).join(' ')} />)}</g>
  if (m.kind === 'image') return <ImageMark m={m} vw={vw} vh={vh} />
  if (m.kind !== 'stamp') return null
  const { size, subSize } = stampSizes(metrics.bold, m.text, m.sub, w, h)
  const mid = y + h / 2
  return (
    <g fill={c} fontFamily="Helvetica, Arial, sans-serif" fontWeight={700} textAnchor="middle">
      <rect x={x} y={y} width={w} height={h} {...pen} strokeWidth={s * 1.5} />
      <text x={x + w / 2} y={m.sub ? mid + size * 0.1 : mid + size * 0.36} fontSize={size}>{m.text}</text>
      {m.sub && <text x={x + w / 2} y={mid + size * 0.1 + subSize * 1.35} fontSize={subSize}>{m.sub}</text>}
    </g>
  )
}

/** Where a mark's handle sits, in fractions of the page (text is as big as its words; an arrow's box is made positive). */
function handleBox(m: Mark, vw: number, vh: number, metrics: Metrics) {
  if (m.kind === 'text') { const e = textExtent(metrics.regular, m.text || ' ', m.size); return { x: m.x, y: m.y, w: e.w / vw, h: e.h / vh } }
  if (m.kind === 'callout') { const e = textExtent(metrics.regular, m.text || ' ', m.size), p = 2 * m.size * CALLOUT_PAD; return { x: m.x, y: m.y, w: (e.w + p) / vw, h: (e.h + p) / vh } }
  return { x: Math.min(m.x, m.x + m.w), y: Math.min(m.y, m.y + m.h), w: Math.abs(m.w), h: Math.abs(m.h) }
}
const pct = (r: { x: number; y: number; w: number; h: number }) => ({ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` })

type Drag = { mode: 'draw' | 'move' | 'resize'; id: string; x0: number; y0: number; start: Mark }

export default function MarkLayer({ page, vw, vh, marks, setMarks, tool, selected, onSelect, onPlace, metrics, wash }: {
  page: number
  /** The page's visible size in points. */
  vw: number
  vh: number
  marks: Mark[]
  setMarks: (f: (m: Mark[]) => Mark[]) => void
  /** What a press on the page makes; null when the reader is only moving things. */
  tool: NewMark | null
  selected: string | null
  onSelect: (id: string | null) => void
  /** A click with a tool that places rather than draws (text, stamp, signature). */
  onPlace: (page: number, x: number, y: number) => void
  metrics: Metrics
  /** Highlights as a tint rather than ink on paper (pictures). */
  wash?: boolean
}) {
  const layer = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const at = (e: React.PointerEvent) => { const r = layer.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } }
  const down = (e: React.PointerEvent, mode: Drag['mode'], m?: Mark) => {
    if (!layer.current || e.button !== 0) return
    const p = at(e)
    if (mode === 'draw') {
      if (!tool || e.target !== layer.current) return
      e.preventDefault()
      if (!DRAG_KINDS.has(tool.kind)) { onPlace(page, clamp(p.x, 0, 1), clamp(p.y, 0, 1)); return }
      m = { id: crypto.randomUUID(), page, x: p.x, y: p.y, w: 0, h: 0, color: tool.color, kind: tool.kind } as Mark
      const made = m
      setMarks((ms) => [...ms, made])
    }
    if (!m) return
    e.preventDefault(); e.stopPropagation()
    onSelect(m.id)
    drag.current = { mode, id: m.id, x0: p.x, y0: p.y, start: m }
    layer.current.setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = at(e)
    const dx = p.x - d.x0, dy = p.y - d.y0
    const s = d.start
    let next: Mark
    if (d.mode === 'move') next = keepOn({ ...s, x: s.x + dx, y: s.y + dy })
    else if (d.mode === 'resize') next = s.kind === 'text' || s.kind === 'callout' ? { ...s, size: clamp(s.size + dy * vh, 6, 96) } : s.kind === 'ink' || s.kind === 'image' || s.kind === 'step' ? scaled(s, 1 + dx / Math.max(0.01, s.w)) : keepOn({ ...s, w: s.w + dx, h: s.h + dy })
    else if (s.kind === 'arrow') next = { ...s, w: clamp(p.x, 0, 1) - s.x, h: clamp(p.y, 0, 1) - s.y }
    else {
      const x = clamp(p.x, 0, 1), y = clamp(p.y, 0, 1)
      next = { ...s, x: Math.min(d.x0, x), y: Math.min(d.y0, y), w: Math.abs(x - d.x0), h: Math.abs(y - d.y0) }
    }
    setMarks((ms) => ms.map((m) => (m.id === d.id ? next : m)))
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    // A press without a drag doesn't leave an invisible mark behind.
    if (d?.mode === 'draw') setMarks((ms) => ms.filter((m) => m.id !== d.id || Math.hypot(m.w * vw, m.h * vh) > 6))
  }
  const key = (e: React.KeyboardEvent, m: Mark) => {
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); setMarks((ms) => ms.filter((x) => x.id !== m.id)); onSelect(null); return }
    const step = e.shiftKey ? 0.05 : 0.01
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
    if (!dx && !dy) return
    e.preventDefault()
    const next = !e.altKey ? keepOn({ ...m, x: m.x + dx, y: m.y + dy })
      : m.kind === 'text' || m.kind === 'callout' ? { ...m, size: clamp(m.size + Math.sign(dx + dy), 6, 96) }
      : m.kind === 'ink' || m.kind === 'image' || m.kind === 'step' ? scaled(m, 1 + (dx + dy) * 5)
      : keepOn({ ...m, w: m.w + dx, h: m.h + dy })
    setMarks((ms) => ms.map((x) => (x.id === m.id ? next : x)))
  }
  const mine = marks.filter((m) => m.page === page)
  return (
    <div ref={layer} className={`dm-layer${tool ? ' placing' : ''}`} onPointerDown={(e) => down(e, 'draw')} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <svg className="dm-svg" viewBox={`0 0 ${vw} ${vh}`} preserveAspectRatio="none" aria-hidden="true">{mine.map((m) => <Shape key={m.id} m={m} vw={vw} vh={vh} metrics={metrics} wash={wash} />)}</svg>
      {mine.map((m) => (
        <div
          key={m.id} role="button" tabIndex={0} data-mark={m.id} className={`dm-handle${selected === m.id ? ' on' : ''}`} style={pct(handleBox(m, vw, vh, metrics))}
          aria-label={`${MARK_LABEL[m.kind]}${'text' in m ? ` “${m.text.slice(0, 40)}”` : ''} on page ${page}. Arrow keys move it, Alt with arrows resizes it, Delete removes it.`}
          onPointerDown={(e) => down(e, 'move', m)} onKeyDown={(e) => key(e, m)} onFocus={() => onSelect(m.id)}
        >
          <span className="dm-grip" onPointerDown={(e) => down(e, 'resize', m)} aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}

/** Pictures and signatures keep their shape when resized. */
function scaled(m: Mark, by: number): Mark {
  const k = clamp(by, 0.1, 10)
  const max = Math.min((1 - m.x) / Math.max(m.w, 1e-6), (1 - m.y) / Math.max(m.h, 1e-6))
  const f = Math.max(0.02 / Math.max(m.w, 1e-6), Math.min(k, max))
  return { ...m, w: m.w * f, h: m.h * f }
}
