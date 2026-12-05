/**
 * A small jq interpreter (the commonly used subset) and a JSONPath evaluator. Pure functions, no eval.
 * jq: . .a .a.b .[0] .[] .[2:4] .a? .. | , // and or not == != < <= > >= + - * / %
 *     [..] {a, b: .c} (..) if-then-else-end, string/number literals, and the builtins in BUILTINS.
 */

type J = unknown
type Tok = { t: string; v?: string | number }
type Node =
  | { k: 'id' } | { k: 'rec' } | { k: 'lit'; v: J } | { k: 'field'; of: Node; name: string; opt: boolean }
  | { k: 'index'; of: Node; idx: Node; opt: boolean } | { k: 'slice'; of: Node; from?: Node; to?: Node } | { k: 'iter'; of: Node; opt: boolean }
  | { k: 'pipe'; a: Node; b: Node } | { k: 'comma'; a: Node; b: Node } | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'arr'; e?: Node } | { k: 'obj'; entries: { key: Node | string; val?: Node }[] } | { k: 'call'; name: string; args: Node[] }
  | { k: 'if'; c: Node; t: Node; e?: Node } | { k: 'neg'; e: Node }

class JqError extends Error {}
const MAX_OUT = 10000

function lex(s: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (/\s/.test(c)) { i++; continue }
    if (c === '#') { while (i < s.length && s[i] !== '\n') i++; continue }
    if (c === '"') {
      let j = i + 1, str = ''
      while (j < s.length && s[j] !== '"') { if (s[j] === '\\') { const n = s[j + 1]; str += n === 'n' ? '\n' : n === 't' ? '\t' : n; j += 2 } else str += s[j++] }
      if (j >= s.length) throw new JqError('Unterminated string')
      out.push({ t: 'str', v: str }); i = j + 1; continue
    }
    const num = s.slice(i).match(/^\d+(\.\d+)?([eE][+-]?\d+)?/)
    if (num) { out.push({ t: 'num', v: Number(num[0]) }); i += num[0].length; continue }
    const two = s.slice(i, i + 2)
    if (['..', '==', '!=', '<=', '>=', '//'].includes(two)) { out.push({ t: two }); i += 2; continue }
    const id = s.slice(i).match(/^[A-Za-z_][\w]*/)
    if (id) { out.push({ t: 'ident', v: id[0] }); i += id[0].length; continue }
    if ('.[](){},:;|<>+-*/%?$'.includes(c)) { out.push({ t: c }); i++; continue }
    throw new JqError(`Unexpected character “${c}”`)
  }
  out.push({ t: 'eof' })
  return out
}

