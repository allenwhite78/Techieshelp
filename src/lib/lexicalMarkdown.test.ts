import { describe, expect, it } from 'vitest'
import { lexicalToMarkdown } from './lexicalMarkdown'

const t = (text: string, format = 0) => ({ type: 'text', text, format })
const doc = {
  root: {
    children: [
      { type: 'heading', tag: 'h2', children: [t('Why it matters')] },
      { type: 'paragraph', children: [t('Use '), t('nslookup', 16), t(' and '), { type: 'link', fields: { linkType: 'custom', url: '/apps/dns' }, children: [t('the tool')] }, t('.')] },
      { type: 'list', listType: 'number', children: [{ type: 'listitem', children: [t('One', 1)] }, { type: 'listitem', children: [t('Two')] }] },
      { type: 'table', children: [{ type: 'tablerow', children: [{ type: 'tablecell', children: [{ type: 'paragraph', children: [t('Port')] }] }, { type: 'tablecell', children: [{ type: 'paragraph', children: [t('Use')] }] }] }, { type: 'tablerow', children: [{ type: 'tablecell', children: [{ type: 'paragraph', children: [t('53')] }] }, { type: 'tablecell', children: [{ type: 'paragraph', children: [t('DNS')] }] }] }] },
      { type: 'block', fields: { blockType: 'code', language: 'bash', code: 'dig example.com' } },
      { type: 'block', fields: { blockType: 'adBreak' } },
    ],
  },
}

describe('lexicalToMarkdown', () => {
  it('renders headings, inline formats, links, lists, tables and code, and drops ad breaks', () => {
    const md = lexicalToMarkdown(doc)
    expect(md).toContain('## Why it matters')
    expect(md).toMatch(/Use `nslookup` and \[the tool\]\(https?:\/\/[^)]+\/apps\/dns\)\./)
    expect(md).toContain('1. **One**\n2. Two')
    expect(md).toContain('| Port | Use |\n| --- | --- |\n| 53 | DNS |')
    expect(md).toContain('```bash\ndig example.com\n```')
    expect(md).not.toMatch(/adBreak/)
  })
})
