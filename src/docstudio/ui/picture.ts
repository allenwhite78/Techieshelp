'use client'
/**
 * Pictures on a canvas (handoff §8): draw marks into the pixels, crop, resize and convert. Everything is redrawn from
 * pixels, so the new file has none of the old one's metadata and nothing left under a redaction box.
 */
import { arrowHead, CALLOUT_PAD, cssColor, LINE, onColor, strokeOf, textExtent, type Mark } from '../marks'
import { WASH, type Metrics } from './MarkLayer'

/** The width marks are measured in on any picture, so they look the same on a phone shot and a 4K one. */
export const UNITS = 1000
export type Format = 'png' | 'jpeg' | 'webp'

/** The picture as people see it: turned the right way up when a camera recorded a rotation. */
export const openImage = (bytes: Uint8Array, type: string) => createImageBitmap(new Blob([bytes.slice()], { type: `image/${type}` }))

export async function encode(c: HTMLCanvasElement, format: Format, quality = 0.9): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, `image/${format}`, quality))
  if (!blob) throw new Error('This picture couldn’t be saved. It may be too large for this browser.')
  // Browsers that can't write a format quietly hand back a PNG instead.
  if (blob.type !== `image/${format}`) throw new Error(`This browser can’t write ${format === 'webp' ? 'WebP' : format.toUpperCase()} files. Choose another format.`)
  return new Uint8Array(await blob.arrayBuffer())
}

export function canvasOf(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  const g = c.getContext('2d')
  if (!g) throw new Error('This browser couldn’t open the picture for drawing. Close some tabs and try again.')
  return { c, g }
}

/** A picture with its marks drawn in and its crop applied, at full size or no wider than `maxWidth`. */
export function drawPicture(bmp: ImageBitmap, marks: Mark[], metrics: Metrics, o: { maxWidth?: number; background?: string } = {}): HTMLCanvasElement {
  const crop = marks.find((m) => m.kind === 'crop')
  const W = bmp.width, H = bmp.height
  const { c: full, g } = canvasOf(W, H)
  if (o.background) { g.fillStyle = o.background; g.fillRect(0, 0, W, H) }
  g.drawImage(bmp, 0, 0)
  const k = W / UNITS, vh = H / k
  g.save()
  g.scale(k, k)
  for (const m of marks) drawMark(g, m, UNITS, vh, metrics)
  g.restore()
  // Redaction boxes go last and to whole pixels, so no edge of what's underneath shows through.
  g.fillStyle = '#000'
  for (const m of marks) if (m.kind === 'redact') { const x = Math.floor(m.x * W), y = Math.floor(m.y * H); g.fillRect(x, y, Math.ceil((m.x + m.w) * W) - x, Math.ceil((m.y + m.h) * H) - y) }
  const r = crop ? { x: Math.round(crop.x * W), y: Math.round(crop.y * H), w: Math.max(1, Math.round(crop.w * W)), h: Math.max(1, Math.round(crop.h * H)) } : { x: 0, y: 0, w: W, h: H }
  const s = o.maxWidth && r.w > o.maxWidth ? o.maxWidth / r.w : 1
  if (!crop && s === 1) return full
  const { c, g: g2 } = canvasOf(r.w * s, r.h * s)
  g2.imageSmoothingQuality = 'high'
  g2.drawImage(full, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height)
  return c
}

const FONT = 'Helvetica, Arial, sans-serif'
/** One mark, in the same units and shapes as MarkLayer draws on screen. */
function drawMark(g: CanvasRenderingContext2D, m: Mark, vw: number, vh: number, metrics: Metrics) {
  const x = m.x * vw, y = m.y * vh, w = m.w * vw, h = m.h * vh, s = strokeOf(vw)
  g.save()
  g.strokeStyle = g.fillStyle = cssColor(m.color)
  g.lineWidth = s; g.lineCap = 'round'; g.lineJoin = 'round'
  const text = (t: string, size: number, tx: number, ty: number) => { g.font = `${size}px ${FONT}`; t.split(/\r?\n/).forEach((l, i) => g.fillText(l.replace(/\t/g, '    '), tx, ty + size * i * LINE)) }
  if (m.kind === 'text') text(m.text, m.size, x, y + m.size * 0.95)
  else if (m.kind === 'highlight') { g.globalAlpha = WASH; g.fillRect(x, y, w, h) }
  else if (m.kind === 'box') g.strokeRect(x, y, w, h)
  else if (m.kind === 'arrow') {
    const [a, b] = arrowHead(x, y, x + w, y + h, s)
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(...a); g.lineTo(x + w, y + h); g.lineTo(...b); g.stroke()
  } else if (m.kind === 'step') {
    g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#fff'; g.lineWidth = w * 0.06; g.stroke()
    g.fillStyle = onColor(m.color); g.textAlign = 'center'; g.font = `bold ${w * (m.n > 9 ? 0.46 : 0.54)}px ${FONT}`
    g.fillText(String(m.n), x + w / 2, y + h / 2 + w * 0.19)
  } else if (m.kind === 'callout') {
    const e = textExtent(metrics.regular, m.text || ' ', m.size), p = m.size * CALLOUT_PAD
    g.beginPath(); g.roundRect(x, y, e.w + 2 * p, e.h + 2 * p, m.size * 0.3); g.fill()
    g.fillStyle = onColor(m.color); text(m.text, m.size, x + p, y + p + m.size * 0.92)
  }
  g.restore()
}

/** The size a picture ends up at: a percentage, or a longest side it mustn't go over (never enlarged). */
export function targetSize(w: number, h: number, o: { kind: 'none' } | { kind: 'percent'; value: number } | { kind: 'longest'; value: number }) {
  const k = o.kind === 'percent' ? Math.min(100, Math.max(1, o.value)) / 100 : o.kind === 'longest' ? Math.min(1, Math.max(16, o.value) / Math.max(w, h)) : 1
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }
}
