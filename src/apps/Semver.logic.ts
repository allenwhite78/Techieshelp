import type { Source } from './kit/sources'

/** npm-style semantic version ranges (node-semver rules): parse, desugar, test and explain. Pure functions. */

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['Semantic Versioning 2.0.0', 'node-semver 7 ranges']
export const SOURCES: Source[] = [
  { label: 'Semantic Versioning 2.0.0', url: 'https://semver.org/spec/v2.0.0.html' },
  { label: 'node-semver', url: 'https://github.com/npm/node-semver' },
]

export type Ver = { major: number; minor: number; patch: number; pre: (string | number)[]; raw: string }
type Op = '<' | '<=' | '>' | '>=' | '='
/** fromX: a lower bound that came from a partial version (2.x, ~2, >=2) or a hyphen range. With pre-releases included, npm starts it at 2.0.0-0. */
export type Comp = { op: Op; v: Ver; fromX?: boolean } | { any: true }

// Semantic Versioning 2.0.0, items 2 and 9: numbers have no leading zeros.
const NUM = '(?:0|[1-9]\\d*)'
const PRE = `(?:${NUM}|\\d*[A-Za-z-][0-9A-Za-z-]*)`
const PRES = `${PRE}(?:\\.${PRE})*`
const BUILD = '(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?'
const VER = new RegExp(`^v?(${NUM})\\.(${NUM})\\.(${NUM})(?:-(${PRES}))?${BUILD}$`)
const XR = `(\\*|x|X|${NUM})`
const PARTIAL = new RegExp(`^v?${XR}(?:\\.${XR}(?:\\.${XR}(?:-(${PRES}))?${BUILD})?)?$`)

export function parseVersion(s: string): Ver | null {
  const m = s.trim().match(VER)
  if (!m) return null
  const n = [m[1], m[2], m[3]].map(Number)
  if (n.some((x) => !Number.isSafeInteger(x))) return null
  const pre = m[4] ? m[4].split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : []
  return { major: n[0], minor: n[1], patch: n[2], pre, raw: s.trim() }
}

const mk = (major: number, minor: number, patch: number, pre: (string | number)[] = []): Ver => ({ major, minor, patch, pre, raw: `${major}.${minor}.${patch}${pre.length ? '-' + pre.join('.') : ''}` })

export function compare(a: Ver, b: Ver): number {
  for (const k of ['major', 'minor', 'patch'] as const) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1
  if (!a.pre.length || !b.pre.length) return a.pre.length === b.pre.length ? 0 : a.pre.length ? -1 : 1
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    const x = a.pre[i]
    const y = b.pre[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (x === y) continue
    if (typeof x === 'number' && typeof y === 'number') return x < y ? -1 : 1
    if (typeof x === 'number') return -1
    if (typeof y === 'number') return 1
    return x < y ? -1 : 1
  }
  return 0
}

type Partial = { major?: number; minor?: number; patch?: number; pre: (string | number)[]; afterX?: boolean }
const isX = (s: string | undefined) => s === undefined || s === '' || s === '*' || s.toLowerCase() === 'x'

function parsePartial(s: string): Partial | null {
  const m = s.match(PARTIAL)
  if (!m) return null
  const num = (x: string | undefined) => (isX(x) ? undefined : Number(x))
  const p: Partial = { major: num(m[1]), minor: num(m[2]), patch: num(m[3]), pre: m[4] ? m[4].split('.').map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : [] }
  // once a part is x, everything after it is x
  if ((p.major === undefined && (p.minor ?? p.patch) !== undefined) || (p.minor === undefined && p.patch !== undefined)) p.afterX = true
  if (p.major === undefined) { p.minor = undefined; p.patch = undefined }
  if (p.minor === undefined) p.patch = undefined
  return p
}

const lower = (p: Partial) => mk(p.major ?? 0, p.minor ?? 0, p.patch ?? 0, p.patch !== undefined ? p.pre : [])
/** Exclusive upper bound for a partial: 1 → 2.0.0-0, 1.2 → 1.3.0-0. */
const upperX = (p: Partial) => (p.minor === undefined ? mk((p.major ?? 0) + 1, 0, 0, [0]) : mk(p.major!, p.minor + 1, 0, [0]))

