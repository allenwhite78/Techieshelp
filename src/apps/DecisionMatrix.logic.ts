/** Weighted decision matrix: scores, ranking, sensitivity and exports. Pure functions. */

export type Criterion = { name: string; weight: number } // weight 0–10
export type Matrix = { title: string; criteria: Criterion[]; options: string[]; scores: number[][] } // scores[option][criterion], 0–5

export const SAMPLE: Matrix = {
  title: 'Service desk tool: build vs buy',
  criteria: [
    { name: 'Fits our processes', weight: 8 },
    { name: 'Total cost over 3 years', weight: 7 },
    { name: 'Time to go live', weight: 5 },
    { name: 'Integration with Entra ID and Teams', weight: 6 },
    { name: 'Vendor or team support', weight: 4 },
    { name: 'Security and compliance', weight: 7 },
  ],
  options: ['Build in-house', 'Contoso ServiceHub (SaaS)', 'Fabrikam Desk (self-hosted)'],
  scores: [
    [5, 2, 1, 4, 2, 3],
    [4, 3, 5, 5, 4, 4],
    [3, 4, 3, 3, 3, 3],
  ],
}

export const MAX_SCORE = 5

export type Result = { option: string; index: number; total: number; pct: number; rank: number; contributions: number[] }

export function score(m: Matrix, weights = m.criteria.map((c) => c.weight)): Result[] {
  const wsum = weights.reduce((a, w) => a + Math.max(0, w), 0) || 1
  const rows = m.options.map((option, i) => {
    const contributions = m.criteria.map((_, j) => (Math.max(0, weights[j]) * clamp(m.scores[i]?.[j] ?? 0)) / (wsum * MAX_SCORE) * 100)
    const pct = contributions.reduce((a, b) => a + b, 0)
    return { option, index: i, total: pct, pct, rank: 0, contributions }
  })
  const sorted = [...rows].sort((a, b) => b.pct - a.pct)
  sorted.forEach((r, k) => { r.rank = k > 0 && Math.abs(r.pct - sorted[k - 1].pct) < 1e-9 ? sorted[k - 1].rank : k + 1 })
  return rows
}

const clamp = (n: number) => Math.min(MAX_SCORE, Math.max(0, Number.isFinite(n) ? n : 0))

export function winner(m: Matrix, weights?: number[]) {
  const r = score(m, weights)
  return r.reduce((best, x) => (x.pct > best.pct ? x : best), r[0])
}

/**
 * For each criterion: does the winner change if that weight is removed or doubled?
 * A robust decision survives both.
 */
export function sensitivity(m: Matrix) {
  if (m.options.length < 2) return []
  const base = winner(m).index
  return m.criteria.map((c, j) => {
    const w = m.criteria.map((x) => x.weight)
    const zero = [...w]; zero[j] = 0
    const dbl = [...w]; dbl[j] = Math.min(20, w[j] * 2 || 2)
    const z = winner(m, zero).index
    const d = winner(m, dbl).index
    return { criterion: c.name, ifRemoved: z !== base ? m.options[z] : null, ifDoubled: d !== base ? m.options[d] : null }
  })
}

/** Gap between first and second place, in percentage points. Under 5 points is a near tie. */
export function margin(m: Matrix): number {
  const r = score(m).map((x) => x.pct).sort((a, b) => b - a)
  return r.length > 1 ? r[0] - r[1] : 100
}

export function check(m: Matrix): string[] {
  const out: string[] = []
  if (m.options.length < 2) out.push('Add at least two options to compare.')
  if (!m.criteria.length) out.push('Add at least one criterion.')
  if (m.criteria.length && m.criteria.every((c) => c.weight <= 0)) out.push('Give at least one criterion a weight above 0.')
  const names = m.options.map((o) => o.trim().toLowerCase())
  if (new Set(names).size !== names.length) out.push('Two options have the same name.')
  return out
}

const esc = (s: string) => s.replace(/\|/g, '\\|')
const csv = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

export function toMarkdown(m: Matrix): string {
  const r = score(m)
  const head = `| Criterion | Weight | ${m.options.map(esc).join(' | ')} |`
  const sep = `|---|---|${m.options.map(() => '---').join('|')}|`
  const body = m.criteria.map((c, j) => `| ${esc(c.name)} | ${c.weight} | ${m.options.map((_, i) => m.scores[i]?.[j] ?? 0).join(' | ')} |`)
  const total = `| **Weighted score** | | ${r.map((x) => `**${x.pct.toFixed(1)}%** (#${x.rank})`).join(' | ')} |`
  const w = winner(m)
  return [`# ${m.title || 'Decision matrix'}`, '', `Scores are 0–${MAX_SCORE}. Weighted score = Σ(weight × score) ÷ (Σ weights × ${MAX_SCORE}).`, '', head, sep, ...body, total, '', `**Recommendation:** ${w.option}, ahead by ${margin(m).toFixed(1)} points.`].join('\n')
}

export function toCsv(m: Matrix): string {
  const r = score(m)
  const rows = [['Criterion', 'Weight', ...m.options], ...m.criteria.map((c, j) => [c.name, String(c.weight), ...m.options.map((_, i) => String(m.scores[i]?.[j] ?? 0))]), ['Weighted score %', '', ...r.map((x) => x.pct.toFixed(1))]]
  return rows.map((row) => row.map(csv).join(',')).join('\n')
}
