import type { Source } from './kit/sources'
// Tool (function calling) definition builder: one parameter list → JSON Schema and tool definitions
// for OpenAI, Anthropic, Gemini and MCP, plus a validator for a sample call.

export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Define tools (Claude API docs)', url: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools' },
  { label: 'Function calling (OpenAI API docs)', url: 'https://developers.openai.com/api/docs/guides/function-calling' },
  { label: 'Function calling with the Gemini API (Google AI for Developers)', url: 'https://ai.google.dev/gemini-api/docs/function-calling' },
  { label: 'Tools (Model Context Protocol specification)', url: 'https://modelcontextprotocol.io/specification/latest/server/tools' },
]
export type PType = 'string' | 'integer' | 'number' | 'boolean' | 'array' | 'object'
export type Param = { name: string; type: PType; description: string; required: boolean; enumValues: string; min: string; max: string; pattern: string; format: string; items: Exclude<PType, 'array' | 'object'>; children: Param[] }
export type Tool = { name: string; description: string; strict: boolean; params: Param[] }

export const p = (name: string, type: PType, description: string, x: Partial<Param> = {}): Param => ({ name, type, description, required: true, enumValues: '', min: '', max: '', pattern: '', format: '', items: 'string', children: [], ...x })

export const PRESETS: { key: string; label: string; tool: Tool }[] = [
  { key: 'incident', label: 'Create an incident ticket', tool: { name: 'create_incident', description: 'Create a new incident in the IT service desk. Use when the user reports something broken that needs support. Do not use for requests for new equipment or access.', strict: true, params: [
    p('short_description', 'string', 'One-line summary of the problem in the user’s words', { max: '160' }),
    p('category', 'string', 'Area the problem is in', { enumValues: 'hardware, software, network, account, email, printing, other' }),
    p('impact', 'integer', 'How many people are affected: 1 = one person, 2 = a team, 3 = a site or the whole organisation', { min: '1', max: '3' }),
    p('affected_user_email', 'string', 'Email address of the person affected', { format: 'email' }),
    p('details', 'string', 'Error messages, steps tried and when it started', { required: false }),
    p('tags', 'array', 'Optional keywords to help routing', { required: false, items: 'string' }),
  ] } },
  { key: 'kb', label: 'Search the knowledge base', tool: { name: 'search_knowledge_base', description: 'Search internal IT knowledge articles and return the most relevant ones. Use before answering any how-to or troubleshooting question.', strict: true, params: [
    p('query', 'string', 'What to search for, in plain words'),
    p('product', 'string', 'Limit to one product', { required: false, enumValues: 'windows, macos, m365, vpn, printers' }),
    p('max_results', 'integer', 'How many articles to return', { required: false, min: '1', max: '10' }),
  ] } },
  { key: 'user', label: 'Look up a user', tool: { name: 'get_user', description: 'Get directory details for one employee by email: name, department, manager, licence and account status. Read-only.', strict: true, params: [
    p('email', 'string', 'The user’s work email address', { format: 'email' }),
    p('include', 'object', 'Which extra details to return', { required: false, children: [p('groups', 'boolean', 'Include group memberships'), p('devices', 'boolean', 'Include registered devices')] }),
  ] } },
]
export const EMPTY: Tool = { name: '', description: '', strict: true, params: [] }

const enumOf = (x: Param) => x.enumValues.split(',').map((v) => v.trim()).filter(Boolean)
const num = (v: string) => (v.trim() === '' || !Number.isFinite(Number(v)) ? undefined : Number(v))

type Mode = 'json' | 'strict' | 'gemini'
function schemaOf(x: Param, mode: Mode, optionalNullable = false): Record<string, unknown> {
  const s: Record<string, unknown> = {}
  const base = x.type
  if (mode === 'strict' && optionalNullable) s.type = [base, 'null']
  else s.type = base
  if (x.description) s.description = x.description
  const en = enumOf(x)
  if (en.length && (base === 'string' || base === 'integer' || base === 'number')) s.enum = base === 'string' ? en : en.map(Number).filter((n) => Number.isFinite(n))
  if (base === 'string') {
    if (num(x.min) !== undefined) s.minLength = num(x.min)
    if (num(x.max) !== undefined) s.maxLength = num(x.max)
    if (x.pattern) s.pattern = x.pattern
    if (x.format) s.format = x.format
  }
  if (base === 'integer' || base === 'number') {
    if (num(x.min) !== undefined) s.minimum = num(x.min)
    if (num(x.max) !== undefined) s.maximum = num(x.max)
  }
  if (base === 'array') {
    s.items = { type: x.items }
    if (num(x.min) !== undefined) s.minItems = num(x.min)
    if (num(x.max) !== undefined) s.maxItems = num(x.max)
  }
  if (base === 'object') Object.assign(s, objectSchema(x.children, mode))
  if (mode === 'strict' && optionalNullable && s.enum) s.enum = [...(s.enum as unknown[]), null]
  return s
}
function objectSchema(params: Param[], mode: Mode): Record<string, unknown> {
  const properties: Record<string, unknown> = {}
  for (const x of params.filter((q) => q.name)) properties[x.name] = schemaOf(x, mode, mode === 'strict' && !x.required)
  const out: Record<string, unknown> = { type: 'object', properties }
  const req = mode === 'strict' ? Object.keys(properties) : params.filter((q) => q.name && q.required).map((q) => q.name)
  if (req.length) out.required = req
  if (mode !== 'gemini') out.additionalProperties = false
  return out
}

