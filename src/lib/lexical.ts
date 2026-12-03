import { slugify } from './slug'

type N = { type?: string; tag?: string; text?: string; children?: N[]; root?: N }

export const nodeText = (n: N): string => (n.text ?? '') + (n.children ?? []).map(nodeText).join('')

/** h2/h3 headings for a table of contents. */
export function extractToc(doc: unknown): { id: string; text: string; level: number }[] {
  const root = (doc as { root?: N } | null)?.root
  if (!root) return []
  return (root.children ?? [])
    .filter((n) => n.type === 'heading' && (n.tag === 'h2' || n.tag === 'h3'))
    .map((n) => {
      const text = nodeText(n)
      return { id: slugify(text), text, level: n.tag === 'h3' ? 3 : 2 }
    })
}
