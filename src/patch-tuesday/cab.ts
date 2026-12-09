import { FAMILY_LABELS } from './families'
import { ROLLOUT_RINGS, TIER_LABELS } from './guidance'
import { DISCLAIMER, SOURCE_LINE } from './text'
import { monthLabel, type PatchRelease } from './types'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const n = (x: number) => x.toLocaleString('en-GB')

/**
 * A plain-text summary to paste into a change request, CAB paper or Teams message. Built only from the release data
 * (no generated prose): headline numbers, the Patch now and Patch this week lists with KBs, KEV due dates, known
 * issues, manual steps and the suggested rollout rings, with the source link and disclaimer.
 */
export function cabSummary(r: PatchRelease, url: string): string {
  const byId = new Map(r.cves.map((c) => [c.id, c]))
  const s = r.stats
  const lines: string[] = [
    `Microsoft Patch Tuesday: ${monthLabel(r.slug)} (released ${day(r.releaseDate)})`,
    '',
    `Fixes: ${n(s.total)} · Critical: ${n(s.critical)} · Exploited: ${n(s.exploited)} · Publicly disclosed: ${n(s.disclosed)} · In CISA KEV: ${n(s.kev)}`,
  ]
  for (const t of [1, 2] as const) {
    const items = r.priorities.filter((p) => p.tier === t)
    lines.push('', `${TIER_LABELS[t]} (${items.length}):`)
    if (!items.length) lines.push('- None')
    for (const p of items) {
      const c = byId.get(p.cve)
      if (!c) continue
      const kb = c.kbs.length ? ` · ${c.kbs.slice(0, 3).join(', ')}${c.kbs.length > 3 ? ` and ${c.kbs.length - 3} more` : ''}` : ''
      const due = c.kev?.dueDate ? ` · KEV due ${day(c.kev.dueDate)}` : ''
      lines.push(`- ${c.id}: ${c.title} (${FAMILY_LABELS[c.family]})${kb}${due} · Why: ${p.reasons.join('; ')}`)
    }
  }
  const manual = r.cves.filter((c) => c.manualSteps && c.customerAction !== 'not-required')
  if (manual.length) lines.push('', `Manual steps beyond installing the update: ${manual.map((c) => c.id).join(', ')}`)
  if (r.knownIssues.length) {
    lines.push('', `Known issues (${r.knownIssues.length}):`)
    for (const k of r.knownIssues.slice(0, 5)) lines.push(`- ${k.title}${k.status ? ` (${k.status})` : ''}`)
    if (r.knownIssues.length > 5) lines.push(`- and ${r.knownIssues.length - 5} more`)
  }
  lines.push('', 'Suggested rollout:', ...ROLLOUT_RINGS.map((g) => `- ${g.ring} (${g.offset}): ${g.who}`))
  lines.push('', `Details: ${url}`, `${SOURCE_LINE} ${DISCLAIMER}`)
  return lines.join('\n')
}