function desugar(tok: string): Comp[] | null {
  if (tok === '' || tok === '*' || tok.toLowerCase() === 'x') return [{ any: true }]
  const m = tok.match(/^(\^|~>?|<=|>=|<|>|=)?(.*)$/)!
  const op = m[1] ?? ''
  const p = parsePartial(m[2])
  if (!p) return null
  if (p.afterX && op !== '^' && op !== '~' && op !== '~>') return null // npm refuses 1.x.2 and >=1.x.2, but reads ^1.x.2 as ^1
  if (p.major === undefined) {
    if (op === '<' || op === '>') return [{ op: '<', v: mk(0, 0, 0, [0]) }] // matches nothing
    return [{ any: true }]
  }
  const full = p.patch !== undefined
  if (op === '^') {
    const lo: Comp = { op: '>=', v: lower(p), fromX: !full }
    if (p.major > 0 || p.minor === undefined) return [lo, { op: '<', v: mk(p.major + 1, 0, 0, [0]) }]
    if (p.minor > 0 || p.patch === undefined) return [lo, { op: '<', v: mk(0, p.minor + 1, 0, [0]) }]
    return [lo, { op: '<', v: mk(0, 0, p.patch + 1, [0]) }]
  }
  if (op === '~' || op === '~>') {
    return [{ op: '>=', v: lower(p), fromX: !full }, { op: '<', v: p.minor === undefined ? mk(p.major + 1, 0, 0, [0]) : mk(p.major, p.minor + 1, 0, [0]) }]
  }
  if (op === '' || op === '=') {
    if (full) return [{ op: '=', v: lower(p) }]
    return [{ op: '>=', v: lower(p), fromX: true }, { op: '<', v: upperX(p) }]
  }
  if (full) return [{ op: op as Op, v: lower(p) }]
  // operators with partial versions
  if (op === '>') return [{ op: '>=', v: p.minor === undefined ? mk(p.major + 1, 0, 0) : mk(p.major, p.minor + 1, 0), fromX: true }]
  if (op === '>=') return [{ op: '>=', v: lower(p), fromX: true }]
  if (op === '<') return [{ op: '<', v: mk(p.major, p.minor ?? 0, 0, [0]) }]
  return [{ op: '<', v: upperX(p) }] // <=
}

export type Range = { sets: Comp[][] } | { error: string }

export function parseRange(input: string): Range {
  const r = input.trim()
  if (r.length > 1000) return { error: 'That range is too long' }
  const sets: Comp[][] = []
  for (const part of r.split('||')) {
    let s = part.trim().replace(/(\^|~>?|<=|>=|<|>|=)\s+/g, '$1')
    const hy = s.match(/^(\S+)\s+-\s+(\S+)$/)
    if (hy) {
      const a = parsePartial(hy[1])
      const b = parsePartial(hy[2])
      if (!a || !b) return { error: `Can’t read the hyphen range “${part.trim()}”` }
      const set: Comp[] = []
      if (a.major !== undefined) set.push({ op: '>=', v: lower(a), fromX: !a.pre.length })
      if (b.major !== undefined) set.push(b.patch !== undefined ? { op: '<=', v: lower(b) } : { op: '<', v: upperX(b) })
      sets.push(set.length ? set : [{ any: true }])
      continue
    }
    s = s.trim()
    const toks = s ? s.split(/\s+/) : ['']
    const set: Comp[] = []
    for (const t of toks) {
      const d = desugar(t)
      if (!d) return { error: `Can’t read “${t}”. Examples: ^1.2.3, ~1.4, >=2.0.0 <3, 1.x, 1.2.3 - 2.0.0` }
      set.push(...d)
    }
    sets.push(set)
  }
  // as in npm, a range that includes “any version” is just that
  const any = sets.find((set) => set.every((c) => 'any' in c || (c.op === '>=' && c.v.raw === '0.0.0')))
  return { sets: any && sets.length > 1 ? [[{ any: true }]] : sets }
}

function testComp(c: Comp, v: Ver, includePrerelease: boolean): boolean {
  if ('any' in c) return true
  const r = compare(v, c.fromX && includePrerelease ? { ...c.v, pre: [0] } : c.v)
  return { '<': r < 0, '<=': r <= 0, '>': r > 0, '>=': r >= 0, '=': r === 0 }[c.op]
}

export function satisfies(v: Ver, range: Range, includePrerelease = false): boolean {
  if ('error' in range) return false
  return range.sets.some((set) => {
    if (!set.every((c) => testComp(c, v, includePrerelease))) return false
    if (!v.pre.length || includePrerelease) return true
    // a pre-release only matches if a comparator in this set opts in on the same major.minor.patch
    return set.some((c) => !('any' in c) && c.v.pre.length > 0 && !(c.v.pre.length === 1 && c.v.pre[0] === 0 && c.op === '<') && c.v.major === v.major && c.v.minor === v.minor && c.v.patch === v.patch)
  })
}

export function desugared(range: Range): string {
  if ('error' in range) return ''
  return range.sets.map((set) => set.map((c) => ('any' in c ? '*' : `${c.op === '=' ? '' : c.op}${c.v.raw}`)).join(' ')).join(' || ')
}

const WORDS: Record<Op, string> = { '>=': 'at least', '>': 'above', '<': 'below', '<=': 'at most', '=': 'exactly' }

export function explain(range: Range): string {
  if ('error' in range) return ''
  const sets = range.sets.map((set) => {
    if (set.every((c) => 'any' in c)) return 'any version'
    return set.filter((c) => !('any' in c)).map((c) => {
      const cc = c as { op: Op; v: Ver }
      const sentinel = cc.op === '<' && cc.v.pre.length === 1 && cc.v.pre[0] === 0
      return `${WORDS[cc.op]} ${sentinel ? cc.v.raw.replace(/-0$/, '') : cc.v.raw}`
    }).join(' and ')
  })
  return sets.join(', or ') + '. Pre-releases only match when the range names one on the same version.'
}

export function maxSatisfying(versions: Ver[], range: Range, inc = false): Ver | null {
  return versions.filter((v) => satisfies(v, range, inc)).sort(compare).pop() ?? null
}