function parser(toks: Tok[]) {
  let p = 0
  const peek = () => toks[p]
  const eat = (t: string) => { if (toks[p].t !== t) throw new JqError(`Expected “${t}” but found “${toks[p].v ?? toks[p].t}”`); return toks[p++] }
  const is = (t: string, v?: string) => toks[p].t === t && (v === undefined || toks[p].v === v)

  const pipe = (): Node => { let a = comma(); while (is('|')) { p++; a = { k: 'pipe', a, b: comma() } } return a }
  const comma = (): Node => { let a = alt(); while (is(',')) { p++; a = { k: 'comma', a, b: alt() } } return a }
  const alt = (): Node => { let a = or(); while (is('//')) { p++; a = { k: 'bin', op: '//', a, b: or() } } return a }
  const or = (): Node => { let a = and(); while (is('ident', 'or')) { p++; a = { k: 'bin', op: 'or', a, b: and() } } return a }
  const and = (): Node => { let a = cmp(); while (is('ident', 'and')) { p++; a = { k: 'bin', op: 'and', a, b: cmp() } } return a }
  const cmp = (): Node => { const a = add(); for (const op of ['==', '!=', '<=', '>=', '<', '>']) if (is(op)) { p++; return { k: 'bin', op, a, b: add() } } return a }
  const add = (): Node => { let a = mul(); while (is('+') || is('-')) { const op = toks[p++].t; a = { k: 'bin', op, a, b: mul() } } return a }
  const mul = (): Node => { let a = unary(); while (is('*') || is('/') || is('%')) { const op = toks[p++].t; a = { k: 'bin', op, a, b: unary() } } return a }
  const unary = (): Node => (is('-') ? (p++, { k: 'neg', e: postfix(primary()) }) : postfix(primary()))

  function postfix(of: Node): Node {
    for (;;) {
      if (is('.') && (toks[p + 1].t === 'ident' || toks[p + 1].t === 'str')) { p++; const name = String(toks[p++].v); const opt = is('?') ? (p++, true) : false; of = { k: 'field', of, name, opt }; continue }
      if (is('.') && toks[p + 1].t === '[') { p++; continue }
      if (is('[')) {
        p++
        if (is(']')) { p++; const opt = is('?') ? (p++, true) : false; of = { k: 'iter', of, opt }; continue }
        if (is(':')) { p++; const to = pipe(); eat(']'); of = { k: 'slice', of, to }; continue }
        const idx = pipe()
        if (is(':')) { p++; const to = is(']') ? undefined : pipe(); eat(']'); of = { k: 'slice', of, from: idx, to }; continue }
        eat(']'); const opt = is('?') ? (p++, true) : false
        of = { k: 'index', of, idx, opt }; continue
      }
      if (is('?')) { p++; continue }
      return of
    }
  }

  function primary(): Node {
    const t = peek()
    if (t.t === '..') { p++; return { k: 'rec' } }
    if (t.t === '.') {
      p++
      if (is('ident') || is('str')) { const name = String(toks[p++].v); const opt = is('?') ? (p++, true) : false; return { k: 'field', of: { k: 'id' }, name, opt } }
      return { k: 'id' }
    }
    if (t.t === 'num' || t.t === 'str') { p++; return { k: 'lit', v: t.v } }
    if (t.t === '(') { p++; const e = pipe(); eat(')'); return e }
    if (t.t === '[') { p++; if (is(']')) { p++; return { k: 'arr' } } const e = pipe(); eat(']'); return { k: 'arr', e } }
    if (t.t === '{') {
      p++
      const entries: { key: Node | string; val?: Node }[] = []
      while (!is('}')) {
        let key: Node | string
        if (is('ident') || is('str')) key = String(toks[p++].v)
        else if (is('(')) { p++; key = pipe(); eat(')') }
        else throw new JqError('Object keys must be names, "strings" or (expressions)')
        let val: Node | undefined
        if (is(':')) { p++; val = alt() }
        entries.push({ key, val })
        if (!is('}')) eat(',')
      }
      p++
      return { k: 'obj', entries }
    }
    if (t.t === 'ident') {
      const name = String(t.v); p++
      if (name === 'true' || name === 'false') return { k: 'lit', v: name === 'true' }
      if (name === 'null') return { k: 'lit', v: null }
      if (name === 'if') {
        const c = pipe(); if (!is('ident', 'then')) throw new JqError('Expected then'); p++
        const th = pipe(); let e: Node | undefined
        if (is('ident', 'elif')) { toks[p] = { t: 'ident', v: 'if' }; e = primary(); return { k: 'if', c, t: th, e } }
        if (is('ident', 'else')) { p++; e = pipe() }
        if (!is('ident', 'end')) throw new JqError('Expected end'); p++
        return { k: 'if', c, t: th, e }
      }
      const args: Node[] = []
      if (is('(')) { p++; args.push(pipe()); while (is(';')) { p++; args.push(pipe()) } eat(')') }
      if (!(name in BUILTINS)) throw new JqError(`Unknown function ${name}/${args.length}`)
      return { k: 'call', name, args }
    }
    throw new JqError(`Unexpected “${t.v ?? t.t}”`)
  }

  const ast = pipe()
  if (!is('eof')) throw new JqError(`Unexpected “${toks[p].v ?? toks[p].t}”`)
  return ast
}