export const jsonSchema = (t: Tool) => ({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: t.name, description: t.description, ...objectSchema(t.params, 'json') })
export const openaiChat = (t: Tool) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: objectSchema(t.params, t.strict ? 'strict' : 'json'), ...(t.strict ? { strict: true } : {}) } })
export const openaiResponses = (t: Tool) => ({ type: 'function', name: t.name, description: t.description, parameters: objectSchema(t.params, t.strict ? 'strict' : 'json'), ...(t.strict ? { strict: true } : {}) })
export const anthropic = (t: Tool) => ({ name: t.name, description: t.description, input_schema: objectSchema(t.params, 'json') })
export const gemini = (t: Tool) => ({ functionDeclarations: [{ name: t.name, description: t.description, parameters: objectSchema(t.params, 'gemini') }] })
export const mcp = (t: Tool) => ({ name: t.name, description: t.description, inputSchema: objectSchema(t.params, 'json') })

const tsType = (x: Param): string => x.type === 'object' ? `{ ${x.children.filter((c) => c.name).map((c) => `${c.name}${c.required ? '' : '?'}: ${tsType(c)}`).join('; ')} }` : x.type === 'array' ? `${x.items === 'integer' ? 'number' : x.items}[]` : enumOf(x).length && x.type === 'string' ? enumOf(x).map((v) => `'${v}'`).join(' | ') : x.type === 'integer' ? 'number' : x.type
export function typescript(t: Tool) {
  const name = t.name.replace(/(^|_|-)(\w)/g, (_, __, c: string) => c.toUpperCase()) || 'Tool'
  return [`/** ${t.description} */`, `export interface ${name}Input {`, ...t.params.filter((x) => x.name).map((x) => `  /** ${x.description} */\n  ${x.name}${x.required ? '' : '?'}: ${tsType(x)}`), '}'].join('\n')
}

export type Issue = { path: string; message: string }
export function validate(t: Tool, json: string): { ok: boolean; issues: Issue[]; parseError?: string } {
  let v: unknown
  try { v = JSON.parse(json) } catch (e) { return { ok: false, issues: [], parseError: (e as Error).message } }
  const issues: Issue[] = []
  const check = (params: Param[], val: unknown, path: string) => {
    if (typeof val !== 'object' || val === null || Array.isArray(val)) { issues.push({ path: path || '(root)', message: 'should be an object' }); return }
    const o = val as Record<string, unknown>
    for (const x of params.filter((q) => q.name)) {
      const here = path ? `${path}.${x.name}` : x.name
      if (!(x.name in o) || o[x.name] === undefined) { if (x.required) issues.push({ path: here, message: 'is required' }); continue }
      const d = o[x.name]
      if (d === null) { if (x.required || !t.strict) issues.push({ path: here, message: 'is null' }); continue }
      const ok = x.type === 'integer' ? Number.isInteger(d) : x.type === 'number' ? typeof d === 'number' : x.type === 'array' ? Array.isArray(d) : x.type === 'object' ? typeof d === 'object' && !Array.isArray(d) : typeof d === x.type
      if (!ok) { issues.push({ path: here, message: `should be ${x.type}, got ${Array.isArray(d) ? 'array' : typeof d}` }); continue }
      const en = enumOf(x)
      if (en.length && !en.map(String).includes(String(d))) issues.push({ path: here, message: `must be one of: ${en.join(', ')}` })
      const lo = num(x.min), hi = num(x.max)
      if (typeof d === 'number') { if (lo !== undefined && d < lo) issues.push({ path: here, message: `must be ≥ ${lo}` }); if (hi !== undefined && d > hi) issues.push({ path: here, message: `must be ≤ ${hi}` }) }
      if (typeof d === 'string') {
        if (lo !== undefined && d.length < lo) issues.push({ path: here, message: `must be at least ${lo} characters` })
        if (hi !== undefined && d.length > hi) issues.push({ path: here, message: `must be at most ${hi} characters` })
        if (x.pattern) { try { if (!new RegExp(x.pattern).test(d)) issues.push({ path: here, message: `doesn’t match ${x.pattern}` }) } catch { /* invalid pattern reported by checks */ } }
        if (x.format === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d)) issues.push({ path: here, message: 'isn’t an email address' })
        if (x.format === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(d)) issues.push({ path: here, message: 'isn’t a YYYY-MM-DD date' })
        if (x.format === 'date-time' && Number.isNaN(Date.parse(d))) issues.push({ path: here, message: 'isn’t a date-time' })
        if (x.format === 'uri' && !/^[a-z][a-z0-9+.-]*:/i.test(d)) issues.push({ path: here, message: 'isn’t a URI' })
      }
      if (Array.isArray(d)) {
        d.forEach((item, i) => { const okI = x.items === 'integer' ? Number.isInteger(item) : typeof item === (x.items === 'number' ? 'number' : x.items); if (!okI) issues.push({ path: `${here}[${i}]`, message: `should be ${x.items}` }) })
        if (lo !== undefined && d.length < lo) issues.push({ path: here, message: `needs at least ${lo} items` })
        if (hi !== undefined && d.length > hi) issues.push({ path: here, message: `allows at most ${hi} items` })
      }
      if (x.type === 'object') check(x.children, d, here)
    }
    for (const k of Object.keys(o)) if (!params.some((q) => q.name === k)) issues.push({ path: path ? `${path}.${k}` : k, message: 'isn’t a defined parameter' })
  }
  check(t.params, v, '')
  return { ok: issues.length === 0, issues }
}

