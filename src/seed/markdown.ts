/**
 * Converts the Markdown used in src/seed/articles into Lexical JSON for the article editor.
 *
 * Handles what the articles use: ::walkthrough <slug> <step> lines (a walkthrough step figure), ## and ### headings (the # title line is skipped, because the
 * title is its own field), paragraphs, > quotes, - and 1. lists, | tables |, ``` code fences (as
 * Code blocks), **bold**, *italic*, `code` and [links](url). Links to techieshelp.com/apps/<slug>
 * become internal links to the tool, so they keep working if a URL changes.
 */

type Node = Record<string, unknown>
export type ResolveApp = (slug: string) => number | undefined

const FORMAT = { bold: 1, italic: 2, code: 16 } as const
const base = { direction: 'ltr', format: '', indent: 0, version: 1 }

const CODE_LANGUAGES = ['powershell', 'bash', 'json', 'yaml', 'typescript', 'python', 'sql', 'hcl', 'text']
/** Fences the Code block has no language for: shown as plain text, labelled with a friendly name. */
const CODE_LABELS: Record<string, string> = {
  ini: 'ini', dns: 'DNS zone', http: 'HTTP', regex: 'regex', diff: 'diff', markdown: 'Markdown', md: 'Markdown', sh: 'bash', shell: 'bash', ps1: 'powershell', yml: 'yaml',
}

let blockSeq = 0
const blockId = () => `art${(++blockSeq).toString(36)}${Date.now().toString(36)}`

const text = (t: string, format = 0): Node => ({ type: 'text', text: t, format, detail: 0, mode: 'normal', style: '', version: 1 })

function link(url: string, children: Node[], resolveApp: ResolveApp): Node {
  const m = /^https?:\/\/(?:www\.)?techieshelp\.com\/apps\/([a-z0-9-]+)\/?$/.exec(url)
  const appId = m ? resolveApp(m[1]) : undefined
  const fields =
    appId !== undefined
      ? { linkType: 'internal', doc: { relationTo: 'apps', value: appId }, newTab: false }
      : { linkType: 'custom', url: url.replace(/^https?:\/\/(?:www\.)?techieshelp\.com(?=\/)/, ''), newTab: !/techieshelp\.com/.test(url) && /^https?:/.test(url) }
  return { type: 'link', ...base, version: 3, fields, children }
}