const type = (v: J) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v)
const truthy = (v: J) => v !== null && v !== false
function cmpVals(a: J, b: J): number {
  const order = ['null', 'boolean', 'number', 'string', 'array', 'object']
  const ta = order.indexOf(type(a)), tb = order.indexOf(type(b))
  if (ta !== tb) return ta - tb
  if (typeof a === 'number' || typeof a === 'string' || typeof a === 'boolean') return a < (b as typeof a) ? -1 : a > (b as typeof a) ? 1 : 0
  return JSON.stringify(a) < JSON.stringify(b) ? -1 : JSON.stringify(a) > JSON.stringify(b) ? 1 : 0
}
const eq = (a: J, b: J) => cmpVals(a, b) === 0 && JSON.stringify(a) === JSON.stringify(b)

type Fn = (args: Node[], v: J, ev: (n: Node, v: J) => J[]) => J[]
const one = (f: (v: J) => J): Fn => (_a, v) => [f(v)]
const arr = (v: J, name: string): J[] => { if (!Array.isArray(v)) throw new JqError(`${name} needs an array, got ${type(v)}`); return v }
const byKey = (args: Node[], v: J, ev: (n: Node, v: J) => J[]) => arr(v, 'sort_by').map((x) => ({ x, k: ev(args[0], x) }))

