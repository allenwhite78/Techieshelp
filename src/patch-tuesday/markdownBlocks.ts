/** Block parser for the playbooks' small Markdown subset (see playbooks/README.md). */

export type Block =
  | { type: 'h'; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'code'; lang: string; code: string }

export function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r/g, '').split('\n')
  const out: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim()
      const code: string[] = []
      i++
      while (i < lines.length && !/^```/.test(lines[i]!)) code.push(lines[i++]!)
      i++
      out.push({ type: 'code', lang, code: code.join('\n') })
    } else if (/^###\s+/.test(line)) {
      out.push({ type: 'h', text: line.replace(/^###\s+/, '') })
      i++
    } else if (/^- /.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^- /.test(lines[i]!)) items.push(lines[i++]!.slice(2))
      out.push({ type: 'ul', items })
    } else if (line.trim() === '') {
      i++
    } else {
      const para: string[] = []
      while (i < lines.length && lines[i]!.trim() !== '' && !/^(```|###\s|- )/.test(lines[i]!)) para.push(lines[i++]!)
      out.push({ type: 'p', text: para.join(' ') })
    }
  }
  return out
}
