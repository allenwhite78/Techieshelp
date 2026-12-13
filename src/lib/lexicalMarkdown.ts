/**
 * Payload Lexical rich text → clean Markdown, for the Markdown twins (`<page>.md`) and llms-full.txt.
 * Covers the node types the site's editor and article importer produce. Unknown nodes fall back to their text.
 */
import { absoluteUrl } from './site'
import { getFigure } from '../articles/figures'

type N = {
  type?: string; tag?: string; text?: string; format?: number | string; listType?: string
  children?: N[]; root?: N; fields?: Record<string, unknown>; headerState?: number
}

const FMT = { bold: 1, italic: 2, strike: 4, code: 16 }

const linkHref = (f: Record<string, unknown> | undefined): string | null => {
  if (!f) return null
  if (f.linkType === 'internal') {
    const doc = f.doc as { relationTo?: string; value?: unknown } | undefined
    const v = doc?.value as { slug?: string } | undefined
    if (!doc || !v || typeof v !== 'object' || !v.slug) return null
    const base = { apps: '/apps', articles: '/articles', categories: '/topics', tags: '/tags', walkthroughs: '/walkthroughs' }[doc.relationTo ?? '']
    return base ? absoluteUrl(`${base}/${v.slug}`) : null
  }
  const url = typeof f.url === 'string' ? f.url : null
  return url ? (url.startsWith('/') ? absoluteUrl(url) : url) : null
}

function inline(nodes: N[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === 'text') {
        const t = n.text ?? ''
        const f = typeof n.format === 'number' ? n.format : 0
        if (f & FMT.code) return `\`${t}\``
        let out = t.replace(/([*`[\]])/g, '\\$1')
          .replace(/\\\[\^(\d+)\\\]/g, '[^$1]') // explainer citation markers stay Markdown footnotes
        if (f & FMT.italic) out = `*${out}*`
        if (f & FMT.bold) out = `**${out}**`
        if (f & FMT.strike) out = `~~${out}~~`
        return out
      }
      if (n.type === 'link' || n.type === 'autolink') {
        const href = linkHref(n.fields)
        const label = inline(n.children)
        return href ? `[${label}](${href})` : label
      }
      if (n.type === 'linebreak') return '  \n'
      return inline(n.children)
    })
    .join('')
}

function block(n: N, depth = 0): string {
  switch (n.type) {
    case 'heading': {
      const level = Math.min(6, Math.max(2, Number(String(n.tag ?? 'h2').slice(1)) || 2))
      return `${'#'.repeat(level)} ${inline(n.children)}`
    }
    case 'paragraph': return inline(n.children)
    case 'quote': return inline(n.children).split('\n').map((l) => `> ${l}`).join('\n')
    case 'horizontalrule': return '---'
    case 'list': {
      const ordered = n.listType === 'number'
      return (n.children ?? [])
        .map((li, i) => {
          const nested = (li.children ?? []).filter((c) => c.type === 'list')
          const own = (li.children ?? []).filter((c) => c.type !== 'list')
          const line = `${'  '.repeat(depth)}${ordered ? `${i + 1}.` : '-'} ${inline(own)}`
          return [line, ...nested.map((l) => block(l, depth + 1))].join('\n')
        })
        .join('\n')
    }
    case 'table': {
      const rows = (n.children ?? []).map((r) => (r.children ?? []).map((c) => inline((c.children ?? []).flatMap((p) => (p.type === 'paragraph' ? (p.children ?? []) : [p]))).replace(/\|/g, '\\|').replace(/\n/g, ' ')))
      if (!rows.length) return ''
      const width = Math.max(...rows.map((r) => r.length))
      const pad = (r: string[]) => `| ${[...r, ...Array(width - r.length).fill('')].join(' | ')} |`
      return [pad(rows[0]), `|${' --- |'.repeat(width)}`, ...rows.slice(1).map(pad)].join('\n')
    }
    case 'block': {
      const f = n.fields ?? {}
      if (f.blockType === 'code') return `\`\`\`${(f.language as string) || ''}\n${String(f.code ?? '')}\n\`\`\``
      if (f.blockType === 'callout') return `> **${String(f.title || { info: 'Note', tip: 'Tip', warning: 'Warning', field: 'From the field' }[String(f.tone ?? 'info')] || 'Note')}:** ${String(f.body ?? '')}`
      if (f.blockType === 'walkthroughStep') {
        const slug = String(f.walkthrough ?? '')
        const fig = getFigure(slug)
        if (fig) return `> **Figure: ${fig.title}.** ${f.note ? String(f.note) : fig.summary}`
        const step = Math.max(1, Number(f.step) || 1)
        return `> **Walkthrough step:** [${slug.replace(/-/g, ' ')}, step ${step}](${absoluteUrl(`/walkthroughs/${slug}?step=${step}`)})${f.note ? `. ${String(f.note)}` : ''}`
      }
      return '' // ad breaks and other layout blocks have no text
    }
    default: return inline(n.children)
  }
}

/** Convert a Lexical document to Markdown. Headings are shifted so the document's top level is `##` (the page H1 is the title). */
export function lexicalToMarkdown(doc: unknown): string {
  const root = (doc as { root?: N } | null)?.root
  if (!root) return ''
  return (root.children ?? []).map((n) => block(n)).filter((s) => s.trim()).join('\n\n')
}