export const BUILTINS: Record<string, Fn> = {
  length: one((v) => (v === null ? 0 : typeof v === 'string' || Array.isArray(v) ? v.length : typeof v === 'object' ? Object.keys(v as object).length : typeof v === 'number' ? Math.abs(v) : (() => { throw new JqError('boolean has no length') })())),
  keys: one((v) => (Array.isArray(v) ? v.map((_, i) => i) : Object.keys(v as object).sort())),
  values: (_a, v) => (truthy(v) ? [v] : []),
  map: (a, v, ev) => [arr(v, 'map').flatMap((x) => ev(a[0], x))],
  select: (a, v, ev) => (ev(a[0], v).some(truthy) ? [v] : []),
  empty: () => [],
  not: one((v) => !truthy(v)),
  type: one(type),
  add: one((v) => arr(v, 'add').reduce((acc: J, x) => (acc === null ? x : plus(acc, x)), null)),
  sort: one((v) => [...arr(v, 'sort')].sort(cmpVals)),
  sort_by: (a, v, ev) => [byKey(a, v, ev).sort((p, q) => cmpVals(p.k, q.k)).map((x) => x.x)],
  group_by: (a, v, ev) => { const g: { k: J[]; xs: J[] }[] = []; for (const x of byKey(a, v, ev).sort((p, q) => cmpVals(p.k, q.k))) { const last = g[g.length - 1]; if (last && eq(last.k, x.k)) last.xs.push(x.x); else g.push({ k: x.k, xs: [x.x] }) } return [g.map((x) => x.xs)] },
  unique: one((v) => [...arr(v, 'unique')].sort(cmpVals).filter((x, i, s) => i === 0 || !eq(x, s[i - 1]))),
  unique_by: (a, v, ev) => { const seen: J[] = []; const out: J[] = []; for (const x of byKey(a, v, ev).sort((p, q) => cmpVals(p.k, q.k))) if (!seen.some((s) => eq(s, x.k))) { seen.push(x.k); out.push(x.x) } return [out] },
  min: one((v) => [...arr(v, 'min')].sort(cmpVals)[0] ?? null),
  max: one((v) => [...arr(v, 'max')].sort(cmpVals).pop() ?? null),
  min_by: (a, v, ev) => [byKey(a, v, ev).sort((p, q) => cmpVals(p.k, q.k))[0]?.x ?? null],
  max_by: (a, v, ev) => [byKey(a, v, ev).sort((p, q) => cmpVals(p.k, q.k)).pop()?.x ?? null],
  reverse: one((v) => (typeof v === 'string' ? [...v].reverse().join('') : [...arr(v, 'reverse')].reverse())),
  first: (a, v, ev) => (a.length ? ev(a[0], v).slice(0, 1) : [arr(v, 'first')[0] ?? null]),
  last: (a, v, ev) => (a.length ? ev(a[0], v).slice(-1) : [arr(v, 'last').at(-1) ?? null]),
  limit: (a, v, ev) => { const n = Number(ev(a[0], v)[0]); return ev(a[1], v).slice(0, n) },
  flatten: one((v) => (arr(v, 'flatten') as J[]).flat(Infinity)),
  to_entries: one((v) => Object.entries(v as object).map(([key, value]) => ({ key, value }))),
  from_entries: one((v) => Object.fromEntries(arr(v, 'from_entries').map((e) => { const o = e as Record<string, J>; return [String(o.key ?? o.k ?? o.name ?? o.Name ?? o.Key), o.value ?? o.v ?? o.Value ?? null] }))),
  with_entries: (a, v, ev) => [BUILTINS.from_entries([], arr(BUILTINS.map(a, BUILTINS.to_entries([], v, ev)[0], ev)[0], 'with_entries'), ev)[0]],
  has: (a, v, ev) => ev(a[0], v).map((k) => (Array.isArray(v) ? Number(k) < v.length : Object.prototype.hasOwnProperty.call(v ?? {}, String(k)))),
  contains: (a, v, ev) => ev(a[0], v).map((b) => contains(v, b)),
  tostring: one((v) => (typeof v === 'string' ? v : JSON.stringify(v))),
  tonumber: one((v) => { const n = Number(v); if (Number.isNaN(n)) throw new JqError(`Cannot parse “${v}” as a number`); return n }),
  ascii_downcase: one((v) => String(v).toLowerCase()),
  ascii_upcase: one((v) => String(v).toUpperCase()),
  join: (a, v, ev) => ev(a[0], v).map((sep) => arr(v, 'join').map((x) => (x === null ? '' : String(x))).join(String(sep))),
  split: (a, v, ev) => ev(a[0], v).map((sep) => String(v).split(String(sep))),
  test: (a, v, ev) => ev(a[0], v).map((re) => safeRegex(String(re), ev(a[1] ?? { k: 'lit', v: '' }, v)[0] as string).test(String(v))),
  startswith: (a, v, ev) => ev(a[0], v).map((s) => String(v).startsWith(String(s))),
  endswith: (a, v, ev) => ev(a[0], v).map((s) => String(v).endsWith(String(s))),
  ltrimstr: (a, v, ev) => ev(a[0], v).map((s) => (typeof v === 'string' && v.startsWith(String(s)) ? v.slice(String(s).length) : v)),
  rtrimstr: (a, v, ev) => ev(a[0], v).map((s) => (typeof v === 'string' && v.endsWith(String(s)) ? v.slice(0, -String(s).length) : v)),
  any: (a, v, ev) => [a.length ? arr(v, 'any').some((x) => ev(a[0], x).some(truthy)) : arr(v, 'any').some(truthy)],
  all: (a, v, ev) => [a.length ? arr(v, 'all').every((x) => ev(a[0], x).some(truthy)) : arr(v, 'all').every(truthy)],
  range: (a, v, ev) => { const n = Number(ev(a[0], v)[0]); if (n > MAX_OUT) throw new JqError('range is too large'); return Array.from({ length: Math.max(0, n) }, (_, i) => i) },
  tojson: one((v) => JSON.stringify(v)),
  fromjson: one((v) => JSON.parse(String(v))),
  floor: one((v) => Math.floor(Number(v))),
  round: one((v) => Math.round(Number(v))),
  ascii: one((v) => String.fromCharCode(Number(v))),
  paths: (_a, v) => allPaths(v),
  numbers: (_a, v) => (typeof v === 'number' ? [v] : []),
  strings: (_a, v) => (typeof v === 'string' ? [v] : []),
  booleans: (_a, v) => (typeof v === 'boolean' ? [v] : []),
  nulls: (_a, v) => (v === null ? [v] : []),
  arrays: (_a, v) => (Array.isArray(v) ? [v] : []),
  objects: (_a, v) => (type(v) === 'object' ? [v] : []),
  scalars: (_a, v) => (v === null || typeof v !== 'object' ? [v] : []),
  del: () => { throw new JqError('del() isn’t supported in this playground') },
}

