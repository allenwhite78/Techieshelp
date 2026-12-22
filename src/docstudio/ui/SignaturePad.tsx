'use client'
/**
 * Make a picture of a signature (handoff §7): draw it, type it in a handwriting font, or use a photo or scan. It's
 * a picture, not a certified electronic signature, and it stays in this tab: it's never saved with the project.
 */
import { useEffect, useRef, useState } from 'react'
import { cropStrokes, cssColor, thin, type MarkColor } from '../marks'

export type Signature = { ratio: number } & ({ kind: 'ink'; strokes: [number, number][][]; pen: number } | { kind: 'image'; image: { kind: 'png' | 'jpeg'; bytes: Uint8Array } })

const FONTS = [
  { family: 'TH Signature Apple', name: 'Homemade Apple' },
  { family: 'TH Signature Satisfy', name: 'Satisfy' },
  { family: 'TH Signature Graffitti', name: 'Calligraffitti' },
]
const W = 480, H = 170

async function png(c: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'))
  if (!blob) throw new Error('This browser couldn’t make the picture.')
  return new Uint8Array(await blob.arrayBuffer())
}

/** Cut away the empty border. Null when nothing is drawn. */
function trim(c: HTMLCanvasElement): HTMLCanvasElement | null {
  const g = c.getContext('2d')!
  const { data, width, height } = g.getImageData(0, 0, c.width, c.height)
  let x0 = width, y0 = height, x1 = -1, y1 = -1
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x1 < 0) return null
  const out = document.createElement('canvas')
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1
  out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

