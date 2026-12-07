/**
 * Browser-only export. Loaded on demand from the player. Every frame is composed the same way:
 * the diagram on top, a caption band underneath and a small techieshelp.com watermark.
 */
import { frameOps, frameSvg as svgOf, type Theme } from './render'
import { finalFrame, frameAt, stateAfter, stepDuration } from './state'
import type { Scene } from './types'

export const OUT = { w: 1920, h: 1080, band: 200 }

export function svgImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Couldn’t draw the diagram'))
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w
    if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w } else cur = t
  }
  if (cur) lines.push(cur)
  return lines
}

/** Draw one frame onto a 1920×1080 canvas context. */
export function compose(ctx: CanvasRenderingContext2D, img: CanvasImageSource, scene: Scene, step: number, th: Theme) {
  const { w, h, band } = OUT
  ctx.fillStyle = th.paper
  ctx.fillRect(0, 0, w, h)
  const area = { w: w - 80, h: h - band - 40 }
  const scale = Math.min(area.w / scene.canvas.w, area.h / scene.canvas.h)
  const dw = scene.canvas.w * scale, dh = scene.canvas.h * scale
  ctx.drawImage(img, (w - dw) / 2, 20 + (area.h - dh) / 2, dw, dh)
  // Caption band
  ctx.fillStyle = th.panel
  ctx.fillRect(0, h - band, w, band)
  ctx.fillStyle = th.accents.cyan
  ctx.fillRect(0, h - band, w, 4)
  const s = scene.steps[step]
  const font = "'Geist', 'Segoe UI', Arial, sans-serif"
  ctx.fillStyle = th.muted
  ctx.font = `600 24px ${font}`
  ctx.fillText(`${step + 1} / ${scene.steps.length}`, 60, h - band + 52)
  ctx.fillStyle = th.text
  ctx.font = `700 34px ${font}`
  ctx.fillText(s.title, 160, h - band + 54)
  ctx.font = `400 26px ${font}`
  ctx.fillStyle = th.text
  wrapText(ctx, s.caption, w - 220).slice(0, 3).forEach((line, i) => ctx.fillText(line, 160, h - band + 96 + i * 34))
  ctx.font = `600 20px ${font}`
  ctx.fillStyle = th.muted
  ctx.textAlign = 'right'
  ctx.fillText('techieshelp.com', w - 40, h - band - 16)
  ctx.textAlign = 'left'
}

export async function renderPng(svg: string, scene: Scene, th: Theme, step: number): Promise<Blob> {
  const img = await svgImage(svg)
  const canvas = document.createElement('canvas')
  canvas.width = OUT.w
  canvas.height = OUT.h
  compose(canvas.getContext('2d')!, img, scene, step, th)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG failed'))), 'image/png'))
}

// ---------- Video and GIF ----------


export type Progress = (done: number) => void
type FrameFn = (draw: boolean) => Promise<void>

/**
 * Walk every frame of the walkthrough at `fps`, drawing to `ctx` only when the picture changes.
 * `emit` gets how long (in frames) each distinct picture is held.
 */
