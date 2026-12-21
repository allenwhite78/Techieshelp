/**
 * Sequence diff for Compare versions (handoff §6). Written for this studio: Myers' O(ND) algorithm for small
 * differences, with a patience-style split on tokens that occur once in each side for large ones, so a long
 * document with scattered edits stays fast. No AI, no models: plain algorithms (handoff §0.1).
 *
 * The result is a list of runs: `eq` (in both), `del` (only in `a`) and `ins` (only in `b`), in document order.
 */

export type Run = { op: 'eq' | 'del' | 'ins'; a: number; b: number; n: number }

/** Above this many cells (n × m), or this many edits, a stretch without unique anchors is one replacement. */
const MYERS_CELLS = 16_000_000
const MAX_EDITS = 3_000

export function diffSeq<T>(a: readonly T[], b: readonly T[], key: (x: T) => string = String): Run[] {
  const ka = a.map(key), kb = b.map(key)
  const out: Run[] = []
  const push = (op: Run['op'], ai: number, bi: number, n: number) => {
    if (n <= 0) return
    const last = out[out.length - 1]
    if (last && last.op === op && last.a + (op === 'ins' ? 0 : last.n) === ai && last.b + (op === 'del' ? 0 : last.n) === bi) last.n += n
    else out.push({ op, a: ai, b: bi, n })
  }
  solve(ka, kb, 0, ka.length, 0, kb.length, push, 0)
  return out
}

type Push = (op: Run['op'], ai: number, bi: number, n: number) => void

function solve(a: string[], b: string[], a0: number, a1: number, b0: number, b1: number, push: Push, depth: number) {
  // Common prefix and suffix.
  let p = 0
  while (a0 + p < a1 && b0 + p < b1 && a[a0 + p] === b[b0 + p]) p++
  let s = 0
  while (a1 - s > a0 + p && b1 - s > b0 + p && a[a1 - 1 - s] === b[b1 - 1 - s]) s++
  push('eq', a0, b0, p)
  const x0 = a0 + p, x1 = a1 - s, y0 = b0 + p, y1 = b1 - s
  middle(a, b, x0, x1, y0, y1, push, depth)
  push('eq', x1, y1, s)
}

function middle(a: string[], b: string[], x0: number, x1: number, y0: number, y1: number, push: Push, depth: number) {
  const n = x1 - x0, m = y1 - y0
  if (!n && !m) return
  if (!n) return push('ins', x0, y0, m)
  if (!m) return push('del', x0, y0, n)
  const replace = () => { push('del', x0, y0, n); push('ins', x1, y0, m) }
  if (n * m <= 4_000_000 || depth > 40) {
    if (n * m > MYERS_CELLS || !myers(a, b, x0, x1, y0, y1, push)) replace()
    return
  }
  // Patience split: tokens unique in both ranges, in increasing order on both sides (longest increasing
  // subsequence). Common words repeat, so runs of 3 words are tried first, then single words, then runs of 8.
  let k = 0, anchors: [number, number][] = []
  for (const g of [3, 1, 8]) { k = g; anchors = uniqueAnchors(a, b, x0, x1, y0, y1, g); if (anchors.length) break }
  if (!anchors.length) {
    if (n * m > MYERS_CELLS || !myers(a, b, x0, x1, y0, y1, push)) replace()
    return
  }
  let pa = x0, pb = y0
  for (const [ia, ib] of anchors) {
    if (ia < pa || ib < pb) continue // overlaps the previous run of k words
    solve(a, b, pa, ia, pb, ib, push, depth + 1)
    push('eq', ia, ib, k)
    pa = ia + k; pb = ib + k
  }
  solve(a, b, pa, x1, pb, y1, push, depth + 1)
}

/** Positions of runs of `k` tokens that occur exactly once in each range, as a longest increasing chain. */
function uniqueAnchors(a: string[], b: string[], x0: number, x1: number, y0: number, y1: number, k: number): [number, number][] {
  const gram = (s: string[], i: number) => (k === 1 ? s[i] : s.slice(i, i + k).join('\u0000'))
  const ca = new Map<string, number>(), cb = new Map<string, number>()
  for (let i = x0; i + k <= x1; i++) { const g = gram(a, i); ca.set(g, ca.has(g) ? -1 : i) }
  for (let j = y0; j + k <= y1; j++) { const g = gram(b, j); cb.set(g, cb.has(g) ? -1 : j) }
  const pairs: [number, number][] = []
  for (const [g, ia] of ca) { if (ia < 0) continue; const jb = cb.get(g); if (jb !== undefined && jb >= 0) pairs.push([ia, jb]) }
  pairs.sort((p, q) => p[0] - q[0])
  // Longest increasing subsequence on the b positions (pairs are already in a order).
  const tails: number[] = [], prev = new Int32Array(pairs.length).fill(-1)
  for (let k = 0; k < pairs.length; k++) {
    let lo = 0, hi = tails.length
    while (lo < hi) { const mid = (lo + hi) >> 1; if (pairs[tails[mid]][1] < pairs[k][1]) lo = mid + 1; else hi = mid }
    if (lo > 0) prev[k] = tails[lo - 1]
    tails[lo] = k
  }
  const out: [number, number][] = []
  for (let k = tails.length ? tails[tails.length - 1] : -1; k >= 0; k = prev[k]) out.push(pairs[k])
  return out.reverse()
}

/**
 * Myers' greedy shortest edit script on a[x0..x1) and b[y0..y1). Each step keeps only the diagonals it reached
 * (k from -d to d), so memory grows with the square of the number of edits, which is capped. Returns false
 * (having emitted nothing) when the cap is reached.
 */
function myers(a: string[], b: string[], x0: number, x1: number, y0: number, y1: number, push: Push): boolean {
  const n = x1 - x0, m = y1 - y0, max = Math.min(n + m, MAX_EDITS), off = max + 1
  const trace: Int32Array[] = []
  const v = new Int32Array(2 * max + 3)
  let found = -1
  for (let d = 0; d <= max && found < 0; d++) {
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1
      let y = x - k
      while (x < n && y < m && a[x0 + x] === b[y0 + y]) { x++; y++ }
      v[off + k] = x
      if (x >= n && y >= m) { found = d; break }
    }
    trace.push(v.slice(off - d - 1, off + d + 2)) // index k + d + 1
  }
  if (found < 0) return false
  const at = (d: number, k: number) => trace[d][k + d + 1]
  // Backtrack into steps, then emit in order.
  const steps: { op: Run['op']; x: number; y: number }[] = []
  let x = n, y = m
  for (let d = found; d > 0; d--) {
    const k = x - y
    const down = k === -d || (k !== d && at(d - 1, k - 1) < at(d - 1, k + 1))
    const pk = down ? k + 1 : k - 1
    const px = at(d - 1, pk), py = px - pk
    while (x > (down ? px : px + 1) && y > (down ? py + 1 : py)) { x--; y--; steps.push({ op: 'eq', x, y }) }
    if (down) { y--; steps.push({ op: 'ins', x, y }) } else { x--; steps.push({ op: 'del', x, y }) }
  }
  while (x > 0 && y > 0) { x--; y--; steps.push({ op: 'eq', x, y }) }
  for (let i = steps.length - 1; i >= 0; i--) push(steps[i].op, x0 + steps[i].x, y0 + steps[i].y, 1)
  return true
}
