import { slugify } from './slug'

type N = { type?: string; tag?: string; text?: string; children?: N[]; root?: N }

export const nodeText = (n: N): string => (n.text ?? '') + (n.children ?? []).map(nodeText).join('')

/** Ids used by page sections around rich text, so headings inside it never collide with them. */
export const RESERVED_IDS = ['main', 'in-short', 'key-points', 'tldr', 'faqs', 'what-it-does', 'how-to-use', 'the-guide', 'transcript', 'try', 'reading', 'more', 'sources']

/**
 * Stable, unique ids for every h2–h4 in a document, in order: the slug of the heading text, with -2, -3 …
 * added for repeats. Deterministic, so the same content always gets the same anchors.
 */
export function headingIds(doc: unknown): Map<N, string> {
  const root = (doc as { root?: N } | null)?.root
  const out = new Map<N, string>()
  const seen = new Map<string, number>(RESERVED_IDS.map((id) => [id, 1]))
  const visit = (n: N) => {
    if (n.type === 'heading' && (n.tag === 'h2' || n.tag === 'h3' || n.tag === 'h4')) {
      const base = slugify(nodeText(n)) || 'section'
      const k = (seen.get(base) ?? 0) + 1
      seen.set(base, k)
      out.set(n, k === 1 ? base : `${base}-${k}`)
    }
    ;(n.children ?? []).forEach(visit)
  }
  if (root) visit(root)
  return out
}

/** h2/h3 headings for a table of contents (same ids as the rendered headings). */
export function extractToc(doc: unknown): { id: string; text: string; level: number }[] {
  const root = (doc as { root?: N } | null)?.root
  if (!root) return []
  const ids = headingIds(doc)
  return (root.children ?? [])
    .filter((n) => n.type === 'heading' && (n.tag === 'h2' || n.tag === 'h3'))
    .map((n) => ({ id: ids.get(n) ?? slugify(nodeText(n)), text: nodeText(n), level: n.tag === 'h3' ? 3 : 2 }))
}

/**
 * Explainer layout: the content before the first H2, then one part per H2 (the heading and everything up to the
 * next H2). Each part is a document of its own that shares the original nodes, so heading ids from
 * headingIds(whole document) still apply.
 */
export function splitByH2(doc: unknown): { intro: unknown | null; panels: unknown[] } {
  const root = (doc as { root?: N } | null)?.root
  if (!root) return { intro: null, panels: [] }
  const wrap = (children: N[]) => ({ root: { ...root, children } })
  const groups: N[][] = [[]]
  for (const n of root.children ?? []) {
    if (n.type === 'heading' && n.tag === 'h2') groups.push([n])
    else groups[groups.length - 1]!.push(n)
  }
  const [intro, ...panels] = groups
  return { intro: intro!.length ? wrap(intro!) : null, panels: panels.map(wrap) }
}