export function example(t: Tool): string {
  const ex = (x: Param): unknown => {
    const en = enumOf(x)
    if (x.type === 'object') return Object.fromEntries(x.children.filter((c) => c.name).map((c) => [c.name, ex(c)]))
    if (x.type === 'array') return [x.items === 'string' ? 'example' : x.items === 'boolean' ? true : 1]
    if (x.type === 'boolean') return true
    if (x.type === 'integer' || x.type === 'number') return num(x.min) ?? (en.length ? Number(en[0]) : 1)
    if (en.length) return en[0]
    if (x.format === 'email') return 'alex@example.com'
    if (x.format === 'date') return '2026-12-06'
    if (x.format === 'date-time') return '2026-12-06T09:00:00Z'
    if (x.format === 'uri') return 'https://www.example.com'
    return 'example'
  }
  return JSON.stringify(Object.fromEntries(t.params.filter((x) => x.name && x.required).map((x) => [x.name, ex(x)])), null, 2)
}

export function checks(t: Tool): { level: 'warn' | 'info' | 'ok'; text: string }[] {
  const out: { level: 'warn' | 'info' | 'ok'; text: string }[] = []
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(t.name)) out.push({ level: 'warn', text: 'Tool names must be 1–64 letters, digits, underscores or hyphens (no spaces or dots) for OpenAI, Anthropic and Gemini.' })
  if (t.description.length < 40) out.push({ level: 'warn', text: 'The description is short. Say what the tool does, when to use it and when not to: it is the main thing the model reads when choosing tools.' })
  const all = (ps: Param[]): Param[] => ps.flatMap((x) => [x, ...all(x.children)])
  const ps = all(t.params)
  const names = ps.map((x) => x.name)
  const dupes = names.filter((n, i) => n && names.indexOf(n) !== i)
  if (dupes.length) out.push({ level: 'warn', text: `Duplicate parameter names: ${[...new Set(dupes)].join(', ')}.` })
  const noDesc = ps.filter((x) => x.name && !x.description)
  if (noDesc.length) out.push({ level: 'warn', text: `Describe ${noDesc.map((x) => x.name).join(', ')}: models guess badly without descriptions, especially for units and formats.` })
  const bad = ps.filter((x) => x.name && !/^[a-zA-Z0-9_.-]{1,64}$/.test(x.name))
  if (bad.length) out.push({ level: 'warn', text: `Parameter names with spaces or symbols (${bad.map((x) => x.name).join(', ')}) break some providers; use snake_case.` })
  for (const x of ps) if (x.pattern) { try { new RegExp(x.pattern) } catch { out.push({ level: 'warn', text: `The pattern for ${x.name} isn’t a valid regular expression.` }) } }
  if (t.params.length > 12) out.push({ level: 'info', text: `${t.params.length} parameters is a lot. Split the tool, or group optional settings into an object.` })
  if (t.strict && t.params.some((x) => !x.required)) out.push({ level: 'info', text: 'OpenAI strict mode requires every property to be listed as required, so optional ones are sent as nullable (type includes null). Treat null as “not provided”.' })
  if (ps.some((x) => x.type === 'string' && !enumOf(x).length && /(type|category|status|level|priority|mode)$/i.test(x.name))) out.push({ level: 'info', text: 'Fields such as category, status or priority work better as enums: the model picks a valid value instead of inventing one.' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'Valid names, descriptions on every parameter, and a clear tool description.' })
  return out
}
