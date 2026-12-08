/**
 * Deterministic guidance rules (handoff B.5). No AI, no judgement calls: every output follows from the data.
 *
 * Tiers:
 *  1. Patch now: exploited in the wild (MSRC "Exploited: Yes" or listed in CISA KEV).
 *  2. Patch this week: Critical remote code execution, "Exploitation More Likely", or publicly disclosed.
 *     CVEs that need steps beyond installing the update are pinned here too, because those are the ones missed.
 *  3. Patch in your normal cycle: everything else.
 * Cloud-service CVEs that Microsoft marks "Customer Action Required: No" need nothing from you and are left
 * out of the tiers. Inside a tier: exposure (internet-facing or high-value server roles) first, then CVSS.
 */
import { exposureOf } from './families'
import type { Cve, Priority } from './types'

export type Tier = 1 | 2 | 3

export const TIER_LABELS: Record<Tier, string> = {
  1: 'Patch now',
  2: 'Patch this week',
  3: 'Patch in your normal cycle',
}

export function tierOf(c: Cve): { tier: Tier; reasons: string[] } {
  const reasons: string[] = []
  if (c.exploited) reasons.push('Microsoft reports exploitation in the wild')
  if (c.kev) reasons.push(`Listed in CISA's Known Exploited Vulnerabilities catalogue${c.kev.dueDate ? ` (US federal due date ${c.kev.dueDate})` : ''}`)
  if (reasons.length) return { tier: 1, reasons }
  if (c.severity === 'Critical' && /Remote Code Execution/i.test(c.impact ?? '')) reasons.push('Critical remote code execution')
  if (c.exploitability && /More Likely/i.test(c.exploitability)) reasons.push('Microsoft rates exploitation more likely')
  if (c.disclosed) reasons.push('Publicly disclosed before the fix')
  if (c.manualSteps) reasons.push('Needs steps beyond installing the update')
  if (reasons.length) return { tier: 2, reasons }
  return { tier: 3, reasons: [] }
}

/** Priorities for every CVE that needs action, sorted by tier, then exposure, then CVSS, then id. */
export function prioritise(cves: Cve[]): Priority[] {
  const rows = cves
    .filter((c) => c.customerAction !== 'not-required')
    .map((c) => {
      const { tier, reasons } = tierOf(c)
      const exp = exposureOf(`${c.title} ${c.tag ?? ''}`)
      return { tier, cve: c.id, reasons, exposure: exp?.label ?? null, _rank: exp?.rank ?? 99, _cvss: c.cvss ?? 0 }
    })
  rows.sort((a, b) => a.tier - b.tier || a._rank - b._rank || b._cvss - a._cvss || a.cve.localeCompare(b.cve))
  return rows.map(({ _rank, _cvss, ...p }) => p)
}

/** "10.0.26100.9974" → "26100.9974", the CurrentBuild.UBR form that the registry check prints. */
export function buildUbr(build: string | null): string | null {
  if (!build) return null
  const m = /^(?:10\.0\.|6\.[23]\.)?(\d{4,5})\.(\d+)$/.exec(build.trim())
  return m ? `${m[1]}.${m[2]}` : null
}

/** PowerShell check for a Windows build, generated from the data. */
export function windowsVerifySnippet(build: string | null, kb: string | null): string | null {
  const ubr = buildUbr(build)
  if (!ubr) return null
  const [major, minor] = ubr.split('.')
  const lines = [
    `# Patched if this prints True (needs build ${ubr} or later)`,
    `$v = Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion'`,
    `[int]$v.CurrentBuild -eq ${major} -and [int]$v.UBR -ge ${minor}`,
  ]
  if (kb) lines.push('', `# Or look for the update itself (may not list every update type)`, `Get-HotFix -Id ${kb}`)
  return lines.join('\n')
}

/** The general ring pattern. Static and curated; shown as a pattern, not as advice for a given month. */
export const ROLLOUT_RINGS = [
  { ring: 'Pilot', offset: 'Day 0–2', who: 'IT staff and a few volunteers on each hardware model and key app' },
  { ring: 'Broad', offset: 'Day 3–7', who: 'Most user devices, once the pilot shows no problems' },
  { ring: 'Servers', offset: 'Day 7–14', who: 'Servers in maintenance windows, least critical first, with backups or snapshots taken' },
] as const