function contains(a: J, b: J): boolean {
  if (typeof a === 'string' && typeof b === 'string') return a.includes(b)
  if (Array.isArray(a) && Array.isArray(b)) return b.every((x) => a.some((y) => contains(y, x)))
  if (a && b && typeof a === 'object' && typeof b === 'object') return Object.entries(b as object).every(([k, x]) => k in (a as object) && contains((a as Record<string, J>)[k], x))
  return eq(a, b)
}
function safeRegex(re: string, flags: string) {
  if (re.length > 500) throw new JqError('Regex too long')
  try { return new RegExp(re, (flags || '').replace(/[^gimsux]/g, '').replace('x', '')) } catch { throw new JqError(`Invalid regex: ${re}`) }
}
function allPaths(v: J, prefix: (string | number)[] = [], out: J[] = []): J[] {
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v as object)) { const p = [...prefix, Array.isArray(v) ? Number(k) : k]; out.push(p); allPaths(x, p, out) }
  return out
}
function plus(a: J, b: J): J {
  if (a === null) return b
  if (b === null) return a
  if (typeof a === 'number' && typeof b === 'number') return a + b
  if (typeof a === 'string' && typeof b === 'string') return a + b
  if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b]
  if (type(a) === 'object' && type(b) === 'object') return { ...(a as object), ...(b as object) }
  throw new JqError(`Cannot add ${type(a)} and ${type(b)}`)
}

function evaluate(n: Node, v: J, budget: { n: number }): J[] {
  if (++budget.n > 200000) throw new JqError('The query is too expensive to run here')
  const ev = (x: Node, y: J) => evaluate(x, y, budget)
  switch (n.k) {
    case 'id': return [v]
    case 'lit': return [n.v]
    case 'rec': { const out: J[] = []; const walk = (x: J) => { out.push(x); if (x && typeof x === 'object') Object.values(x as object).forEach(walk) }; walk(v); return out }
    case 'field': return ev(n.of, v).flatMap((x) => {
      if (x === null) return [null]
      if (typeof x !== 'object' || Array.isArray(x)) { if (n.opt) return []; throw new JqError(`Cannot index ${type(x)} with "${n.name}"`) }
      return [(x as Record<string, J>)[n.name] ?? null]
    })
    case 'index': return ev(n.of, v).flatMap((x) => ev(n.idx, v).flatMap((i) => {
      if (x === null) return [null]
      if (Array.isArray(x) && typeof i === 'number') return [x[i < 0 ? x.length + i : i] ?? null]
      if (x && typeof x === 'object' && !Array.isArray(x) && typeof i === 'string') return [(x as Record<string, J>)[i] ?? null]
      if (n.opt) return []
      throw new JqError(`Cannot index ${type(x)} with ${type(i)}`)
    }))
    case 'slice': return ev(n.of, v).map((x) => {
      if (x === null) return null
      if (!Array.isArray(x) && typeof x !== 'string') throw new JqError(`Cannot slice ${type(x)}`)
      const from = n.from ? Number(ev(n.from, v)[0]) : 0
      const to = n.to ? Number(ev(n.to, v)[0]) : x.length
      return x.slice(from, to)
    })
    case 'iter': return ev(n.of, v).flatMap((x) => {
      if (Array.isArray(x)) return x
      if (x && typeof x === 'object') return Object.values(x as object)
      if (n.opt) return []
      throw new JqError(`Cannot iterate over ${type(x)}`)
    })
    case 'pipe': return ev(n.a, v).flatMap((x) => ev(n.b, x))
    case 'comma': return [...ev(n.a, v), ...ev(n.b, v)]
    case 'neg': return ev(n.e, v).map((x) => -Number(x))
    case 'arr': return [n.e ? ev(n.e, v) : []]
    case 'if': {
      return ev(n.c, v).flatMap((c) => (truthy(c) ? ev(n.t, v) : n.e ? ev(n.e, v) : [v]))
    }
    case 'obj': {
      let acc: Record<string, J>[] = [{}]
      for (const e of n.entries) {
        const keys = typeof e.key === 'string' ? [e.key] : ev(e.key, v).map(String)
        const vals = e.val ? ev(e.val, v) : typeof e.key === 'string' ? [v && typeof v === 'object' ? (v as Record<string, J>)[e.key] ?? null : null] : []
        acc = acc.flatMap((o) => keys.flatMap((k) => vals.map((val) => ({ ...o, [k]: val }))))
      }
      return acc
    }
    case 'call': return BUILTINS[n.name](n.args, v, ev)
    case 'bin': {
      if (n.op === 'and') return ev(n.a, v).flatMap((a) => (truthy(a) ? ev(n.b, v).map(truthy) : [false]))
      if (n.op === 'or') return ev(n.a, v).flatMap((a) => (truthy(a) ? [true] : ev(n.b, v).map(truthy)))
      if (n.op === '//') { let a: J[]; try { a = ev(n.a, v).filter(truthy) } catch { a = [] } return a.length ? a : ev(n.b, v) }
      return ev(n.b, v).flatMap((b) => ev(n.a, v).map((a) => {
        switch (n.op) {
          case '==': return eq(a, b)
          case '!=': return !eq(a, b)
          case '<': return cmpVals(a, b) < 0
          case '<=': return cmpVals(a, b) <= 0
          case '>': return cmpVals(a, b) > 0
          case '>=': return cmpVals(a, b) >= 0
          case '+': return plus(a, b)
          case '-': if (Array.isArray(a) && Array.isArray(b)) return a.filter((x) => !b.some((y) => eq(x, y))); return Number(a) - Number(b)
          case '*': return Number(a) * Number(b)
          case '/': if (typeof a === 'string') return a.split(String(b)); if (Number(b) === 0) throw new JqError('Division by zero'); return Number(a) / Number(b)
          case '%': return Number(a) % Number(b)
        }
        throw new JqError(`Unknown operator ${n.op}`)
      }))
    }
  }
}

