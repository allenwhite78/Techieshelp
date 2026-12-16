/**
 * Windows release health status pages on learn.microsoft.com, one per version. The "Known issues" table has
 * four columns: Summary, Originating update (OS build, KB, date), Status (and the resolving KB), Last updated.
 * We keep the issue title, KBs, dates, status and the link to Microsoft's own write-up. Microsoft's one-line
 * description under the title is not stored.
 */
import { kbIn, load, text } from './html'

export type HealthIssue = {
  title: string
  originatingKb: string | null
  originatingBuild: string | null
  originatingDate: string | null
  status: string
  resolvedBy: string | null
  lastUpdated: string | null
  url: string
}

export function parseHealth(html: string, pageUrl: string): { version: string; issues: HealthIssue[]; tableFound: boolean; noneActive: boolean } {
  const root = load(html)
  const version = text(root.querySelector('h1')).replace(/ known issues and notifications$/i, '')
  const table = root
    .querySelectorAll('table')
    .find((t) => {
      const heads = t.querySelectorAll('th').map((th) => text(th).toLowerCase())
      return heads.includes('summary') && heads.some((h) => h.startsWith('originating update')) && heads.includes('status')
    })
  const issues: HealthIssue[] = []
  for (const tr of table?.querySelectorAll('tbody tr') ?? []) {
    const td = tr.querySelectorAll('td')
    if (td.length < 4) continue
    const titleEl = td[0]!.querySelector('b') ?? td[0]!.querySelector('a')
    const anchor = td[0]!.querySelector('a')?.getAttribute('href') ?? ''
    const origin = text(td[1])
    const status = text(td[2])
    issues.push({
      title: text(titleEl).slice(0, 200),
      originatingKb: kbIn(origin),
      originatingBuild: /OS Build ([\d.]+)/.exec(origin)?.[1] ?? null,
      originatingDate: /(\d{4}-\d{2}-\d{2})/.exec(origin)?.[1] ?? null,
      status: status.replace(/\s*KB\s?\d{6,8}.*/, '').trim() || 'Unknown',
      resolvedBy: kbIn(status),
      lastUpdated: text(td[3]).replace(/\s+PT$/, ' PT') || null,
      url: anchor.startsWith('#') ? `${pageUrl}${anchor}` : pageUrl,
    })
  }
  // With nothing open, Microsoft drops the table and says so in a sentence (Windows 10 22H2, 15 Dec 2026).
  const noneActive = !table && /there are no (active )?known issues/i.test(text(root.querySelector('main') ?? root))
  return { version, issues, tableFound: Boolean(table), noneActive }
}

export function healthLooksRight(r: { issues: HealthIssue[]; tableFound: boolean; noneActive?: boolean }, previousCount?: number): string | null {
  if (r.noneActive) return null // Microsoft says outright that nothing is open
  if (!r.tableFound) return 'The known-issues table is missing.'
  if (r.issues.some((i) => !i.title)) return 'Some known-issue rows have no title.'
  if (previousCount && previousCount >= 3 && r.issues.length === 0) return `No known issues found where the last run found ${previousCount}.`
  return null
}
