/**
 * JSON / YAML / XML Formatter & Converter — pure logic.
 * Dependency: `yaml` (eemeli/yaml, zero dependencies, pinned) — justified under APP_PRINCIPLES 1.6
 * because a correct YAML 1.2 parser is too large and subtle to hand-roll.
 */
import { parse as yamlParse, stringify as yamlStringify, YAMLParseError } from 'yaml'

export type Format = 'json' | 'yaml' | 'xml'
export type Indent = '2' | '4' | 'tab'
export type Action = 'format' | 'minify' | 'json' | 'yaml'

export type Problem = { message: string; line?: number; col?: number }
export type Outcome = { ok: true; output: string; summary: string } | { ok: false; problem: Problem }

export const MAX_INPUT = 5 * 1024 * 1024

export function detect(text: string): Format {
  const t = text.trimStart()
  if (t.startsWith('<')) return 'xml'
  if (t.startsWith('{') || t.startsWith('[')) return 'json'
  return 'yaml'
}

const indentStr = (i: Indent) => (i === 'tab' ? '\t' : ' '.repeat(Number(i)))

/** Recursively sort object keys (arrays keep their order). */
export function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.keys(v as object).sort((a, b) => a.localeCompare(b)).map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]))
  }
  return v
}

/** Line/column from a character offset. */
export function lineCol(text: string, pos: number): { line: number; col: number } {
  const before = text.slice(0, pos)
  const line = before.split('\n').length
  return { line, col: pos - before.lastIndexOf('\n') }
}

export function parseJson(text: string): { value: unknown } | { problem: Problem } {
  try {
    return { value: JSON.parse(text) }
  } catch (e) {
    const msg = (e as Error).message
    const lc = msg.match(/line (\d+) column (\d+)/)
    const pos = msg.match(/position (\d+)/)
    const where = lc ? { line: Number(lc[1]), col: Number(lc[2]) } : pos ? lineCol(text, Number(pos[1])) : {}
    const clean = msg.replace(/^JSON\.parse: /, '').replace(/ in JSON at position \d+.*$/, '').replace(/ \(line \d+ column \d+\)$/, '')
    const hint = /,\s*[}\]]/.test(text) && /property name|Unexpected token '?[}\]]|trailing comma/i.test(msg)
      ? ' (check for a trailing comma)'
      : /'[^']*'\s*:/.test(text) ? ' (JSON needs double quotes, not single quotes)'
      : /\/\/|\/\*/.test(text) ? ' (JSON doesn’t allow comments)'
      : ''
    return { problem: { message: `Invalid JSON: ${clean}${hint}`, ...where } }
  }
}

export function parseYaml(text: string): { value: unknown } | { problem: Problem } {
  try {
    return { value: yamlParse(text, { prettyErrors: true, maxAliasCount: 100 }) }
  } catch (e) {
    if (e instanceof YAMLParseError) {
      const [l, c] = e.linePos?.[0] ? [e.linePos[0].line, e.linePos[0].col] : [undefined, undefined]
      return { problem: { message: `Invalid YAML: ${e.message.split('\n')[0].replace(/ at line \d+, column \d+:?$/, '')}`, line: l, col: c } }
    }
    return { problem: { message: `Invalid YAML: ${(e as Error).message}` } }
  }
}

const describeValue = (v: unknown) =>
  Array.isArray(v) ? `array of ${v.length} item${v.length === 1 ? '' : 's'}` : v && typeof v === 'object' ? `object with ${Object.keys(v).length} key${Object.keys(v).length === 1 ? '' : 's'}` : typeof v

/** JSON or YAML input → requested output. XML is handled by formatXml (needs a DOM). */
export function transform(text: string, from: 'json' | 'yaml', action: Action, indent: Indent, sort: boolean): Outcome {
  if (!text.trim()) return { ok: false, problem: { message: 'Paste some JSON, YAML or XML to get started' } }
  if (text.length > MAX_INPUT) return { ok: false, problem: { message: `Input is larger than ${MAX_INPUT / 1024 / 1024} MB` } }
  const parsed = from === 'json' ? parseJson(text) : parseYaml(text)
  if ('problem' in parsed) return { ok: false, problem: parsed.problem }
  const value = sort ? sortKeys(parsed.value) : parsed.value
  const ind = indentStr(indent)
  const target: 'json' | 'yaml' = action === 'json' ? 'json' : action === 'yaml' ? 'yaml' : from
  let output: string
  if (target === 'json') output = action === 'minify' ? JSON.stringify(value) : JSON.stringify(value, null, ind)
  else output = action === 'minify' ? yamlStringify(value, { indent: 2, lineWidth: 0, collectionStyle: 'flow' }) : yamlStringify(value, { indent: indent === 'tab' ? 2 : Number(indent), lineWidth: 0 })
  if (output === undefined) output = ''
  return { ok: true, output: output.replace(/\n$/, ''), summary: `Valid ${from.toUpperCase()} · ${describeValue(value)}` }
}

