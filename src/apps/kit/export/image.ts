/**
 * The tables in a tool's Markdown, drawn as a clean SVG (and from that a PNG), for pasting into a
 * Word document, a deck or a ticket. Drawn from the Markdown rather than the page, so editable cells,
 * the site theme and the page layout never leak into the picture. Pure apart from text measuring.
 */
import { parseInline, parseMarkdown, plain, titleOf, type Align } from './md'

export type Tone = (cell: string, col: number, header: string) => string | undefined
export type Measure = (text: string, bold: boolean) => number
export type ImageOptions = { title?: string; source?: string; tone?: Tone; measure?: Measure }

const FONT = "'Segoe UI', system-ui, -apple-system, Helvetica, Arial, sans-serif"
const SIZE = 13
const LINE = 18
const PAD_X = 10
const PAD_Y = 7
const MAX_COL = 300
const MIN_COL = 44
const INK = '#1F2937'
const NAVY = '#1F3A5F'
const RULE = '#CBD5E1'
const HEAD = '#E8EEF5'
const ZEBRA = '#F8FAFC'

/** A rough width for 13px text when there is no canvas (tests, server). */
export const approxMeasure: Measure = (t, bold) => t.length * (bold ? 7.4 : 6.9)

let ctx: CanvasRenderingContext2D | null = null
function canvasMeasure(): Measure {
  if (typeof document === 'undefined') return approxMeasure
  ctx ??= document.createElement('canvas').getContext('2d')
  if (!ctx) return approxMeasure
  return (t, bold) => {
    ctx!.font = `${bold ? 600 : 400} ${SIZE}px ${FONT}`
    return ctx!.measureText(t).width
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function wrap(text: string, width: number, bold: boolean, m: Measure): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (!words.length) return ['']
  const out: string[] = []
  let line = ''
  for (const w of words) {
    const tryLine = line ? `${line} ${w}` : w
    if (m(tryLine, bold) <= width || !line) line = tryLine
    else { out.push(line); line = w }
  }
  out.push(line)
  return out
}

/** True when the Markdown has at least one table to draw. */
export const hasTable = (md: string) => parseMarkdown(md).some((b) => b.type === 'table')

export function tablesToSvg(markdown: string, opts: ImageOptions = {}): { svg: string; width: number; height: number } {
  const m = opts.measure ?? canvasMeasure()
  const blocks = parseMarkdown(markdown)
  const title = opts.title ?? titleOf(blocks, '')
  const parts: string[] = []
  let y = 20
  let width = 0
  const pending: { caption: string; t: Extract<(typeof blocks)[number], { type: 'table' }> }[] = []
  let caption = ''
  for (const b of blocks) {
    if (b.type === 'heading') caption = plain(b.text)
    if (b.type === 'table') { pending.push({ caption: caption && caption !== title ? caption : '', t: b }); caption = '' }
  }

  // Layout first, so every table and the title share one width.
  const laid = pending.map(({ caption, t }) => {
    const bold = (r: number) => r === 0
    const all = [t.header, ...t.rows].map((r) => r.map(plain))
    const colW = t.header.map((_, k) => {
      const longest = Math.max(...all.map((r, ri) => m(r[k] ?? '', bold(ri))))
      const longestWord = Math.max(...all.map((r, ri) => Math.max(0, ...(r[k] ?? '').split(/\s+/).map((w) => m(w, bold(ri))))))
      return Math.ceil(Math.max(MIN_COL, Math.min(MAX_COL, Math.max(longest, longestWord))) + PAD_X * 2)
    })
    const rows = all.map((r, ri) => {
      const cells = r.map((c, k) => wrap(c, colW[k] - PAD_X * 2, bold(ri), m))
      return { cells, h: Math.max(...cells.map((c) => c.length)) * LINE + PAD_Y * 2 }
    })
    const w = colW.reduce((a, x) => a + x, 0)
    return { caption, t, colW, rows, w }
  })
  width = Math.max(360, ...laid.map((l) => l.w), title ? m(title, true) * 1.45 : 0) + 40

  if (title) {
    parts.push(`<text x="20" y="${y + 18}" font-size="19" font-weight="700" fill="${NAVY}">${esc(title)}</text>`)
    y += 38
  }
  for (const l of laid) {
    if (l.caption) {
      parts.push(`<text x="20" y="${y + 14}" font-size="15" font-weight="600" fill="${NAVY}">${esc(l.caption)}</text>`)
      y += 26
    }
    const top = y
    l.rows.forEach((row, ri) => {
      let x = 20
      row.cells.forEach((lines, k) => {
        const raw = ri === 0 ? l.t.header[k] : l.t.rows[ri - 1][k] ?? ''
        const fill = ri === 0 ? HEAD : opts.tone?.(plain(raw), k, plain(l.t.header[k])) ?? (ri % 2 === 0 ? ZEBRA : '#FFFFFF')
        parts.push(`<rect x="${x}" y="${y}" width="${l.colW[k]}" height="${row.h}" fill="${fill}" stroke="${RULE}" stroke-width="1"/>`)
        const align: Align = l.t.align[k]
        const tx = align === 'center' ? x + l.colW[k] / 2 : align === 'right' ? x + l.colW[k] - PAD_X : x + PAD_X
        const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start'
        const boldCell = ri === 0 || parseInline(raw).every((r) => r.bold)
        lines.forEach((ln, li) => {
          parts.push(`<text x="${tx}" y="${y + PAD_Y + 13 + li * LINE}" text-anchor="${anchor}" font-size="${SIZE}"${boldCell ? ' font-weight="600"' : ''} fill="${ri === 0 ? NAVY : INK}">${esc(ln)}</text>`)
        })
        x += l.colW[k]
      })
      y += row.h
    })
    parts.push(`<rect x="20" y="${top}" width="${l.w}" height="${y - top}" fill="none" stroke="${RULE}" stroke-width="1.5"/>`)
    y += 22
  }
  if (opts.source) {
    parts.push(`<text x="${width - 20}" y="${y + 4}" text-anchor="end" font-size="10" fill="#94A3B8">Created with ${esc(opts.source)}</text>`)
    y += 16
  }
  const height = y + 8
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${esc(FONT)}"><rect width="100%" height="100%" fill="#FFFFFF"/>${parts.join('')}</svg>`
  return { svg, width, height }
}

/** Draws the SVG onto a canvas at 2x and returns a PNG Blob. Browser only. */
export async function svgToPng(svg: string, width: number, height: number, scale = 2): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Could not draw the image')); img.src = url })
    const c = document.createElement('canvas')
    c.width = Math.round(width * scale)
    c.height = Math.round(height * scale)
    const g = c.getContext('2d')!
    g.scale(scale, scale)
    g.drawImage(img, 0, 0)
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not make the PNG'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** RACI colours: a light tint per letter, so the matrix reads at a glance in a document. */
export const raciTone: Tone = (cell, col) => {
  const c = cell.toUpperCase().trim()
  if (col === 0 || !/^[RACI](\s*\/\s*[RACI])*$/.test(c)) return undefined
  if (c.includes('A')) return '#FDE7E9'
  if (c.includes('R')) return '#E3F4EA'
  if (c === 'C') return '#E6EEFB'
  if (c === 'I') return '#F4F1E6'
  return undefined
}
