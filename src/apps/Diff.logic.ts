/** Line diff (LCS) and structural JSON/YAML diff. */
import YAML from 'yaml'

export type Op = { type: 'same' | 'add' | 'del'; a?: number; b?: number; text: string }
export type LineOpts = { ignoreWhitespace: boolean; ignoreCase: boolean; sortLines: boolean; ignoreBlank: boolean }

export function diffLines(left: string, right: string, o: LineOpts): Op[] {
  const prep = (s: string) => {
    let lines = s.replace(/\r\n?/g, '\n').split('\n')
    if (o.ignoreBlank) lines = lines.filter((l) => l.trim())
    if (o.sortLines) lines = [...lines].sort((x, y) => x.localeCompare(y))
    return lines
  }
  const A = prep(left), B = prep(right)
  const key = (s: string) => { let k = o.ignoreWhitespace ? s.replace(/\s+/g, ' ').trim() : s; if (o.ignoreCase) k = k.toLowerCase(); return k }
  const a = A.map(key), b = B.map(key)
  // trim common prefix/suffix, then LCS on the middle (fine for config-sized files)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length, endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB-- }
  const n = endA - start, m = endB - start
  if (n * m > 25_000_000) throw new Error('Files are too different to compare in the browser (try “Sort lines” or a smaller section).')
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[start + i] === b[start + j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const ops: Op[] = []
  for (let k = 0; k < start; k++) ops.push({ type: 'same', a: k + 1, b: k + 1, text: B[k] })
  let i = 0, j = 0
  while (i < n || j < m) {
    if (i < n && j < m && a[start + i] === b[start + j]) { ops.push({ type: 'same', a: start + i + 1, b: start + j + 1, text: B[start + j] }); i++; j++ }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { ops.push({ type: 'add', b: start + j + 1, text: B[start + j] }); j++ }
    else { ops.push({ type: 'del', a: start + i + 1, text: A[start + i] }); i++ }
  }
  for (let k = 0; k < a.length - endA; k++) ops.push({ type: 'same', a: endA + k + 1, b: endB + k + 1, text: B[endB + k] })
  return ops
}

export function unified(ops: Op[], context = 3, nameA = 'left', nameB = 'right'): string {
  const changed = ops.map((o, i) => (o.type !== 'same' ? i : -1)).filter((i) => i >= 0)
  if (!changed.length) return ''
  const out = [`--- ${nameA}`, `+++ ${nameB}`]
  let i = 0
  while (i < changed.length) {
    const from = Math.max(0, changed[i] - context)
    let to = Math.min(ops.length - 1, changed[i] + context)
    while (i + 1 < changed.length && changed[i + 1] - context <= to + 1) { i++; to = Math.min(ops.length - 1, changed[i] + context) }
    const hunk = ops.slice(from, to + 1)
    const aStart = hunk.find((o) => o.a)?.a ?? 0, bStart = hunk.find((o) => o.b)?.b ?? 0
    out.push(`@@ -${aStart},${hunk.filter((o) => o.type !== 'add').length} +${bStart},${hunk.filter((o) => o.type !== 'del').length} @@`)
    for (const o of hunk) out.push((o.type === 'add' ? '+' : o.type === 'del' ? '-' : ' ') + o.text)
    i++
  }
  return out.join('\n')
}

export type Change = { path: string; kind: 'added' | 'removed' | 'changed'; from?: unknown; to?: unknown }

export function parseStructured(s: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try { return { ok: true, value: JSON.parse(s) } } catch { /* try YAML */ }
  try { return { ok: true, value: YAML.parse(s) } } catch (e) { return { ok: false, error: (e as Error).message.split('\n')[0] } }
}

export function structuralDiff(a: unknown, b: unknown, path = ''): Change[] {
  const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
  if (isObj(a) && isObj(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()
    return keys.flatMap((k) => {
      const p = path ? `${path}.${k}` : k
      if (!(k in a)) return [{ path: p, kind: 'added' as const, to: b[k] }]
      if (!(k in b)) return [{ path: p, kind: 'removed' as const, from: a[k] }]
      return structuralDiff(a[k], b[k], p)
    })
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const len = Math.max(a.length, b.length)
    return Array.from({ length: len }, (_, i) => {
      const p = `${path}[${i}]`
      if (i >= a.length) return [{ path: p, kind: 'added' as const, to: b[i] }]
      if (i >= b.length) return [{ path: p, kind: 'removed' as const, from: a[i] }]
      return structuralDiff(a[i], b[i], p)
    }).flat()
  }
  return JSON.stringify(a) === JSON.stringify(b) ? [] : [{ path: path || '(root)', kind: 'changed', from: a, to: b }]
}
