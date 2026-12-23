/**
 * Spreadsheet workbench: duplicates (handoff §9). Exact matching on chosen columns, and near matching by edit
 * distance: how many letters must be added, removed or changed to turn one value into the other. No AI.
 */
export type NearOptions = { /** 0.7–1: how alike two values must be. */ alike: number; /** "Smith, Jo" matches "Jo Smith". */ anyOrder: boolean; /** "Ltd" matches "Limited", "&" matches "and". */ business: boolean }
export const DEFAULT_NEAR: NearOptions = { alike: 0.85, anyOrder: true, business: true }
/** A group of rows that look like the same thing. `score` is the lowest likeness that joined it (1 = the same once tidied). */
export type NearGroup = { rows: number[]; score: number }

const BUSINESS: Record<string, string> = { ltd: 'limited', co: 'company', corp: 'corporation', inc: 'incorporated', plc: 'plc', and: '' }

/** The form values are compared in: no capitals, accents, punctuation or extra spaces. */
export function normalise(v: string, o: Pick<NearOptions, 'anyOrder' | 'business'> = { anyOrder: false, business: false }): string {
  let s = v.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’`]/g, '')
  if (o.business) s = s.replace(/&/g, ' and ').replace(/\b(?:p\.l\.c\.?)/g, 'plc')
  let words = s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean)
  if (o.business) words = words.map((w) => BUSINESS[w] ?? w).filter(Boolean)
  if (o.anyOrder) words.sort()
  return words.join(' ')
}

/** Edit distance, or `max + 1` as soon as it's certain to be more than `max`. Only cells within `max` of the diagonal matter. */
export function distance(a: string, b: string, max: number): number {
  if (a === b) return 0
  if (a.length > b.length) [a, b] = [b, a]
  if (b.length - a.length > max) return max + 1
  let from = 0
  let [x, y] = [a.length, b.length]
  while (x > 0 && a.charCodeAt(x - 1) === b.charCodeAt(y - 1)) { x--; y-- }
  while (from < x && a.charCodeAt(from) === b.charCodeAt(from)) from++
  x -= from; y -= from
  if (x === 0) return y
  const row = new Array<number>(y + 1)
  for (let j = 0; j <= y; j++) row[j] = j
  for (let i = 1; i <= x; i++) {
    const lo = Math.max(1, i - max)
    const hi = Math.min(y, i + max)
    const c = a.charCodeAt(from + i - 1)
    let diag = row[lo - 1]
    row[lo - 1] = lo === 1 ? i : max + 1
    let best = row[lo - 1]
    for (let j = lo; j <= hi; j++) {
      const up = j === i + max ? max + 1 : row[j]
      const v = Math.min(up + 1, row[j - 1] + 1, diag + (c === b.charCodeAt(from + j - 1) ? 0 : 1))
      diag = row[j]
      row[j] = v
      if (v < best) best = v
    }
    if (best > max) return max + 1
  }
  return Math.min(row[y], max + 1)
}

export const likeness = (a: string, b: string) => { const n = Math.max(a.length, b.length); return n ? 1 - distance(a, b, n) / n : 1 }

/** Most edits two values may differ by, given the longer one's length. The small extra absorbs 0.15 × 20 = 2.9999…. */
const allowed = (len: number, alike: number) => Math.floor((1 - alike) * len + 1e-9)

/** [start, length] of each piece when a value of length `n` is cut into `k` nearly equal pieces. */
function pieces(n: number, k: number): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0, at = 0; i < k; i++) { const w = Math.floor((n * (i + 1)) / k) - at; out.push([at, w]); at += w }
  return out
}

/**
 * Every pair of different values that are alike enough. If two values are k edits apart and one is cut into k + 1
 * pieces, at least one piece must appear unchanged in the other, within k places of where it was. Looking pieces up in an
 * index finds every pair without comparing everything with everything, so nothing is missed.
 *
 * When most values share long stretches (IDs, or addresses at one company), even that means comparing nearly
 * everything, and the "duplicates" would be most of the column. Past `limit` comparisons it stops and returns null.
 */
export function similarPairs(values: string[], alike: number, limit = Infinity): [number, number, number][] | null {
  let compared = 0
  const order = values.map((_, i) => i).sort((a, b) => values[a].length - values[b].length)
  const index = new Map<string, number[]>()
  const lengths = new Set<number>()
  const cuts = (n: number) => pieces(n, Math.min(n, allowed(Math.floor(n / alike + 1e-9), alike) + 1))
  const out: [number, number, number][] = []
  for (const i of order) {
    const v = values[i]
    const n = v.length
    if (!n) continue
    const k = allowed(n, alike)
    const tried = new Set<number>()
    if (k > 0) for (let l = Math.max(1, n - k); l <= n; l++) {
      if (!lengths.has(l)) continue
      const cl = cuts(l)
      for (let p = 0; p < cl.length; p++) {
        const [at, w] = cl[p]
        for (let s = Math.max(0, at - k); s <= Math.min(n - w, at + k); s++) {
          for (const j of index.get(`${l}|${p}|${v.slice(s, s + w)}`) ?? []) {
            if (tried.has(j)) continue
            tried.add(j)
            if (++compared > limit) return null
            const d = distance(values[j], v, k)
            if (d <= k) out.push([j, i, 1 - d / n])
          }
        }
      }
    }
    lengths.add(n)
    cuts(n).forEach(([at, w], p) => { const key = `${n}|${p}|${v.slice(at, at + w)}`; const list = index.get(key); if (list) list.push(i); else index.set(key, [i]) })
  }
  return out
}

const keyOf = (row: string[], cols: number[], norm: (v: string) => string) => cols.map((c) => norm(row[c] ?? '')).join('\u0001')

/** Rows to remove so each combination of the chosen columns appears once. Rows where all of them are blank stay. */
export function exactDuplicates(rows: string[][], cols: number[], o: { keep: 'first' | 'last'; ignoreCase: boolean }): number[] {
  const norm = (v: string) => { const s = v.replace(/\s+/g, ' ').trim(); return o.ignoreCase ? s.toLowerCase() : s }
  const seen = new Set<string>()
  const drop: number[] = []
  const at = rows.map((_, i) => i)
  if (o.keep === 'last') at.reverse()
  for (const i of at) {
    if (cols.every((c) => !(rows[i][c] ?? '').trim())) continue
    const k = keyOf(rows[i], cols, norm)
    if (seen.has(k)) drop.push(i); else seen.add(k)
  }
  return drop.sort((a, b) => a - b)
}

/** A few seconds of comparing on an ordinary laptop. */
export const NEAR_LIMIT = 6_000_000

/** Groups of rows that look like the same thing, for the reader to review, most alike first. Null: too many values are alike to be useful. */
export function nearDuplicates(rows: string[][], cols: number[], o: NearOptions = DEFAULT_NEAR, limit = NEAR_LIMIT): NearGroup[] | null {
  const byValue = new Map<string, number[]>()
  rows.forEach((r, i) => {
    const v = normalise(cols.map((c) => r[c] ?? '').join(' '), o)
    if (!v) return
    const list = byValue.get(v)
    if (list) list.push(i); else byValue.set(v, [i])
  })
  const values = [...byValue.keys()]
  const parent = values.map((_, i) => i)
  const score = values.map(() => 1)
  const find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i] } return i }
  const pairs = similarPairs(values, o.alike, limit)
  if (!pairs) return null
  for (const [a, b, s] of pairs) {
    const [x, y] = [find(a), find(b)]
    const low = Math.min(score[x], score[y], s)
    if (x !== y) parent[y] = x
    score[x] = low
  }
  const groups = new Map<number, number[]>()
  values.forEach((v, i) => { const g = find(i); const all = groups.get(g); if (all) all.push(...byValue.get(v)!); else groups.set(g, [...byValue.get(v)!]) })
  return [...groups].filter(([, r]) => r.length > 1).map(([g, r]) => ({ rows: r.sort((a, b) => a - b), score: score[g] })).sort((a, b) => b.score - a.score || a.rows[0] - b.rows[0])
}
