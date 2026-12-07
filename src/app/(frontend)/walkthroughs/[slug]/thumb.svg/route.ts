import { frameSvg, THEMES } from '@/walkthroughs/render'
import { getScene } from '@/walkthroughs/scenes'
import { finalFrame } from '@/walkthroughs/state'

/** A still of one step, for cards and previews: /walkthroughs/<slug>/thumb.svg?step=3&theme=light */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const scene = getScene((await params).slug)
  if (!scene) return new Response('Not found', { status: 404 })
  const u = new URL(req.url)
  const n = Math.min(scene.steps.length, Math.max(1, Number(u.searchParams.get('step')) || scene.steps.length)) - 1
  const th = u.searchParams.get('theme') === 'light' ? THEMES.light : THEMES.dark
  const svg = frameSvg(scene, finalFrame(scene, n, false), th, 't-')
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } })
}