// ───────── XML (browser DOM) ─────────
type XNode = { nodeType: number; nodeName: string; nodeValue: string | null; childNodes: ArrayLike<XNode>; attributes?: ArrayLike<{ name: string; value: string }> }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escAttr = (s: string) => esc(s).replace(/"/g, '&quot;')

/** Serialise an XML DOM node with indentation (or minified when ind === ''). */
export function serializeXml(node: XNode, ind: string, depth = 0): string {
  const pad = ind ? ind.repeat(depth) : ''
  const nl = ind ? '\n' : ''
  const kids = Array.from(node.childNodes ?? [])
  switch (node.nodeType) {
    case 9: // document
      return kids.map((k) => serializeXml(k, ind, 0)).filter(Boolean).join(nl)
    case 1: {
      const attrs = Array.from(node.attributes ?? []).map((a) => ` ${a.name}="${escAttr(a.value)}"`).join('')
      const meaningful = kids.filter((k) => !(k.nodeType === 3 && !k.nodeValue?.trim()))
      if (!meaningful.length) return `${pad}<${node.nodeName}${attrs}/>`
      if (meaningful.length === 1 && meaningful[0].nodeType === 3) return `${pad}<${node.nodeName}${attrs}>${esc(meaningful[0].nodeValue!.trim())}</${node.nodeName}>`
      const inner = meaningful.map((k) => serializeXml(k, ind, depth + 1)).join(nl)
      return `${pad}<${node.nodeName}${attrs}>${nl}${inner}${nl}${pad}</${node.nodeName}>`
    }
    case 3:
      return node.nodeValue?.trim() ? `${pad}${esc(node.nodeValue.trim())}` : ''
    case 4:
      return `${pad}<![CDATA[${node.nodeValue}]]>`
    case 7:
      return `${pad}<?${node.nodeName} ${node.nodeValue}?>`
    case 8:
      return `${pad}<!--${node.nodeValue}-->`
    case 10:
      return `${pad}<!DOCTYPE ${node.nodeName}>`
    default:
      return ''
  }
}

export function formatXml(text: string, action: 'format' | 'minify', indent: Indent, parser: { parseFromString(s: string, t: string): unknown }): Outcome {
  if (!text.trim()) return { ok: false, problem: { message: 'Paste some XML to get started' } }
  if (/<!ENTITY/i.test(text)) return { ok: false, problem: { message: 'XML with <!ENTITY> declarations isn’t processed, for safety (entity expansion attacks)' } }
  const doc = parser.parseFromString(text, 'application/xml') as XNode & { getElementsByTagName(n: string): ArrayLike<{ textContent: string | null }> }
  const err = doc.getElementsByTagName('parsererror')[0]
  if (err) {
    const msg = (err.textContent ?? '').replace(/\s+/g, ' ').trim()
    const lc = msg.match(/line (?:number )?(\d+)(?:,| at) column (\d+)/i)
    return { ok: false, problem: { message: `Invalid XML: ${msg.replace(/^This page contains the following errors:\s*/i, '').replace(/Below is a rendering.*$/i, '').slice(0, 200)}`, ...(lc ? { line: Number(lc[1]), col: Number(lc[2]) } : {}) } }
  }
  const decl = text.trimStart().match(/^<\?xml[^?]*\?>/)?.[0]
  const body = serializeXml(doc, action === 'minify' ? '' : indentStr(indent))
  const out = decl ? `${decl}${action === 'minify' ? '' : '\n'}${body}` : body
  const count = (text.match(/<[A-Za-z_][\w:.-]*/g) ?? []).length
  return { ok: true, output: out, summary: `Valid XML · ${count} element${count === 1 ? '' : 's'}` }
}

export const SAMPLES: Record<Format, string> = {
  json: `{"service":"api-gateway","replicas":3,"env":{"LOG_LEVEL":"info","REGION":"uksouth"},"ports":[{"name":"https","port":443},{"name":"metrics","port":9090}],"healthCheck":{"path":"/healthz","intervalSeconds":15}}`,
  yaml: `service: api-gateway
replicas: 3
env:
  LOG_LEVEL: info
  REGION: uksouth
ports:
  - name: https
    port: 443
  - name: metrics
    port: 9090
healthCheck:
  path: /healthz
  intervalSeconds: 15`,
  xml: `<?xml version="1.0" encoding="utf-8"?><configuration><appSettings><add key="Region" value="uksouth"/><add key="LogLevel" value="info"/></appSettings><system.webServer><httpProtocol><customHeaders><add name="X-Content-Type-Options" value="nosniff"/></customHeaders></httpProtocol></system.webServer></configuration>`,
}
