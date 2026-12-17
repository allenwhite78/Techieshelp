import { resolveLinks } from './links'
import type { FrameworkNode, FrameworkRef } from './types'

/**
 * The framework tree as one HTML string (reference guides handoff §R0, page weight raised by C2 for R5).
 *
 * Rendered as React server components, a big tree (MITRE ATT&CK: 721 nodes) was sent twice: once as HTML and
 * again, larger, in the React payload that rebuilds it. As a string it's sent as HTML plus one escaped copy (single-quoted attributes, so the copy needs no extra
 * escaping), and
 * nothing in it needs React: it's <details> elements, plain links and the search box's DOM filter.
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

function node(r: FrameworkRef, n: FrameworkNode, depth: number): string {
  const level = r.levels[depth] ?? ''
  const h = depth === 0 ? 'h2' : depth === 1 ? 'h3' : 'h4'
  const links = resolveLinks(n.links)
  const src = (n.src ?? []).map((k) => r.sources[k]).filter((s): s is NonNullable<typeof s> => Boolean(s))
  const ext = (url: string, text: string) => `<a href='${esc(url)}' rel='noopener' target='_blank'>${esc(text)}</a>`
  const body: string[] = []
  if (n.good) body.push(`<p><b>What good looks like:</b> ${esc(n.good)}</p>`)
  for (const d of n.details ?? []) body.push(`<p><b>${esc(d.label)}:</b> ${esc(d.text)}</p>`)
  if (links.length) body.push(`<p class='fw-links'>On Techies Help: ${links.map((l) => `<a href='${esc(l.href)}'>${esc(l.title)}</a>`).join(', ')}</p>`)
  if (src.length || n.ownerUrl) {
    const parts = [...(n.ownerUrl ? [ext(n.ownerUrl, 'Read it on the owner’s site')] : []), ...src.map((s) => ext(s.url, s.title))]
    body.push(`<p class='fw-src muted small'>${parts.join(' · ')}</p>`)
  }
  body.push(`<p class='fw-anchor small'><a href='#${esc(n.id)}'>Link to this ${esc(level.toLowerCase() || 'item')}</a></p>`)
  if (n.children?.length) body.push(`<div class='fw-children'>${n.children.map((c) => node(r, c, depth + 1)).join('')}</div>`)
  return (
    `<details id='${esc(n.id)}' class='fw-node depth-${depth}' data-fw${depth === 0 ? ' open' : ''}>` +
    `<summary><${h} class='fw-title'>${n.code ? `<span class='fw-code mono'>${esc(n.code)}</span>` : ''}<span>${esc(n.name)}</span><span class='fw-level'>${esc(level)}</span></${h}>` +
    `<span class='fw-sum'>${esc(n.summary)}</span></summary>` +
    `<div class='fw-body'>${body.join('')}</div></details>`
  )
}

export const frameworkHtml = (r: FrameworkRef) => r.nodes.map((n) => node(r, n, 0)).join('')