export type Result = { ok: true; outputs: J[] } | { ok: false; error: string }

export function jq(query: string, input: J): Result {
  try {
    if (query.length > 2000) throw new JqError('The query is too long')
    const ast = parser(lex(query.trim() || '.'))
    const outputs = evaluate(ast, input, { n: 0 })
    return { ok: true, outputs: outputs.slice(0, MAX_OUT) }
  } catch (e) {
    return { ok: false, error: e instanceof JqError || e instanceof SyntaxError ? e.message : 'The query failed' }
  }
}

// ───────── JSONPath ─────────

export function jsonpath(path: string, input: J): Result {
  try {
    let p = path.trim()
    if (!p.startsWith('$')) throw new JqError('JSONPath starts with $')
    p = p.slice(1)
    let cur: J[] = [input]
    while (p.length) {
      let m: RegExpMatchArray | null
      if ((m = p.match(/^\.\.([A-Za-z_][\w-]*|\*)/))) { const name = m[1]; cur = cur.flatMap((x) => descend(x).flatMap((y) => (name === '*' ? children(y) : y && typeof y === 'object' && !Array.isArray(y) && name in (y as object) ? [(y as Record<string, J>)[name]] : []))); p = p.slice(m[0].length); continue }
      if ((m = p.match(/^\.([A-Za-z_][\w-]*)/))) { const name = m[1]; cur = cur.flatMap((x) => (x && typeof x === 'object' && !Array.isArray(x) && name in (x as object) ? [(x as Record<string, J>)[name]] : [])); p = p.slice(m[0].length); continue }
      if ((m = p.match(/^(\.\*|\[\*\])/))) { cur = cur.flatMap(children); p = p.slice(m[0].length); continue }
      if ((m = p.match(/^\[\?\(@\.([\w.-]+)\s*(==|!=|<=|>=|<|>)\s*('[^']*'|"[^"]*"|-?\d+(?:\.\d+)?|true|false|null)\)\]/))) {
        const [, field, op, rawVal] = m
        const val = /^['"]/.test(rawVal) ? rawVal.slice(1, -1) : JSON.parse(rawVal)
        cur = cur.flatMap(children).filter((x) => { const f = field.split('.').reduce<J>((o, k) => (o && typeof o === 'object' ? (o as Record<string, J>)[k] : undefined), x); if (f === undefined) return false; const c = cmpVals(f, val); return { '==': eq(f, val), '!=': !eq(f, val), '<': c < 0, '<=': c <= 0, '>': c > 0, '>=': c >= 0 }[op] })
        p = p.slice(m[0].length); continue
      }
      if ((m = p.match(/^\[\?\(@\.([\w.-]+)\)\]/))) { const field = m[1]; cur = cur.flatMap(children).filter((x) => field.split('.').reduce<J>((o, k) => (o && typeof o === 'object' ? (o as Record<string, J>)[k] : undefined), x) !== undefined); p = p.slice(m[0].length); continue }
      if ((m = p.match(/^\[(-?\d*):(-?\d*)\]/))) { const [, a, b] = m; cur = cur.flatMap((x) => (Array.isArray(x) ? x.slice(a ? Number(a) : 0, b ? Number(b) : undefined) : [])); p = p.slice(m[0].length); continue }
      if ((m = p.match(/^\[((?:-?\d+\s*,\s*)*-?\d+)\]/))) { const idx = m[1].split(',').map(Number); cur = cur.flatMap((x) => (Array.isArray(x) ? idx.map((i) => x[i < 0 ? x.length + i : i]).filter((y) => y !== undefined) : [])); p = p.slice(m[0].length); continue }
      if ((m = p.match(/^\[((?:'[^']*'|"[^"]*")(?:\s*,\s*(?:'[^']*'|"[^"]*"))*)\]/))) { const names = m[1].split(',').map((s) => s.trim().slice(1, -1)); cur = cur.flatMap((x) => (x && typeof x === 'object' && !Array.isArray(x) ? names.filter((n) => n in (x as object)).map((n) => (x as Record<string, J>)[n]) : [])); p = p.slice(m[0].length); continue }
      throw new JqError(`Can’t read “${p.slice(0, 20)}”`)
    }
    return { ok: true, outputs: cur.slice(0, MAX_OUT) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'The path failed' }
  }
}
const children = (x: J): J[] => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x as object) : [])
function descend(x: J): J[] { return [x, ...children(x).flatMap(descend)] }

export const SAMPLE_JSON = `{
  "value": [
    { "name": "vm-web-01", "location": "uksouth", "powerState": "running", "tags": { "env": "prod", "owner": "web" }, "vmSize": "Standard_D2s_v5", "disks": [64, 128] },
    { "name": "vm-web-02", "location": "uksouth", "powerState": "running", "tags": { "env": "prod", "owner": "web" }, "vmSize": "Standard_D2s_v5", "disks": [64] },
    { "name": "vm-test-01", "location": "ukwest", "powerState": "deallocated", "tags": { "env": "test" }, "vmSize": "Standard_B2s", "disks": [32] },
    { "name": "vm-sql-01", "location": "uksouth", "powerState": "running", "tags": { "env": "prod", "owner": "data" }, "vmSize": "Standard_E4s_v5", "disks": [128, 512, 512] }
  ]
}`

export const EXAMPLES: { label: string; q: string; mode: 'jq' | 'jsonpath' }[] = [
  { label: 'Names', q: '.value[].name', mode: 'jq' },
  { label: 'Running only', q: '.value[] | select(.powerState == "running") | .name', mode: 'jq' },
  { label: 'Pick fields', q: '.value[] | {name, size: .vmSize, env: .tags.env}', mode: 'jq' },
  { label: 'Count by location', q: '.value | group_by(.location) | map({location: .[0].location, count: length})', mode: 'jq' },
  { label: 'Total disk GB', q: '[.value[].disks[]] | add', mode: 'jq' },
  { label: 'No owner tag', q: '.value[] | select(.tags.owner == null) | .name', mode: 'jq' },
  { label: 'Sort by name, desc', q: '.value | sort_by(.name) | reverse | map(.name)', mode: 'jq' },
  { label: 'CSV-ish', q: '.value[] | [.name, .location, .vmSize] | join(",")', mode: 'jq' },
  { label: 'JSONPath: all names', q: '$.value[*].name', mode: 'jsonpath' },
  { label: 'JSONPath: filter', q: "$.value[?(@.location == 'ukwest')].name", mode: 'jsonpath' },
  { label: 'JSONPath: deep scan', q: '$..owner', mode: 'jsonpath' },
]