async function walk(scene: Scene, th: Theme, fps: number, ctx: CanvasRenderingContext2D, opts: { reduced?: boolean; signal?: AbortSignal; onProgress?: Progress }, emit: (frames: number, redraw: FrameFn) => Promise<void>) {
  const steps = scene.steps.map((s) => Math.ceil((stepDuration(s) / 1000) * fps))
  const total = steps.reduce((a, b) => a + b, 0)
  let done = 0
  let lastKey = ''
  let held = 0
  let pending: FrameFn | null = null
  for (let n = 0; n < scene.steps.length; n++) {
    const prev = stateAfter(scene, n - 1)
    for (let i = 0; i < steps[n]; i++) {
      if (opts.signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
      const f = opts.reduced ? finalFrame(scene, n, true) : frameAt(scene, n, (i / fps) * 1000, { prev })
      const key = `${n}|${JSON.stringify(frameOps(scene, f, th, 'v-'))}`
      if (key !== lastKey) {
        if (pending) await emit(held, pending)
        lastKey = key
        held = 0
        pending = async (draw) => { if (draw) compose(ctx, await svgImage(svgOf(scene, f, th, 'v-')), scene, n, th) }
      }
      held++
      done++
      if (done % 15 === 0) { opts.onProgress?.(done / total); await new Promise((r) => setTimeout(r, 0)) }
    }
  }
  if (pending) await emit(held, pending)
  opts.onProgress?.(1)
}

/** MP4 (H.264, or VP9 where H.264 isn't available) at 1920×1080, 30 fps, encoded in the browser with WebCodecs. */
export async function renderMp4(scene: Scene, th: Theme, opts: { reduced?: boolean; signal?: AbortSignal; onProgress?: Progress } = {}): Promise<Blob> {
  if (typeof VideoEncoder === 'undefined') throw new Error('This browser can’t encode video. Try Chrome, Edge or Safari, or export a GIF.')
  const mb = await import('mediabunny')
  const codec = (await mb.canEncodeVideo('avc', { width: OUT.w, height: OUT.h })) ? 'avc' : (await mb.canEncodeVideo('vp9', { width: OUT.w, height: OUT.h })) ? 'vp9' : null
  if (!codec) throw new Error('This browser can’t encode H.264 or VP9 video. Try exporting a GIF.')
  const canvas = document.createElement('canvas')
  canvas.width = OUT.w
  canvas.height = OUT.h
  const ctx = canvas.getContext('2d')!
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new mb.BufferTarget() })
  const source = new mb.CanvasSource(canvas, { codec, bitrate: mb.QUALITY_HIGH, keyFrameInterval: 2 })
  const fps = 30
  output.addVideoTrack(source, { frameRate: fps })
  await output.start()
  let frame = 0
  try {
    await walk(scene, th, fps, ctx, opts, async (held, redraw) => {
      await redraw(true)
      // A picture that doesn't change is one long frame (variable frame rate), which keeps encoding quick.
      await source.add(frame / fps, held / fps)
      frame += held
    })
    await output.finalize()
  } catch (e) {
    await output.cancel().catch(() => {})
    throw e
  }
  return new Blob([output.target.buffer!], { type: 'video/mp4' })
}

/** GIF at 960 px wide and 15 fps. Pictures that don't change are held rather than repeated, which keeps files small. */
export async function renderGif(scene: Scene, th: Theme, opts: { reduced?: boolean; signal?: AbortSignal; onProgress?: Progress } = {}): Promise<Blob> {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc')
  const big = document.createElement('canvas')
  big.width = OUT.w
  big.height = OUT.h
  const bctx = big.getContext('2d')!
  const W = 960, H = 540
  const small = document.createElement('canvas')
  small.width = W
  small.height = H
  const sctx = small.getContext('2d', { willReadFrequently: true })!
  // One palette for the whole film, from the busiest picture (the last step), so colours don't flicker.
  compose(bctx, await svgImage(svgOf(scene, finalFrame(scene, scene.steps.length - 1, false), th, 'v-')), scene, scene.steps.length - 1, th)
  sctx.drawImage(big, 0, 0, W, H)
  const palette = quantize(sctx.getImageData(0, 0, W, H).data, 256)
  const gif = GIFEncoder()
  const fps = 15
  await walk(scene, th, fps, bctx, opts, async (held, redraw) => {
    await redraw(true)
    sctx.drawImage(big, 0, 0, W, H)
    const index = applyPalette(sctx.getImageData(0, 0, W, H).data, palette)
    gif.writeFrame(index, W, H, { palette, delay: Math.round((held * 1000) / fps) })
  })
  gif.finish()
  return new Blob([gif.bytes()], { type: 'image/gif' })
}
