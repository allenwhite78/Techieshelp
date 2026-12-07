import type { Edge, Node } from '../types'

/** Lifelines spread evenly across the canvas. */
export function lifelines(parts: { id: string; label: string }[], canvasW: number, opts: { y?: number; w?: number; h?: number } = {}): Node[] {
  const w = opts.w ?? 170, h = opts.h ?? 56, y = opts.y ?? 24
  const gap = (canvasW - 80) / parts.length
  return parts.map((p, i) => ({ id: p.id, kind: 'seq:lifeline', label: p.label, x: Math.round(40 + gap * i + (gap - w) / 2), y, w, h }))
}

/** Messages top to bottom, `step` apart, starting at `y0`. Replies are dashed. All start hidden and appear with `draw`. */
export function messages(list: [id: string, from: string, to: string, text: string, reply?: boolean][], opts: { y0?: number; step?: number } = {}): Edge[] {
  const y0 = opts.y0 ?? 130, step = opts.step ?? 48
  return list.map(([id, from, to, text, reply], i) => ({ id, from, to, text, kind: reply ? 'seq:reply' : 'seq:message', y: y0 + i * step, hidden: true }))
}
