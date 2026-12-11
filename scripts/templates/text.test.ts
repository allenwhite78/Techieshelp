import { describe, expect, it } from 'vitest'
import { howTo, toConfluenceHtml, toMarkdown } from '../../templates/build/text'
import type { WordTemplate } from '../../templates/build/word'

const t: WordTemplate = {
  slug: 'demo',
  name: 'Demo',
  format: 'word',
  category: 'architecture',
  version: '1.0',
  summary: 'x',
  cover: { label: 'L', title: '[Solution name]', subtitle: 'Demo document', fields: [['Owner', '[Name]']] },
  howToUse: ['Replace each grey prompt by clicking it and typing. Write for a stressed reader.', 'Replace each grey prompt by clicking it and typing, and link to documents rather than copying them.', 'Delete the italic guidance notes when you’re done (Home → Select → Select Text with Similar Formatting).', 'Keep it short.'],
  sections: [
    { title: 'Context', blocks: [{ guidance: 'Say why.' }, { prompt: '[Describe it.]' }, { table: { columns: ['A', 'B|C'], rows: [['[x]', 'y']] } }], subsections: [{ title: 'Scope', blocks: [{ bullets: ['[One]', 'Two <b>'] }, { warning: 'Careful' }] }] },
  ],
}

describe('how-to lines outside Word', () => {
  it('drops Word UI steps and keeps the advice', () => {
    expect(howTo(t)).toEqual(['Write for a stressed reader.', 'Link to documents rather than copying them.', 'Keep it short.', 'Replace every [bracketed prompt] and delete the guidance notes when you’re done.'])
  })
})

describe('Markdown', () => {
  const md = toMarkdown(t)
  it('numbers headings like the Word file', () => {
    expect(md).toContain('## 1. Context')
    expect(md).toContain('### 1.1 Scope')
  })
  it('keeps prompts literal and escapes table pipes and HTML', () => {
    expect(md).toContain('*[Describe it.]*')
    expect(md).toContain('| A | B\\|C |')
    expect(md).toContain('- Two \\<b\\>')
    expect(md).toContain('> **Warning:** Careful')
  })
  it('ends with the licence credit', () => {
    expect(md.trim().split('\n').at(-1)).toMatch(/CC BY 4\.0/)
  })
})

describe('Confluence HTML', () => {
  const html = toConfluenceHtml(t)
  it('escapes text and keeps the structure', () => {
    expect(html).toContain('<h2>1. Context</h2>')
    expect(html).toContain('<h3>1.1 Scope</h3>')
    expect(html).toContain('Two &lt;b&gt;')
    expect(html).not.toContain('<b>')
  })
  it('makes no network requests', () => {
    expect(html).not.toMatch(/\b(src|href)="https?:/)
    expect(html).not.toMatch(/@import|url\(/)
  })
})
