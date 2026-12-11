import { describe, expect, it } from 'vitest'
import { headingIds, splitByH2 } from './lexical'

const t = (text: string) => ({ type: 'text', text })
const h = (tag: string, text: string) => ({ type: 'heading', tag, children: [t(text)] })
const p = (text: string) => ({ type: 'paragraph', children: [t(text)] })

describe('splitByH2 (explainer panels)', () => {
  const doc = { root: { type: 'root', children: [p('intro'), h('h2', 'Why'), p('a'), h('h3', 'Detail'), h('h2', 'How'), p('b'), h('h2', 'Why')] } }
  it('puts the intro first and starts a panel at each H2', () => {
    const { intro, panels } = splitByH2(doc)
    expect((intro as typeof doc).root.children).toHaveLength(1)
    expect(panels.map((x) => (x as typeof doc).root.children.length)).toEqual([3, 2, 1])
  })
  it('shares nodes, so whole-document heading ids still apply (duplicates included)', () => {
    const ids = headingIds(doc)
    const { panels } = splitByH2(doc)
    const last = (panels[2] as typeof doc).root.children[0]
    expect(ids.get(last as never)).toBe('why-2')
  })
  it('copes with no H2 and an empty document', () => {
    expect(splitByH2({ root: { children: [p('x')] } }).panels).toEqual([])
    expect(splitByH2(null)).toEqual({ intro: null, panels: [] })
  })
})
