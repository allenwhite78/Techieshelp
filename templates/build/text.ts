/**
 * Markdown and Confluence-ready versions of a Word template (competitive improvements §9), built from the same YAML.
 * - Markdown (.md): for Git repos, wikis and docs-as-code. Prompts stay as [bracketed] text in italics.
 * - Confluence (.html): one self-contained page to open in a browser; its button copies the content as HTML
 *   for pasting into a Confluence page (no network requests). It uses only headings, paragraphs, lists, tables and quotes, which Confluence keeps on paste.
 * Numbering follows the Word file (1, 1.1, 1.1.1), since Markdown and Confluence don't number headings themselves.
 */
import type { WordBlock, WordSection, WordTemplate } from './word'

/** "How to use" lines that describe Word itself (grey content controls, menus, fields) make no sense outside Word. */
const WORD_ONLY = /→|Update Field|Select Text with Similar Formatting|content control/i
const GREY_PROMPT = /^Replace each grey prompt by clicking it and typing(?:\.\s*|,\s*and\s+)/i
export function howTo(t: Pick<WordTemplate, 'howToUse'>): string[] {
  const lines = t.howToUse
    .map((h) => h.replace(GREY_PROMPT, '').trim())
    .map((h) => h.charAt(0).toUpperCase() + h.slice(1))
    .filter((h) => h && !WORD_ONLY.test(h))
  return [...lines, 'Replace every [bracketed prompt] and delete the guidance notes when you’re done.']
}

const coverFields = (fields: [string, string][]) => {
  const has = (k: string) => fields.some(([label]) => label.toLowerCase().includes(k.toLowerCase()))
  const extra: [string, string][] = [['Version', '[0.1]'], ['Date', '[Date]'], ['Author', '[Name]']]
  return [...fields, ...extra.filter(([k]) => !has(k))]
}

const credit = (t: WordTemplate) =>
  t.attribution?.length
    ? `${t.name} template v${t.version} from Techies Help (techieshelp.com/templates/${t.slug}). ${t.attribution.join(' ')}`
    : `${t.name} template v${t.version} from Techies Help (techieshelp.com/templates/${t.slug}), free to use under CC BY 4.0. You don’t need to keep this line.`

/* ------------------------------------------------------------------ Markdown */

/** Escape what Markdown would otherwise treat as syntax in plain text. A lone [prompt] is literal text in CommonMark, so brackets stay as they are. */
const mdText = (s: string) => s.replace(/\\/g, '\\\\').replace(/([*_`|<>])/g, '\\$1').replace(/^(#{1,6}\s|>\s|[-+]\s|\d+\.\s)/, '\\$1')
const mdRun = (s: string) =>
  s
    .split(/(\[[^\]]+\])/g)
    .filter(Boolean)
    .map((part) => (/^\[[^\]]+\]$/.test(part) ? `*${mdText(part)}*` : mdText(part)))
    .join('')
const mdCell = (s: string) => mdRun(s).replace(/\n/g, ' ')

function mdTable(columns: string[], rows: string[][], header = true): string[] {
  const head = header ? columns : columns.map(() => ' ')
  return [`| ${head.map(mdCell).join(' | ')} |`, `| ${columns.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${columns.map((_, i) => mdCell(r[i] ?? '')).join(' | ')} |`), '']
}

function mdBlocks(list: WordBlock[] | undefined): string[] {
  const out: string[] = []
  for (const b of list ?? []) {
    if ('p' in b) out.push(mdRun(b.p), '')
    else if ('prompt' in b) out.push(mdRun(b.prompt), '')
    else if ('guidance' in b) out.push(`> **Guidance:** ${mdText(b.guidance)}`, '')
    else if ('bullets' in b) out.push(...b.bullets.map((i) => `- ${mdRun(i)}`), '')
    else if ('note' in b) out.push(`> **Note:** ${mdRun(b.note)}`, '')
    else if ('warning' in b) out.push(`> **Warning:** ${mdRun(b.warning)}`, '')
    else if ('figure' in b) out.push(`*Figure: ${mdText(b.figure.replace(/^\[|\]$/g, ''))}. Add your diagram here.*`, '')
    else if ('table' in b) out.push(...mdTable(b.table.columns, b.table.rows))
  }
  return out
}

function mdSections(list: WordSection[], prefix: number[] = []): string[] {
  return list.flatMap((s, i) => {
    const num = [...prefix, i + 1]
    const hashes = '#'.repeat(Math.min(6, num.length + 1))
    return [`${hashes} ${num.join('.')}${num.length === 1 ? '.' : ''} ${mdText(s.title)}`, '', ...mdBlocks(s.blocks), ...mdSections(s.subsections ?? [], num)]
  })
}

export function toMarkdown(t: WordTemplate): string {
  const lines = [
    `# ${mdRun(t.cover.title)}`,
    '',
    `**${mdText(t.cover.subtitle)}**`,
    '',
    ...mdTable(['Field', 'Value'], coverFields(t.cover.fields)),
    '> **How to use this template**',
    '>',
    ...howTo(t).map((h) => `> - ${mdText(h)}`),
    '',
    ...mdSections(t.sections),
    '---',
    '',
    `*${mdText(credit(t))}*`,
    '',
  ]
  return lines.join('\n').replace(/\n{3,}/g, '\n\n')
}

/* ------------------------------------------------------------------ Confluence (paste-ready HTML) */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** Prompts in grey italics so they stand out as things to replace. */
const htmlRun = (s: string) =>
  s
    .split(/(\[[^\]]+\])/g)
    .filter(Boolean)
    .map((part) => (/^\[[^\]]+\]$/.test(part) ? `<em style="color:#6b7280">${esc(part)}</em>` : esc(part)))
    .join('')

