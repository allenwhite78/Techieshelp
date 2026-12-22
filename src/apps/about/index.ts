/**
 * What the "About this tool" panel shows (claude/build-handoff-tool-about-panel.md). Every value is real or missing:
 * a missing one hides its row. Server only: the generated history must never reach the browser bundle.
 */
import history from './about.generated.json'
import { TOOL_SOURCES } from '../sources-index'
import { TOOL_STANDARDS } from '../standards-index'

type History = { file: string; released: string; tested?: string; changes: { date: string; text: string }[] }
export type StudioKey = 'studio:diagram' | 'studio:it-calendar' | 'studio:cloud-costs' | 'studio:documents' | 'studio:patch-tuesday'
export type About = { released?: string; reviewed?: string; standards: string[]; tested?: string; changes: { date: string; text: string }[]; historyUrl?: string }

const REPO = 'https://github.com/allenwhite78/Techieshelp'
/** The repo goes private after 1 January 2027 (master roadmap), so the link to its history stops showing then. */
const PUBLIC_UNTIL = '2027-01-01'

/** @param key a component key from registry.tsx, or a studio. @param now for tests. */
export function aboutTool(key: string | null | undefined, now = new Date()): About {
  const h = key ? (history as Record<string, History>)[key] : undefined
  return {
    released: h?.released,
    reviewed: key ? TOOL_SOURCES[key]?.lastChecked : undefined,
    standards: (key && TOOL_STANDARDS[key]) || [],
    tested: h?.tested,
    changes: h?.changes ?? [],
    historyUrl: h && now.toISOString().slice(0, 10) < PUBLIC_UNTIL ? `${REPO}/commits/main/${h.file}` : undefined,
  }
}

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const monthYear = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
export const testedLine = (iso: string) => `Checked by automated tests on every change. Last passed: ${day(iso)}.`
export { day as aboutDay }

/** The same lines for the page's Markdown twin. */
export function aboutMarkdown(a: About, heading = 'About this tool'): string {
  const rows = [
    a.released && `- **Released:** ${monthYear(a.released)}`,
    a.reviewed && `- **Last reviewed:** ${a.reviewed}`,
    a.standards.length > 0 && `- **Standards and versions:** ${a.standards.join(', ')}`,
    a.tested && `- **Tested:** ${testedLine(a.tested)}`,
    a.changes.length > 0 && ['- **Recent changes:**', ...a.changes.map((c) => `  - ${day(c.date)}: ${c.text}`)].join('\n'),
  ].filter((x): x is string => typeof x === 'string')
  return rows.length ? [`## ${heading}`, ...rows].join('\n') : ''
}

/** Adds the panel's lines to a landing page's Markdown twin, above its footer. */
export function withAbout(md: string, key: StudioKey): string {
  const about = aboutMarkdown(aboutTool(key), 'About this studio')
  const i = md.lastIndexOf('\n---\n')
  return i > 0 ? `${md.slice(0, i).trimEnd()}\n\n${about}\n${md.slice(i)}` : `${md.trimEnd()}\n\n${about}\n`
}
