/** Rough word count of a Lexical JSON document. */
export function lexicalWordCount(node: unknown): number {
  if (!node || typeof node !== 'object') return 0
  const n = node as { text?: string; children?: unknown[]; root?: unknown; fields?: { code?: string; body?: string } }
  let count = 0
  if (typeof n.text === 'string') count += n.text.split(/\s+/).filter(Boolean).length
  if (n.fields?.body) count += n.fields.body.split(/\s+/).filter(Boolean).length
  if (n.root) count += lexicalWordCount(n.root)
  if (Array.isArray(n.children)) for (const c of n.children) count += lexicalWordCount(c)
  return count
}
