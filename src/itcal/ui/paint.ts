/**
 * Draws the lifecycle timeline onto a 2D canvas context. Shared by the on-screen timeline and the exports
 * (picture, PowerPoint, print), so they always look the same.
 */
import type { TimelineRow } from '../logic'

export const DAY = 86_400_000
export const ROW = 34
export const AXIS_H = 30
export const ms = (d: string) => Date.parse(`${d}T00:00:00Z`)

export type Palette = { text: string; muted: string; line: string; bg: string; accent: string; supported: string; extended: string; paid: string; ended: string }

/** Light palette for exports: dark text on white, readable when printed. */
export const PRINT_PALETTE: Palette = { text: '#1f2937', muted: '#64748b', line: '#cbd5e1', bg: '#ffffff', accent: '#0e7490', supported: '#16a34a', extended: '#b45309', paid: '#7c3aed', ended: '#94a3b8' }

export function screenPalette(): Palette {
  const s = getComputedStyle(document.documentElement)
  const v = (n: string, f: string) => s.getPropertyValue(n).trim() || f
  return { text: v('--text', '#e6edf3'), muted: v('--muted', '#8b949e'), line: v('--line-2', '#30363d'), bg: v('--bg', '#0d1117'), accent: v('--cyan', '#39c5cf'), supported: '#3fb950', extended: '#d29922', paid: '#a371f7', ended: '#6e7681' }
}

export const timelineHeight = (rows: number) => AXIS_H + Math.max(1, rows) * ROW + 8

export type PaintOptions = { rows: TimelineRow[]; start: number; span: number; width: number; labelW: number; now: number; selectedId?: string; palette: Palette; background?: boolean }

export function paintTimeline(g: CanvasRenderingContext2D, o: PaintOptions) {
  const { rows, start, span, width, labelW, now, selectedId } = o
  const col = o.palette
  const height = timelineHeight(rows.length)
  const plotW = width - labelW
  const x = (t: number) => labelW + ((t - start) / span) * plotW
  g.clearRect(0, 0, width, height)
  if (o.background) { g.fillStyle = col.bg; g.fillRect(0, 0, width, height) }
  g.font = '12px system-ui, sans-serif'
  // Axis ticks: the finest unit whose labels stay at least 80px apart.
  const pxPerDay = plotW / (span / DAY)
  const unit = pxPerDay * 7 >= 80 ? 'week' : pxPerDay * 30.4 >= 80 ? 'month' : pxPerDay * 91.3 >= 80 ? 'quarter' : 'year'
  const d0 = new Date(start)
  let tick = unit === 'week' ? Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate() - ((d0.getUTCDay() + 6) % 7)) : Date.UTC(d0.getUTCFullYear(), unit === 'year' ? 0 : d0.getUTCMonth() - (unit === 'quarter' ? d0.getUTCMonth() % 3 : 0), 1)
  g.strokeStyle = col.line
  g.fillStyle = col.muted
  g.lineWidth = 1
  let guard = 0
  while (tick < start + span && guard++ < 400) {
    const px = x(tick)
    if (px >= labelW) {
      g.beginPath(); g.moveTo(px + 0.5, AXIS_H - 6); g.lineTo(px + 0.5, height); g.globalAlpha = 0.35; g.stroke(); g.globalAlpha = 1
      const d = new Date(tick)
      const label = unit === 'year' ? String(d.getUTCFullYear()) : unit === 'quarter' ? `Q${Math.floor(d.getUTCMonth() / 3) + 1} ${d.getUTCFullYear()}` : unit === 'month' ? d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
      g.fillText(label, px + 4, 18)
    }
    const d = new Date(tick)
    tick = unit === 'year' ? Date.UTC(d.getUTCFullYear() + 1, 0, 1) : unit === 'quarter' ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 3, 1) : unit === 'month' ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) : tick + 7 * DAY
  }
  rows.forEach((r, i) => {
    const y = AXIS_H + i * ROW
    g.fillStyle = col.text
    g.save()
    g.beginPath(); g.rect(0, y, labelW - 8, ROW); g.clip()
    g.fillText(r.label, 8, y + ROW / 2 + 4)
    g.restore()
    for (const s of r.segments) {
      const from = s.from ? ms(s.from) : start - DAY
      const to = s.to ? ms(s.to) : start + span + DAY
      const a = Math.max(labelW, x(from))
      const b = Math.min(width, x(to))
      if (b <= a) continue
      const top = y + 8
      const h = ROW - 16
      g.fillStyle = col[s.phase]
      g.globalAlpha = s.phase === 'ended' ? 0.35 : 0.9
      g.fillRect(a, top, b - a, h)
      g.globalAlpha = 1
      // Patterns so phase never relies on colour alone: extended hatched, paid dotted.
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
      const px = x(ms(m.date))
      if (px < labelW || px > width) continue
      g.fillStyle = m.id === selectedId ? col.accent : col.text
      g.beginPath(); g.moveTo(px, y + 5); g.lineTo(px + 5, y + ROW / 2); g.lineTo(px, y + ROW - 5); g.lineTo(px - 5, y + ROW / 2); g.closePath(); g.fill()
    }
    g.strokeStyle = col.line; g.globalAlpha = 0.5
    g.beginPath(); g.moveTo(0, y + ROW + 0.5); g.lineTo(width, y + ROW + 0.5); g.stroke(); g.globalAlpha = 1
  })
  const tx = x(now)
  if (tx >= labelW && tx <= width) {
    g.strokeStyle = col.accent; g.lineWidth = 2
    g.beginPath(); g.moveTo(tx, AXIS_H - 8); g.lineTo(tx, height); g.stroke()
    g.fillStyle = col.accent; g.fillText('Today', tx + 4, AXIS_H - 2)
  }
}

/** The timeline as a PNG data URL with its pixel size, in the print palette: for the picture, deck and print exports. */
export function timelinePng(rows: TimelineRow[], today: string, years = 4, width = 1600): { image: string; width: number; height: number } {
  const now = ms(today)
  const height = timelineHeight(rows.length)
  const c = document.createElement('canvas')
  const scale = 2
  c.width = width * scale
  c.height = height * scale
  const g = c.getContext('2d')!
  g.setTransform(scale, 0, 0, scale, 0, 0)
  paintTimeline(g, { rows, start: now - 365 * DAY, span: years * 366 * DAY, width, labelW: Math.min(300, Math.round(width * 0.24)), now, palette: PRINT_PALETTE, background: true })
  return { image: c.toDataURL('image/png'), width: width * scale, height: height * scale }
}
