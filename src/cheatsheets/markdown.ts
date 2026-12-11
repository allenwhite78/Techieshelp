import { AREA_LABELS, type Block, type Sheet } from './types'

const cell = (s: string) => s.replace(/\|/g, '\\|')

function blockMd(b: Block): string[] {
  const L = [`## ${b.title}`, '']
  if (b.kind === 'table') {
    L.push(`| ${b.columns.map(cell).join(' | ')} |`, `|${b.columns.map(() => '---').join('|')}|`, ...b.rows.map((r) => `| ${r.map(cell).join(' | ')} |`))
    if (b.note) L.push('', b.note)
  } else if (b.kind === 'commands')
    for (const i of b.items) L.push(i.cmd.includes('\n') ? `- ${i.desc}:\n\n  \`\`\`${b.lang ?? ''}\n${i.cmd.replace(/^/gm, '  ')}\n  \`\`\`` : `- \`${i.cmd}\`: ${i.desc}`)
  else if (b.kind === 'kv') {
    if (b.note) L.push(`\`${b.note}\``, '')
    for (const i of b.items) L.push(`- **${i.k}**: ${i.v}`)
  } else if (b.kind === 'symbols') {
    for (const i of b.items) L.push(`- **${i.label}**${i.desc ? `: ${i.desc}` : ''}`)
    if (b.note) L.push('', b.note)
  } else if (b.kind === 'diagram') L.push(`_Diagram: ${b.alt}_`)
  else if (b.kind === 'note') L.push(b.text)
  else if (b.kind === 'gotchas' || (b.kind === 'list' && !b.ordered)) for (const i of b.items) L.push(`- ${i}`)
  else if (b.kind === 'list') b.items.forEach((i, n) => L.push(`${n + 1}. ${i}`))
  L.push('')
  return L
}

/** The Markdown twin of a cheat sheet: same content as the page, no chrome. */
export function sheetMarkdown(s: Sheet, url: string, updated: string): string {
  return [
    `# ${s.title}`,
    '',
    `Canonical: ${url}`,
    `Updated: ${updated.slice(0, 10)} · Version ${s.version} · ${AREA_LABELS[s.area]}`,
    '',
    '## In short',
    '',
    s.inShort,
    '',
    ...(s.otherVersion ? [`**Using the other version?** [${s.otherVersion.label}](${url.replace(/\/cheat-sheets\/[^/]+$/, `/cheat-sheets/${s.otherVersion.slug}`)})`, ''] : []),
    ...s.blocks.flatMap(blockMd),
    '## Questions people ask',
    '',
    ...s.faqs.flatMap((f) => [`### ${f.question}`, '', f.answer, '']),
    '## Sources',
    '',
    ...s.sources.map((x) => `- [${x.title}](${x.url})`),
    ...(s.attribution ? ['', s.attribution] : []),
    '',
  ].join('\n')
}