/** Inline Markdown → Lexical text and link nodes. */
export function inline(src: string, resolveApp: ResolveApp, format = 0): Node[] {
  const out: Node[] = []
  let buf = ''
  const flush = () => {
    if (buf) out.push(text(buf, format))
    buf = ''
  }
  let i = 0
  while (i < src.length) {
    const rest = src.slice(i)
    let m: RegExpExecArray | null
    if (rest[0] === '\\' && rest.length > 1) {
      buf += rest[1]
      i += 2
    } else if ((m = /^`([^`]+)`/.exec(rest))) {
      flush()
      out.push(text(m[1], format | FORMAT.code))
      i += m[0].length
    } else if ((m = /^\*\*(.+?)\*\*(?!\*)/.exec(rest))) {
      flush()
      out.push(...inline(m[1], resolveApp, format | FORMAT.bold))
      i += m[0].length
    } else if ((m = /^\*(?=\S)([^*]+?)\*(?!\*)/.exec(rest))) {
      flush()
      out.push(...inline(m[1], resolveApp, format | FORMAT.italic))
      i += m[0].length
    } else if ((m = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(rest))) {
      flush()
      out.push(link(m[2], inline(m[1], resolveApp, format), resolveApp))
      i += m[0].length
    } else {
      buf += rest[0]
      i += 1
    }
  }
  flush()
  return out
}

const paragraph = (s: string, r: ResolveApp): Node => ({ type: 'paragraph', ...base, textFormat: 0, textStyle: '', children: inline(s, r) })

function splitRow(line: string): string[] {
  const cells: string[] = []
  let cur = ''
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|' // the escape only protects the cell split
      i++
    } else if (s[i] === '|') {
      cells.push(cur.trim())
      cur = ''
    } else cur += s[i]
  }
  cells.push(cur.trim())
  return cells
}

function table(lines: string[], r: ResolveApp): Node {
  const rows = lines.filter((l, i) => !(i === 1 && /^\s*\|?\s*:?-{2,}/.test(l))).map(splitRow)
  return {
    type: 'table',
    ...base,
    children: rows.map((cells, ri) => ({
      type: 'tablerow',
      ...base,
      children: cells.map((c) => ({
        type: 'tablecell',
        ...base,
        headerState: ri === 0 ? 1 : 0,
        colSpan: 1,
        rowSpan: 1,
        backgroundColor: null,
        children: [paragraph(c, r)],
      })),
    })),
  }
}

function codeBlock(lang: string, code: string): Node {
  const l = lang.toLowerCase()
  const language = CODE_LANGUAGES.includes(l) ? l : CODE_LANGUAGES.includes(CODE_LABELS[l] ?? '') ? CODE_LABELS[l] : 'text'
  const filename = !CODE_LANGUAGES.includes(l) && CODE_LABELS[l] && CODE_LABELS[l] !== language ? CODE_LABELS[l] : ''
  return { type: 'block', format: '', version: 2, fields: { id: blockId(), blockName: '', blockType: 'code', language, filename, code } }
}

/** `::walkthrough <slug> <step>` on its own line: a Walkthrough step block (explainer articles). */
const walkthroughStep = (slug: string, step: number): Node => ({ type: 'block', format: '', version: 2, fields: { id: blockId(), blockName: '', blockType: 'walkthroughStep', walkthrough: slug, step, note: '' } })

const adBreak = (): Node => ({ type: 'block', format: '', version: 2, fields: { id: blockId(), blockName: '', blockType: 'adBreak', note: '' } })

/**
 * Markdown body → Lexical editor state. With adBreakBeforeH2 set, an Ad break block is placed
 * before that numbered ## heading (1-based), as the hand-written articles do.
 */
export function markdownToLexical(md: string, resolveApp: ResolveApp, opts: { adBreakBeforeH2?: number } = {}) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const children: Node[] = []
  let h2Count = 0
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    const wt = /^::walkthrough\s+([a-z0-9-]+)\s+(\d+)\s*$/.exec(line.trim())
    if (wt) {
      children.push(walkthroughStep(wt[1]!, Number(wt[2])))
      i++
      continue
    }
    const fence = /^```\s*([\w+-]*)\s*$/.exec(line)
    if (fence) {
      const code: string[] = []
      i++
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++])
      i++ // closing fence
      children.push(codeBlock(fence[1] || 'text', code.join('\n')))
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      i++
      if (heading[1].length === 1) continue // the title: stored in its own field
      const tag = heading[1].length === 2 ? 'h2' : heading[1].length === 3 ? 'h3' : 'h4'
      if (tag === 'h2') {
        h2Count++
        if (opts.adBreakBeforeH2 && h2Count === opts.adBreakBeforeH2) children.push(adBreak())
      }
      children.push({ type: 'heading', ...base, tag, children: inline(heading[2], resolveApp) })
      continue
    }
    if (line.startsWith('>')) {
      const parts: string[] = []
      while (i < lines.length && lines[i].startsWith('>')) parts.push(lines[i++].replace(/^>\s?/, ''))
      children.push({ type: 'quote', ...base, children: inline(parts.join(' '), resolveApp) })
      continue
    }
    if (line.trim().startsWith('|')) {
      const rows: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++])
      children.push(table(rows, resolveApp))
      continue
    }
    const listMatch = /^(\s*)(-|\*|\d+\.)\s+/.exec(line)
    if (listMatch) {
      const ordered = /\d/.test(listMatch[2])
      const items: string[] = []
      while (i < lines.length) {
        const m = /^\s*(-|\*|\d+\.)\s+(.*)$/.exec(lines[i])
        if (m && /\d/.test(m[1]) === ordered) {
          items.push(m[2])
          i++
        } else if (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && items.length) {
          items[items.length - 1] += ' ' + lines[i++].trim() // wrapped continuation line
        } else break
      }
      children.push({
        type: 'list',
        ...base,
        listType: ordered ? 'number' : 'bullet',
        start: 1,
        tag: ordered ? 'ol' : 'ul',
        children: items.map((it, n) => ({ type: 'listitem', ...base, value: n + 1, children: inline(it, resolveApp) })),
      })
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*\||\s*(-|\*|\d+\.)\s)/.test(lines[i])) para.push(lines[i++].trim())
    children.push(paragraph(para.join(' '), resolveApp))
  }
  return { root: { type: 'root', ...base, children } }
}