export default function SignaturePad({ color, onUse }: { color: MarkColor; onUse: (s: Signature) => void }) {
  const [mode, setMode] = useState<'draw' | 'type' | 'picture'>('draw')
  const [strokes, setStrokes] = useState<[number, number][][]>([])
  const drawing = useRef(false)
  const pad = useRef<SVGSVGElement>(null)
  const [name, setName] = useState('')
  const [font, setFont] = useState(0)
  const [clear, setClear] = useState(true)
  const [pic, setPic] = useState<{ canvas: HTMLCanvasElement; url: string } | null>(null)
  const [source, setSource] = useState<File | null>(null)
  const [error, setError] = useState('')

  const at = (e: React.PointerEvent): [number, number] => { const r = pad.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] }
  const start = (e: React.PointerEvent) => { if (e.button !== 0) return; e.preventDefault(); pad.current!.setPointerCapture(e.pointerId); drawing.current = true; const p = at(e); setStrokes((s) => [...s, [p]]) }
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const p = at(e); setStrokes((s) => [...s.slice(0, -1), [...s[s.length - 1], p]]) }

  // A photo of a signature on paper: make the paper see-through, so it doesn't cover the line it's signed on.
  useEffect(() => {
    if (!source) return
    let on = true
    void (async () => {
      try {
        const bmp = await createImageBitmap(source)
        const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
        const g = c.getContext('2d')!
        g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close()
        if (clear) {
          const im = g.getImageData(0, 0, c.width, c.height)
          for (let i = 0; i < im.data.length; i += 4) {
            const light = 0.299 * im.data[i] + 0.587 * im.data[i + 1] + 0.114 * im.data[i + 2]
            // Fully clear above 200, fully kept below 130, blended between, so thin lines keep soft edges.
            im.data[i + 3] = Math.round(im.data[i + 3] * Math.max(0, Math.min(1, (200 - light) / 70)))
          }
          g.putImageData(im, 0, 0)
        }
        const t = trim(c)
        if (!on) return
        if (!t) { setPic(null); setError('Nothing is left once the background is removed. Untick “Remove the paper background”, or use a darker pen.'); return }
        setError(''); setPic({ canvas: t, url: t.toDataURL('image/png') })
      } catch { if (on) { setPic(null); setError('That picture couldn’t be read. Use a PNG, JPEG or WebP.') } }
    })()
    return () => { on = false }
  }, [source, clear])

  const use = async () => {
    setError('')
    try {
      if (mode === 'draw') {
        const c = cropStrokes(strokes.map((s) => thin(s, 1.5)))
        if (!c) { setError('Draw your signature in the box first.'); return }
        const ys = strokes.flat().map((p) => p[1]), xs = strokes.flat().map((p) => p[0])
        const height = Math.max(Math.max(...ys) - Math.min(...ys), (Math.max(...xs) - Math.min(...xs)) * 0.1)
        onUse({ kind: 'ink', strokes: c.strokes, ratio: c.ratio, pen: 3.2 / height })
      } else if (mode === 'type') {
        if (!name.trim()) { setError('Type your name first.'); return }
        const f = `120px "${FONTS[font].family}"`
        await document.fonts.load(f, name)
        const c = document.createElement('canvas')
        const g = c.getContext('2d')!
        g.font = f
        c.width = Math.ceil(g.measureText(name).width) + 240; c.height = 420
        g.font = f; g.fillStyle = cssColor(color); g.textBaseline = 'middle'
        g.fillText(name, 120, 210)
        const t = trim(c)
        if (!t) { setError('That name couldn’t be drawn in this style. Try another.'); return }
        onUse({ kind: 'image', image: { kind: 'png', bytes: await png(t) }, ratio: t.height / t.width })
      } else {
        if (!pic) { setError('Choose a picture first.'); return }
        onUse({ kind: 'image', image: { kind: 'png', bytes: await png(pic.canvas) }, ratio: pic.canvas.height / pic.canvas.width })
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'That didn’t work.') }
  }

  return (
    <div className="dm-sign">
      <fieldset className="dm-modes">
        <legend>Make it by</legend>
        {(['draw', 'type', 'picture'] as const).map((m) => <label key={m} className="dr-inline"><input type="radio" name="dm-sign-mode" checked={mode === m} onChange={() => { setMode(m); setError('') }} /> {m === 'draw' ? 'Drawing' : m === 'type' ? 'Typing' : 'A photo or scan'}</label>)}
      </fieldset>
      {mode === 'draw' && <>
        <svg ref={pad} className="dm-pad" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Signature box: draw with a mouse, pen or finger. To sign without drawing, choose Typing." onPointerDown={start} onPointerMove={move} onPointerUp={() => { drawing.current = false }} onPointerCancel={() => { drawing.current = false }}>
          <line x1="24" x2={W - 24} y1={H * 0.74} y2={H * 0.74} stroke="#bbb" strokeDasharray="4 4" />
          {strokes.map((s, i) => <polyline key={i} points={(s.length === 1 ? [s[0], s[0]] : s).map((p) => p.join(',')).join(' ')} fill="none" stroke={cssColor(color)} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />)}
        </svg>
        <p><button type="button" className="linkish small" disabled={!strokes.length} onClick={() => setStrokes([])}>Clear the box</button></p>
      </>}
      {mode === 'type' && <>
        <label className="ds-field">Your name <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <fieldset className="dm-fonts">
          <legend className="sr-only">Style</legend>
          {FONTS.map((f, i) => <label key={f.family} className={font === i ? 'on' : ''}><input type="radio" name="dm-sign-font" checked={font === i} onChange={() => setFont(i)} /><span className="sr-only">{f.name}</span><span aria-hidden="true" style={{ fontFamily: `"${f.family}"`, color: cssColor(color) }}>{name.trim() || 'Your name'}</span></label>)}
        </fieldset>
      </>}
      {mode === 'picture' && <>
        <label className="btn ghost sm dr-file">Choose a picture<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) setSource(f); e.target.value = '' }} /></label>
        <label className="dr-inline"><input type="checkbox" checked={clear} onChange={(e) => setClear(e.target.checked)} /> Remove the paper background</label>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic && <img className="dm-pic" src={pic.url} alt="Your signature, ready to place" />}
      </>}
      {error && <p className="dr-error small" role="alert">{error}</p>}
      <button type="button" className="btn primary sm" onClick={() => void use()}>Use this signature</button>
    </div>
  )
}
