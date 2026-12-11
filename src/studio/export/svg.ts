/**
 * A view (or a selection) as a standalone SVG for exports (decision-studio-exports.md). It's the same drawing as
 * the canvas (renderView), with:
 * - a white background unless transparent is asked for;
 * - the house source line, "Techies Help · techieshelp.com", under the diagram (default on);
 * - vendor icons embedded as data URIs, so the file stands alone and can be drawn to a canvas. The icon files go
 *   in byte for byte, so nothing about an icon changes (vendor terms).
 */
import { iconHref } from '../cloud'
import type { StudioProject, StudioView } from '../model'
import { renderView, viewBounds } from '../render'

export const SOURCE_LINE = 'Techies Help · techieshelp.com'
const SOURCE_H = 26

export type SvgExportOptions = {
  /** Only these elements (and lines between them). Empty or missing: the whole view. */
  selection?: string[]
  transparent?: boolean
  /** The source line under the diagram. Default on. */
  source?: boolean
  /** Reads an icon's bytes as SVG text; defaults to fetch() in the browser. Tests pass a file reader. */
  loadIcon?: (href: string) => Promise<string>
}

export type SvgExport = { svg: string; width: number; height: number }

/** The view limited to a selection: those nodes, and only the lines whose both ends are selected. */
export function selectView(p: StudioProject, viewId: string, selection?: string[]): StudioView {
  const v = p.views.find((x) => x.id === viewId) ?? p.views[0]!
  if (!selection?.length) return v
  const keep = new Set(selection)
  const rels = new Map(p.relationships.map((r) => [r.id, r]))
  return {
    ...v,
    nodes: v.nodes.filter((n) => keep.has(n.element)),
    edges: v.edges.filter((e) => { const r = rels.get(e.relationship); return r && keep.has(r.source) && keep.has(r.target) }),
  }
}

const b64 = (s: string) => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64'))
const browserLoad = async (href: string) => { const r = await fetch(href); if (!r.ok) throw new Error(`Icon ${href}: ${r.status}`); return r.text() }

/** Swap each local icon link for the icon itself. Only our own /icons/<vendor>/studio/ files are ever fetched. */
export async function inlineIcons(svg: string, load: (href: string) => Promise<string> = browserLoad): Promise<string> {
  const hrefs = [...new Set([...svg.matchAll(/href="(\/icons\/(aws|azure)\/studio\/[a-z0-9-]+\.svg)"/g)].map((m) => m[1]!))]
  const data = new Map<string, string>()
  await Promise.all(hrefs.map(async (h) => {
    const [, vendor, key] = /^\/icons\/(aws|azure)\/studio\/([a-z0-9-]+)\.svg$/.exec(h)!
    if (iconHref(vendor as 'aws' | 'azure', key!) !== h) return
    data.set(h, `data:image/svg+xml;base64,${b64(await load(h))}`)
  }))
  return svg.replace(/href="(\/icons\/(?:aws|azure)\/studio\/[a-z0-9-]+\.svg)"/g, (whole, h: string) => (data.has(h) ? `href="${data.get(h)}"` : whole))
}

export async function exportSvg(p: StudioProject, viewId: string, o: SvgExportOptions = {}): Promise<SvgExport> {
  const view = selectView(p, viewId, o.selection)
  const proj = { ...p, views: p.views.map((v) => (v.id === view.id ? view : v)) }
  const b = viewBounds(view, 24)
  const source = o.source !== false
  const width = Math.max(120, Math.round(b.w))
  const height = Math.max(80, Math.round(b.h)) + (source ? SOURCE_H : 0)
  const inner = renderView(proj, view.id, { bounds: { x: b.x, y: b.y, w: width, h: height } })
  // Size the root for a fixed-size file, and put the background first.
  let svg = inner.replace(/^<svg /, `<svg width="${width}" height="${height}" `)
  const bg = o.transparent ? '' : `<rect x="${b.x}" y="${b.y}" width="${width}" height="${height}" fill="#FFFFFF"/>`
  const foot = source
    ? `<text x="${b.x + 12}" y="${b.y + height - 9}" font-size="11" fill="#64748B">${SOURCE_LINE}</text>`
    : ''
  svg = svg.replace(/(<svg [^>]*>)/, `$1${bg}`).replace(/<\/svg>\s*$/, `${foot}</svg>`)
  svg = await inlineIcons(svg, o.loadIcon)
  // Older editors (Visio, Inkscape 0.x) only read xlink:href on images.
  svg = svg.replace(/^<svg /, '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ').replace(/<image href="([^"]+)"/g, '<image href="$1" xlink:href="$1"')
  return { svg: svg.startsWith('<?xml') ? svg : `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`, width, height }
}

/** A file name stem from the project and view names. */
export const exportStem = (p: StudioProject, viewName?: string) =>
  [p.name, viewName].filter(Boolean).join(' ').replace(/[^\w\- ]+/g, ' ').trim().replace(/[\s-]+/g, '-').slice(0, 80) || 'diagram'
