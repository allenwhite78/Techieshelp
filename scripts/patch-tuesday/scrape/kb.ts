/**
 * Monthly KB articles on support.microsoft.com. We read three things, by heading text:
 *  - "Known issues in this update": one <details><summary>title</summary>… per issue.
 *  - "Before you install this update": prerequisite updates (an LCU released on or after a date, an SSU version).
 *  - "Install this update": which release channels are available (tab names).
 * Only titles, dates, KB numbers and version numbers are kept. Microsoft's wording is never stored.
 */
import { absolute, headingByText, isoDate, kbIn, load, sectionAfter, text, type HTMLElement } from './html'

export type KbIssue = { title: string; hasWorkaround: boolean; resolvedBy: string | null }
export type Prerequisite = { kind: 'lcu' | 'ssu' | 'offline-image' | 'other'; date: string | null; kb: string | null; ssuVersion: string | null; scope: string | null }
export type KbPage = {
  title: string
  hasKnownIssuesSection: boolean
  knownIssues: KbIssue[]
  prerequisites: Prerequisite[]
  channels: string[]
  links: { knownIssues: string | null }
}

const CHANNEL = /Windows Update|Business|Catalog|Server Update Services|WSUS|Microsoft Update|Download Center|Microsoft 365 admin|Intune|Autopatch/i

export function parseKb(html: string, url: string): KbPage {
  const root = load(html)
  const title = text(root.querySelector('h1'))
  const kiHeading = headingByText(root, /^Known issues in this (security )?update$/i)
  const knownIssues: KbIssue[] = []
  if (kiHeading) {
    for (const el of sectionAfter(kiHeading)) {
      const blocks = el.tagName === 'DETAILS' ? [el] : el.querySelectorAll('details')
      for (const d of blocks) {
        const t = text(d.querySelector('summary'))
        if (!t) continue
        const body = text(d)
        const resolved = /(resolved|addressed|fixed) (in|by)[^.]{0,40}\bKB ?\d{6,8}/i.exec(body)
        knownIssues.push({
          title: t.slice(0, 200),
          hasWorkaround: d.querySelectorAll('strong, b').some((s) => /^workaround:?$/i.test(text(s))),
          resolvedBy: resolved ? kbIn(resolved[0]) : null,
        })
      }
    }
  }

  const prerequisites: Prerequisite[] = []
  const before = headingByText(root, /^Before you install this update$/i)
  if (before) {
    const seen = new Set<string>()
    const add = (p: Prerequisite) => {
      const k = JSON.stringify(p)
      if (!seen.has(k)) {
        seen.add(k)
        prerequisites.push(p)
      }
    }
    for (const el of sectionAfter(before)) {
      const groups: { scope: string | null; items: HTMLElement[] }[] = el.tagName === 'DETAILS' ? [{ scope: text(el.querySelector('summary')) || null, items: el.querySelectorAll('li') }] : [{ scope: null, items: el.tagName === 'UL' ? el.querySelectorAll('li') : el.tagName === 'P' ? [el] : el.querySelectorAll('li') }]
      for (const g of groups)
        for (const li of g.items) {
          const t = text(li)
          if (/servicing stack update version ([\d.]+)/i.test(t)) {
            add({ kind: 'ssu', date: null, kb: null, ssuVersion: /servicing stack update version ([\d.]+)/i.exec(t)![1]!.replace(/\.$/, ''), scope: g.scope })
          } else if (/^For offline OS image servicing/i.test(t)) {
            add({ kind: 'offline-image', date: null, kb: kbIn(t.split('install')[1] ?? '') , ssuVersion: null, scope: g.scope })
          } else if (/released on or after/i.test(t)) {
            const m = /released on or after ([A-Z][a-z]+ \d{1,2}, \d{4})/.exec(t)
            add({ kind: 'lcu', date: m ? isoDate(m[1]!) : null, kb: kbIn(t), ssuVersion: null, scope: g.scope })
          }
        }
    }
  }

  const channels: string[] = []
  const install = headingByText(root, /^(Install this update|How to get this update|How to get and install the update)$/i)
  if (install) {
    const scope = install.parentNode ?? root
    for (const tab of scope.querySelectorAll('[role=tab]')) {
      const t = text(tab)
      if (t && CHANNEL.test(t) && !channels.includes(t)) channels.push(t)
    }
    if (!channels.length)
      for (const h of root.querySelectorAll('h3, h4')) {
        const m = /^Method \d+:\s*(.+)$/i.exec(text(h))
        if (m && !channels.includes(m[1]!)) channels.push(m[1]!)
      }
  }
  return { title, hasKnownIssuesSection: Boolean(kiHeading), knownIssues, prerequisites, channels, links: { knownIssues: kiHeading ? `${url}#${kiHeading.getAttribute('id') ?? 'known-issues-in-this-update'}` : null } }
}

/**
 * Windows cumulative-update KBs always have a known-issues heading. Servicing stack update KBs (which CVRF
 * also lists for some versions, e.g. Windows Server 2016 and 2012 R2) never do, so they're exempt.
 */
export function kbLooksRight(page: KbPage, isWindowsLcu: boolean): string | null {
  if (!page.title) return 'No page title (h1) found.'
  if (isWindowsLcu && !page.hasKnownIssuesSection && !/servicing stack update/i.test(page.title)) return 'The "Known issues in this update" section is missing.'
  return null
}

export const kbArticleUrl = absolute
