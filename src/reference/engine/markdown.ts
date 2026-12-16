import { absoluteUrl } from '../../lib/site'
import { flatNodes, usedSourceKeys } from './registry'
import { linkKindLabel, resolveLinks } from './links'
import type { CatalogueRef, FrameworkRef, RefCell, RefLinks, ReferenceData } from './types'

const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')
export const STATUS_LABEL = { preview: 'preview', retiring: 'retiring', retired: 'retired', 'closed-to-new': 'closed to new customers' } as const

export function cellText(c: RefCell | null | undefined): string {
  if (!c) return '—'
  if (c.none) return `No direct equivalent${c.name ? ` (nearest: ${c.name})` : ''}`
  return `${c.name}${c.status ? ` (${STATUS_LABEL[c.status]}${c.statusNote ? `: ${c.statusNote}` : ''})` : ''}`
}

function linksMd(l?: RefLinks): string {
  const r = resolveLinks(l)
  return r.length ? `On Techies Help: ${r.map((x) => `[${x.title}](${absoluteUrl(x.href)}) (${linkKindLabel(x.kind).toLowerCase()})`).join(', ')}.` : ''
}

function catalogueBody(r: CatalogueRef): string {
  const out: string[] = []
  for (const cat of r.categories) {
    const items = r.items.filter((i) => i.category === cat.id)
    if (!items.length) continue
    out.push(`## ${cat.name}`, '')
    if (r.providers.length) {
      out.push(`| ${r.itemNoun.one[0]!.toUpperCase()}${r.itemNoun.one.slice(1)} | What it does | ${r.providers.map((p) => p.name).join(' | ')} |`, `|${' --- |'.repeat(2 + r.providers.length)}`)
      for (const i of items) out.push(`| ${esc(i.name)} | ${esc(i.summary)} | ${r.providers.map((p) => esc(cellText(i.equivalents?.[p.id]))).join(' | ')} |`)
      out.push('')
      for (const i of items.filter((x) => x.note || x.links)) {
        const extra = [i.note && `${i.note}`, linksMd(i.links)].filter(Boolean).join(' ')
        if (extra) out.push(`- **${i.name}:** ${extra}`)
      }
    } else {
      for (const i of items) {
        out.push(`### ${i.name}`, '', i.summary, '')
        for (const d of i.details ?? []) out.push(`- **${d.label}:** ${d.text}`)
        if (i.note) out.push(`- **Watch out:** ${i.note}`)
        const l = linksMd(i.links)
        if (l) out.push(`- ${l}`)
        out.push('')
      }
    }
    out.push('')
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n')
}

function frameworkBody(r: FrameworkRef): string {
  const out: string[] = []
  for (const { node, depth } of flatNodes(r.nodes)) {
    const h = '#'.repeat(Math.min(2 + depth, 6))
    out.push(`${h} ${node.code ? `${node.code}: ` : ''}${node.name}`, '', node.summary, '')
    if (node.good) out.push(`What good looks like: ${node.good}`, '')
    for (const d of node.details ?? []) out.push(`- **${d.label}:** ${d.text}`)
    const l = linksMd(node.links)
    if (l) out.push(l, '')
    if (node.ownerUrl) out.push(`Owner’s page: ${node.ownerUrl}`, '')
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n')
}

/** The page's body without its title and FAQs (also used as the JSON-LD articleBody). */
export function dataMarkdownBody(r: ReferenceData): string {
  return r.kind === 'catalogue' ? catalogueBody(r) : frameworkBody(r)
}

/** The full Markdown twin of /reference/<id>. */
export function dataMarkdown(r: ReferenceData): string {
  const url = absoluteUrl(`/reference/${r.id}`)
  return [
    `# ${r.title}`,
    '',
    `> ${r.tagline}`,
    '',
    `**In short:** ${r.inShort}`,
    '',
    `Covers ${r.version}. Checked against the sources below on ${r.updated}. Descriptions are in our own words.`,
    '',
    dataMarkdownBody(r),
    '## Questions people ask',
    '',
    ...r.faqs.flatMap((f) => [`### ${f.question}`, '', f.answer, '']),
    '## Sources',
    '',
    ...usedSourceKeys(r).map((k) => r.sources[k]).filter(Boolean).map((s) => `- [${s!.title}](${s!.url})`),
    '',
    r.notice,
    '',
    `Updated: ${r.updated}`,
    '',
    `Canonical: ${url}`,
    '',
  ].join('\n')
}
