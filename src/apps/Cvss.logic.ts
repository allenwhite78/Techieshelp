/** CVSS v3.1 base + temporal scoring (FIRST specification), and CVSS v4.0 vector building. */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'CVSS v3.1 specification (FIRST)', url: 'https://www.first.org/cvss/v3.1/specification-document' },
  { label: 'CVSS v4.0 specification (FIRST)', url: 'https://www.first.org/cvss/v4.0/specification-document' },
]
/** Standards the tool implements, for the About panel. */
export const STANDARDS = ['CVSS v3.1', 'CVSS v4.0']

export type V31 = { AV: 'N' | 'A' | 'L' | 'P'; AC: 'L' | 'H'; PR: 'N' | 'L' | 'H'; UI: 'N' | 'R'; S: 'U' | 'C'; C: 'H' | 'L' | 'N'; I: 'H' | 'L' | 'N'; A: 'H' | 'L' | 'N'; E: 'X' | 'H' | 'F' | 'P' | 'U'; RL: 'X' | 'U' | 'W' | 'T' | 'O'; RC: 'X' | 'C' | 'R' | 'U' }

export const V31_DEFAULT: V31 = { AV: 'N', AC: 'L', PR: 'N', UI: 'N', S: 'U', C: 'H', I: 'H', A: 'H', E: 'X', RL: 'X', RC: 'X' }

const W = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }, AC: { L: 0.77, H: 0.44 }, UI: { N: 0.85, R: 0.62 },
  CIA: { H: 0.56, L: 0.22, N: 0 },
  E: { X: 1, H: 1, F: 0.97, P: 0.94, U: 0.91 }, RL: { X: 1, U: 1, W: 0.97, T: 0.96, O: 0.95 }, RC: { X: 1, C: 1, R: 0.96, U: 0.92 },
}

/** CVSS v3.1 Roundup: smallest number with one decimal place >= input, avoiding float errors. */
export function roundup(x: number): number {
  const i = Math.round(x * 100000)
  return i % 10000 === 0 ? i / 100000 : (Math.floor(i / 10000) + 1) / 10
}

export function score31(v: V31): { base: number; temporal: number; impact: number; exploitability: number } {
  const changed = v.S === 'C'
  const pr = v.PR === 'N' ? 0.85 : v.PR === 'L' ? (changed ? 0.68 : 0.62) : changed ? 0.5 : 0.27
  const iss = 1 - (1 - W.CIA[v.C]) * (1 - W.CIA[v.I]) * (1 - W.CIA[v.A])
  const impact = changed ? 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15) : 6.42 * iss
  const exploitability = 8.22 * W.AV[v.AV] * W.AC[v.AC] * pr * W.UI[v.UI]
  const base = impact <= 0 ? 0 : changed ? roundup(Math.min(1.08 * (impact + exploitability), 10)) : roundup(Math.min(impact + exploitability, 10))
  const temporal = roundup(base * W.E[v.E] * W.RL[v.RL] * W.RC[v.RC])
  return { base, temporal, impact: Math.max(0, impact), exploitability }
}

export const vector31 = (v: V31) => `CVSS:3.1/AV:${v.AV}/AC:${v.AC}/PR:${v.PR}/UI:${v.UI}/S:${v.S}/C:${v.C}/I:${v.I}/A:${v.A}` + (['E', 'RL', 'RC'] as const).filter((k) => v[k] !== 'X').map((k) => `/${k}:${v[k]}`).join('')