const htmlTable = (columns: string[], rows: string[][], header = true) =>
  `<table>${header ? `<thead><tr>${columns.map((c) => `<th>${htmlRun(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows
    .map((r) => `<tr>${columns.map((_, i) => `<td>${htmlRun(r[i] ?? '')}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`

function htmlBlocks(list: WordBlock[] | undefined): string[] {
  const out: string[] = []
  for (const b of list ?? []) {
    if ('p' in b) out.push(`<p>${htmlRun(b.p)}</p>`)
    else if ('prompt' in b) out.push(`<p>${htmlRun(b.prompt)}</p>`)
    else if ('guidance' in b) out.push(`<blockquote><p><strong>Guidance:</strong> ${esc(b.guidance)}</p></blockquote>`)
    else if ('bullets' in b) out.push(`<ul>${b.bullets.map((i) => `<li>${htmlRun(i)}</li>`).join('')}</ul>`)
    else if ('note' in b) out.push(`<blockquote><p><strong>Note:</strong> ${htmlRun(b.note)}</p></blockquote>`)
    else if ('warning' in b) out.push(`<blockquote><p><strong>Warning:</strong> ${htmlRun(b.warning)}</p></blockquote>`)
    else if ('figure' in b) out.push(`<p><em>Figure: ${esc(b.figure.replace(/^\[|\]$/g, ''))}. Add your diagram here.</em></p>`)
    else if ('table' in b) out.push(htmlTable(b.table.columns, b.table.rows))
  }
  return out
}

function htmlSections(list: WordSection[], prefix: number[] = []): string[] {
  return list.flatMap((s, i) => {
    const num = [...prefix, i + 1]
    const h = `h${Math.min(6, num.length + 1)}`
    return [`<${h}>${num.join('.')}${num.length === 1 ? '.' : ''} ${esc(s.title)}</${h}>`, ...htmlBlocks(s.blocks), ...htmlSections(s.subsections ?? [], num)]
  })
}

export function toConfluenceHtml(t: WordTemplate): string {
  const body = [
    `<h1>${htmlRun(t.cover.title)}</h1>`,
    `<p><strong>${esc(t.cover.subtitle)}</strong></p>`,
    htmlTable(['Field', 'Value'], coverFields(t.cover.fields), false),
    `<blockquote><p><strong>How to use this template</strong></p><ul>${howTo(t).map((h) => `<li>${esc(h)}</li>`).join('')}</ul></blockquote>`,
    ...htmlSections(t.sections),
    '<hr>',
    `<p><em>${esc(credit(t))}</em></p>`,
  ].join('\n')
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>${esc(t.name)}: Confluence-ready template</title>
<style>
body{font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:860px;margin:32px auto;padding:0 20px;color:#111827}
.howto{background:#ecfeff;border:1px solid #67e8f9;border-radius:8px;padding:12px 16px;margin-bottom:28px}.howto button{font:inherit;font-weight:600;padding:4px 10px;border-radius:6px;border:1px solid #0891b2;background:#fff;cursor:pointer}
table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border:1px solid #d1d5db;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f3f4f6}
blockquote{border-left:4px solid #06b6d4;margin:12px 0;padding:2px 12px;background:#f9fafb}
</style>
</head>
<body>
<div class="howto"><strong>To use this in Confluence:</strong> press <button type="button" id="copy">Copy for Confluence</button> and paste into a new Confluence page. Or select everything below the line, copy and paste. Headings, tables, lists and quotes come across as Confluence formatting.</div>
<hr>
<main id="content">
${body}
</main>
<script>
document.getElementById('copy').addEventListener('click', async function () {
  var el = document.getElementById('content'), btn = this
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([el.innerHTML], { type: 'text/html' }), 'text/plain': new Blob([el.innerText], { type: 'text/plain' }) })])
    btn.textContent = 'Copied'
  } catch (e) {
    var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r)
    btn.textContent = 'Selected: press Ctrl+C or ⌘C'
  }
})
</script>
</body>
</html>
`
}
