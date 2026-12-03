// Tiny helpers to build Lexical rich-text JSON for seed content.
const text = (t: string, format = 0) => ({ type: 'text', text: t, format, detail: 0, mode: 'normal', style: '', version: 1 })
const base = { direction: 'ltr', format: '', indent: 0, version: 1 }

export const p = (...parts: (string | { b: string })[]) => ({
  type: 'paragraph',
  ...base,
  textFormat: 0,
  children: parts.map((x) => (typeof x === 'string' ? text(x) : text(x.b, 1))),
})
export const h = (tag: 'h2' | 'h3', t: string) => ({ type: 'heading', tag, ...base, children: [text(t)] })
export const ul = (...items: string[]) => ({
  type: 'list',
  listType: 'bullet',
  start: 1,
  tag: 'ul',
  ...base,
  children: items.map((it, i) => ({ type: 'listitem', value: i + 1, ...base, children: [text(it)] })),
})
let n = 0
export const block = (blockType: string, fields: Record<string, unknown>) => ({
  type: 'block',
  format: '',
  version: 2,
  fields: { id: `seed${++n}${Date.now().toString(36)}`, blockName: '', blockType, ...fields },
})
export const doc = (...children: unknown[]) => ({ root: { type: 'root', ...base, children } })