export function parse31(s: string): V31 | null {
  const m = s.trim().replace(/^CVSS:3\.[01]\//, '')
  const out: Record<string, string> = { ...V31_DEFAULT }
  const seen = new Set<string>()
  for (const part of m.split('/')) {
    const [k, val] = part.split(':')
    if (!(k in V31_DEFAULT) || !val) return null
    out[k] = val
    seen.add(k)
  }
  for (const k of ['AV', 'AC', 'PR', 'UI', 'S', 'C', 'I', 'A']) if (!seen.has(k)) return null
  const v = out as V31
  const valid = W.AV[v.AV] !== undefined && W.AC[v.AC] !== undefined && ['N', 'L', 'H'].includes(v.PR) && W.UI[v.UI] !== undefined && ['U', 'C'].includes(v.S) && [v.C, v.I, v.A].every((x) => x in W.CIA) && v.E in W.E && v.RL in W.RL && v.RC in W.RC
  return valid ? v : null
}

export function severity(score: number): 'None' | 'Low' | 'Medium' | 'High' | 'Critical' {
  if (score === 0) return 'None'
  if (score < 4) return 'Low'
  if (score < 7) return 'Medium'
  if (score < 9) return 'High'
  return 'Critical'
}

// ── CVSS v4.0 (vector building; scoring needs FIRST's lookup tables, so we link to the official calculator) ──
export type V40 = Record<'AV' | 'AC' | 'AT' | 'PR' | 'UI' | 'VC' | 'VI' | 'VA' | 'SC' | 'SI' | 'SA' | 'E', string>
export const V40_DEFAULT: V40 = { AV: 'N', AC: 'L', AT: 'N', PR: 'N', UI: 'N', VC: 'H', VI: 'H', VA: 'H', SC: 'N', SI: 'N', SA: 'N', E: 'X' }
export const vector40 = (v: V40) => `CVSS:4.0/AV:${v.AV}/AC:${v.AC}/AT:${v.AT}/PR:${v.PR}/UI:${v.UI}/VC:${v.VC}/VI:${v.VI}/VA:${v.VA}/SC:${v.SC}/SI:${v.SI}/SA:${v.SA}${v.E !== 'X' ? `/E:${v.E}` : ''}`
export const firstCalculator40 = (v: V40) => `https://www.first.org/cvss/calculator/4-0#${vector40(v)}`

export type Metric = { key: string; name: string; help: string; options: { v: string; label: string; help: string }[] }

export const METRICS_31: Metric[] = [
  { key: 'AV', name: 'Attack vector', help: 'How the attacker reaches the vulnerable component', options: [{ v: 'N', label: 'Network', help: 'Remotely, across the internet' }, { v: 'A', label: 'Adjacent', help: 'Same LAN, Wi-Fi or Bluetooth range' }, { v: 'L', label: 'Local', help: 'Needs local access or a user to open a file' }, { v: 'P', label: 'Physical', help: 'Needs to touch the device' }] },
  { key: 'AC', name: 'Attack complexity', help: 'Conditions outside the attacker’s control', options: [{ v: 'L', label: 'Low', help: 'Works every time' }, { v: 'H', label: 'High', help: 'Needs a race, special setup or information gathering' }] },
  { key: 'PR', name: 'Privileges required', help: 'Access the attacker needs before attacking', options: [{ v: 'N', label: 'None', help: 'Unauthenticated' }, { v: 'L', label: 'Low', help: 'A normal user account' }, { v: 'H', label: 'High', help: 'Admin rights' }] },
  { key: 'UI', name: 'User interaction', help: 'Whether a user must do something', options: [{ v: 'N', label: 'None', help: 'No user involved' }, { v: 'R', label: 'Required', help: 'A user must click, open or run something' }] },
  { key: 'S', name: 'Scope', help: 'Can it affect components beyond the vulnerable one?', options: [{ v: 'U', label: 'Unchanged', help: 'Impact stays in the same security boundary' }, { v: 'C', label: 'Changed', help: 'Breaks out, e.g. VM escape or XSS into the browser' }] },
  { key: 'C', name: 'Confidentiality', help: 'Data the attacker can read', options: [{ v: 'H', label: 'High', help: 'All data, or very sensitive data' }, { v: 'L', label: 'Low', help: 'Some data, limited control' }, { v: 'N', label: 'None', help: '' }] },
  { key: 'I', name: 'Integrity', help: 'Data the attacker can change', options: [{ v: 'H', label: 'High', help: 'Anything, or critical data' }, { v: 'L', label: 'Low', help: 'Some data, limited control' }, { v: 'N', label: 'None', help: '' }] },
  { key: 'A', name: 'Availability', help: 'Disruption the attacker can cause', options: [{ v: 'H', label: 'High', help: 'Full outage or sustained denial of service' }, { v: 'L', label: 'Low', help: 'Reduced performance' }, { v: 'N', label: 'None', help: '' }] },
]
export const TEMPORAL_31: Metric[] = [
  { key: 'E', name: 'Exploit code maturity', help: '', options: [{ v: 'X', label: 'Not defined', help: '' }, { v: 'H', label: 'High', help: 'Widely available, autonomous' }, { v: 'F', label: 'Functional', help: 'Working exploit exists' }, { v: 'P', label: 'Proof of concept', help: '' }, { v: 'U', label: 'Unproven', help: '' }] },
  { key: 'RL', name: 'Remediation level', help: '', options: [{ v: 'X', label: 'Not defined', help: '' }, { v: 'U', label: 'Unavailable', help: '' }, { v: 'W', label: 'Workaround', help: '' }, { v: 'T', label: 'Temporary fix', help: '' }, { v: 'O', label: 'Official fix', help: '' }] },
  { key: 'RC', name: 'Report confidence', help: '', options: [{ v: 'X', label: 'Not defined', help: '' }, { v: 'C', label: 'Confirmed', help: '' }, { v: 'R', label: 'Reasonable', help: '' }, { v: 'U', label: 'Unknown', help: '' }] },
]
const CIA3 = [{ v: 'H', label: 'High', help: '' }, { v: 'L', label: 'Low', help: '' }, { v: 'N', label: 'None', help: '' }]
export const METRICS_40: Metric[] = [
  { ...METRICS_31[0], options: METRICS_31[0].options },
  { key: 'AC', name: 'Attack complexity', help: 'Security measures the attacker must defeat (e.g. ASLR)', options: [{ v: 'L', label: 'Low', help: '' }, { v: 'H', label: 'High', help: '' }] },
  { key: 'AT', name: 'Attack requirements', help: 'Deployment conditions needed (e.g. a race or a particular config)', options: [{ v: 'N', label: 'None', help: '' }, { v: 'P', label: 'Present', help: '' }] },
  METRICS_31[2],
  { key: 'UI', name: 'User interaction', help: '', options: [{ v: 'N', label: 'None', help: '' }, { v: 'P', label: 'Passive', help: 'User just visits or views something' }, { v: 'A', label: 'Active', help: 'User must click, install or run something' }] },
  { key: 'VC', name: 'Vulnerable system: confidentiality', help: '', options: CIA3 },
  { key: 'VI', name: 'Vulnerable system: integrity', help: '', options: CIA3 },
  { key: 'VA', name: 'Vulnerable system: availability', help: '', options: CIA3 },
  { key: 'SC', name: 'Subsequent systems: confidentiality', help: 'Impact beyond the vulnerable system', options: CIA3 },
  { key: 'SI', name: 'Subsequent systems: integrity', help: '', options: CIA3 },
  { key: 'SA', name: 'Subsequent systems: availability', help: '', options: CIA3 },
  { key: 'E', name: 'Exploit maturity (threat)', help: '', options: [{ v: 'X', label: 'Not defined', help: '' }, { v: 'A', label: 'Attacked', help: 'Exploited in the wild' }, { v: 'P', label: 'POC', help: 'Proof of concept public' }, { v: 'U', label: 'Unreported', help: '' }] },
]
