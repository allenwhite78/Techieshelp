/** Markdown twins of the reference pages (standard §5.5): the same content as the HTML, no scripts or navigation. */
import { ARCHI_ELEMENTS, ARCHI_MISTAKES, ARCHI_READING, ARCHI_RELATIONSHIPS, LAYER_INFO, REL_EXAMPLES, confusedWith, type ArchiLayer } from './archimate'
import { C4_ABSTRACTIONS, C4_ARCHIMATE_MAP, C4_DIAGRAMS, C4_MISTAKES, C4_NOTATION_RULES } from './c4'
import { ADM_PHASES, PRINCIPLE_STRUCTURE, TOGAF_CONCEPTS, TOGAF_MISTAKES } from './togaf'
import type { FrameworkPage } from './pages'

const LAYERS: ArchiLayer[] = ['strategy', 'business', 'application', 'technology', 'physical', 'motivation', 'implementation', 'other']

export function archimateMarkdownBody(): string {
  const out: string[] = ['## How to read an ArchiMate diagram', '', ...ARCHI_READING.map((p) => `- **${p.title}.** ${p.text}`), '']
  for (const l of LAYERS) {
    out.push(`## ${LAYER_INFO[l].name} layer`, '', LAYER_INFO[l].summary, '')
    for (const e of ARCHI_ELEMENTS.filter((x) => x.layer === l)) {
      out.push(`### ${e.name}`, '', e.definition, '', `Example: ${e.example}.`, '')
      for (const c of confusedWith(e.id)) out.push(`- Not the same as ${c.name}: ${c.difference}`)
      if (confusedWith(e.id).length) out.push('')
    }
  }
  out.push('## Relationships', '', '| Relationship | Notation | Meaning | Example |', '|---|---|---|---|')
  for (const r of ARCHI_RELATIONSHIPS) out.push(`| ${r.name} | ${r.notation} | ${r.meaning} | ${REL_EXAMPLES[r.id] ?? ''} |`)
  out.push('', '## Common mistakes', '', ...ARCHI_MISTAKES.map((m) => `- **${m.title}** ${m.text}`), '')
  return out.join('\n')
}

export function c4MarkdownBody(): string {
  return [
    '## The abstractions',
    '',
    ...C4_ABSTRACTIONS.flatMap((a) => [`### ${a.name}`, '', a.definition, '', `Example: ${a.example}.`, ...(a.note ? ['', a.note] : []), '']),
    '## The diagrams',
    '',
    '| Level | Diagram | Shows | For |',
    '|---|---|---|---|',
    ...C4_DIAGRAMS.map((d) => `| ${d.level} | ${d.name} | ${d.shows} | ${d.audience} |`),
    '',
    '## Notation rules',
    '',
    ...C4_NOTATION_RULES.map((r) => `- ${r}`),
    '',
    '## Common mistakes',
    '',
    ...C4_MISTAKES.map((m) => `- **${m.mistake}.** ${m.fix}`),
    '',
    '## C4 and ArchiMate',
    '',
    ...C4_ARCHIMATE_MAP.map((m) => `- ${m.c4} ≈ ${m.archimate}`),
    '',
  ].join('\n')
}

export function togafMarkdownBody(): string {
  return [
    '## The ADM phases',
    '',
    ...ADM_PHASES.flatMap((p) => [
      `### ${p.key.length === 1 ? `Phase ${p.key}: ${p.name}` : p.name}`,
      '',
      p.purpose,
      '',
      `- Inputs: ${p.inputs.join('; ')}`,
      `- Outputs: ${p.outputs.join('; ')}`,
      `- Typical artifacts: ${p.artifacts.join('; ')}`,
      `- ArchiMate: ${p.archimate}`,
      '',
    ]),
    '## Core concepts',
    '',
    ...TOGAF_CONCEPTS.map((c) => `- **${c.name}.** ${c.definition}`),
    '',
    '## Writing an architecture principle',
    '',
    ...PRINCIPLE_STRUCTURE.map((p) => `- **${p.k}:** ${p.v}`),
    '',
    '## Common mistakes',
    '',
    ...TOGAF_MISTAKES.map((m) => `- ${m}`),
    '',
  ].join('\n')
}

export const REFERENCE_BODY: Record<FrameworkPage['id'], () => string> = { archimate: archimateMarkdownBody, c4: c4MarkdownBody, togaf: togafMarkdownBody }

export function referenceMarkdown(f: FrameworkPage, url: string): string {
  return [
    `# ${f.title}`,
    '',
    `> In short: ${f.inShort}`,
    '',
    REFERENCE_BODY[f.id](),
    '## Questions people ask',
    '',
    ...f.faqs.flatMap((q) => [`### ${q.question}`, '', q.answer, '']),
    '## Sources',
    '',
    ...f.sources.map((s) => `- [${s.title}](${s.url})`),
    '',
    f.notice,
    '',
    `Updated: ${f.updated}`,
    '',
    `Canonical: ${url}`,
    '',
  ].join('\n')
}
