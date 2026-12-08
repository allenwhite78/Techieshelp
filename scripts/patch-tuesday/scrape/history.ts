/**
 * Windows update history pages on support.microsoft.com. Every page carries the full left-hand navigation for
 * its OS line (all Windows 11 versions, or all Windows Server versions), grouped by a category title, with one
 * link per release: "November 10, 2026—KB5132061 (OS Builds 26200.9974 and 26100.9974) Out-of-band".
 */
import { z } from 'zod'
import { absolute, isoDate, load, text } from './html'

export const historyEntry = z.object({
  version: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kb: z.string().regex(/^KB\d{6,8}$/),
  builds: z.array(z.string().regex(/^\d+\.\d+$/)).min(1),
  kind: z.enum(['security', 'preview', 'oob', 'other']),
  title: z.string(),
  url: z.string().url().nullable(),
})
export type HistoryEntry = z.infer<typeof historyEntry>

const ENTRY = /^([A-Z][a-z]+ \d{1,2}, \d{4})\s*[—–-]\s*KB ?(\d{6,8})\s*\(OS Builds? ([\d.]+(?:(?:,\s*|\s+and\s+)[\d.]+)*)\)\s*(.*)$/

export function parseHistory(html: string, baseUrl: string): { entries: HistoryEntry[]; versions: string[] } {
  const root = load(html)
  const entries: HistoryEntry[] = []
  const versions: string[] = []
  for (const title of root.querySelectorAll('.learnRenderLeftNavCategoryTitle')) {
    const version = text(title).replace(/ update history$/i, '')
    if (!/^Windows (11|10|Server)/.test(version)) continue
    versions.push(version)
    let list = title.nextElementSibling
    while (list && list.tagName !== 'UL') list = list.nextElementSibling
    for (const a of list?.querySelectorAll('a') ?? []) {
      const m = ENTRY.exec(text(a))
      if (!m) continue
      const tail = m[4]!.toLowerCase()
      const date = isoDate(m[1]!)
      if (!date) continue
      entries.push({
        version,
        date,
        kb: `KB${m[2]}`,
        builds: m[3]!.split(/,\s*|\s+and\s+/).map((b) => b.trim()).filter(Boolean),
        kind: /out-of-band/.test(tail) ? 'oob' : /preview/.test(tail) ? 'preview' : tail.trim() === '' ? 'security' : 'other',
        title: text(a),
        url: absolute(a.getAttribute('href'), baseUrl),
      })
    }
  }
  return { entries, versions }
}

/** Shape check: a history page that parses to almost nothing means the layout changed. */
export function historyLooksRight(r: { entries: HistoryEntry[]; versions: string[] }): string | null {
  if (r.versions.length === 0) return 'No version groups found in the page navigation.'
  if (r.entries.length < 10) return `Only ${r.entries.length} releases found in the page navigation.`
  const bad = r.entries.filter((e) => !historyEntry.safeParse(e).success)
  if (bad.length) return `${bad.length} releases failed validation.`
  return null
}
