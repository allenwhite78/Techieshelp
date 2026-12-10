/**
 * `{{variable}}` templating for guide snippets. The reader's values are filled in live, quoted correctly
 * for where they land: a bare bash word, inside "double" or 'single' quotes, a PowerShell string, a Bicep
 * string or a Terraform string. Values never leave the browser (they live in useLocalDraft only).
 */
import type { Shell, Variable } from './types'

export const PLACEHOLDER = /\{\{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*\}\}/g

/** Every placeholder key used in a piece of text, in order, without duplicates. */
export function placeholders(text: string | null | undefined): string[] {
  if (!text) return []
  return [...new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[1]!))]
}

/** Variable keys that look like secrets are refused: guides never ask for passwords, keys or tokens. */
export const SECRET_KEY = /pass(word)?|secret|token|api.?key|private.?key|credential|pwd|pin$/i

type Ctx = 'bare' | 'dq' | 'sq'

/** Quote context at each placeholder: walks the text tracking quotes the way the shell would. */
function contexts(text: string, shell: Shell): Map<number, Ctx> {
  const out = new Map<number, Ctx>()
  let ctx: Ctx = 'bare'
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '{' && text[i + 1] === '{') {
      const m = /^\{\{\s*[a-zA-Z][a-zA-Z0-9_]*\s*\}\}/.exec(text.slice(i))
      if (m) { out.set(i, ctx); i += m[0].length - 1; continue }
    }
    if (ch === '\n' && shell !== 'bash' && shell !== 'powershell') { ctx = 'bare'; continue }
    if (ctx === 'bare') {
      if (ch === '#' && (shell === 'bash' || shell === 'powershell' || shell === 'terraform') && (i === 0 || /\s/.test(text[i - 1]!))) {
        // A comment runs to the end of the line; quotes inside it don't count.
        const nl = text.indexOf('\n', i)
        for (const m of text.slice(i, nl === -1 ? undefined : nl).matchAll(PLACEHOLDER)) out.set(i + m.index!, 'bare')
        i = nl === -1 ? text.length : nl - 1
        continue
      }
      if (ch === '"' && shell !== 'bicep') ctx = 'dq'
      else if (ch === "'" && shell !== 'terraform') ctx = 'sq'
      else if (ch === '\\' && shell === 'bash') i++
    } else if (ctx === 'dq') {
      if (ch === '\\' && (shell === 'bash' || shell === 'terraform')) i++
      else if (ch === '`' && shell === 'powershell') i++
      else if (ch === '"') ctx = 'bare'
    } else if (ctx === 'sq') {
      if (ch === '\\' && shell === 'bicep') i++
      else if (ch === "'" && shell === 'powershell' && text[i + 1] === "'") i++
      else if (ch === "'") ctx = 'bare'
    }
  }
  return out
}

const SAFE_WORD = /^[A-Za-z0-9_@%+=:,./-]+$/

/** Escape one value for its context in a given shell or language. */
export function escapeValue(value: string, shell: Shell, ctx: Ctx): string {
  switch (shell) {
    case 'bash':
      if (ctx === 'sq') return value.replace(/'/g, `'\\''`)
      if (ctx === 'dq') return value.replace(/[\\$`"]/g, (c) => `\\${c}`)
      return value === '' ? "''" : SAFE_WORD.test(value) ? value : `'${value.replace(/'/g, `'\\''`)}'`
    case 'powershell':
      if (ctx === 'sq') return value.replace(/'/g, "''")
      if (ctx === 'dq') return value.replace(/[`$"]/g, (c) => `\`${c}`)
      return value === '' ? "''" : SAFE_WORD.test(value) ? value : `'${value.replace(/'/g, "''")}'`
    case 'bicep':
      if (ctx === 'sq') return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$\{/g, '\\${')
      return value
    case 'terraform':
      if (ctx === 'dq') return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$\{/g, '$$$${').replace(/%\{/g, '%%{')
      return value
    default:
      return value
  }
}

/**
 * Fill placeholders with values (falling back to each variable's default), escaped for `shell`.
 * Unknown placeholders are left as they are; `validateGuide` stops them being saved.
 */
export function fill(text: string | null | undefined, vars: Variable[] | null | undefined, values: Record<string, string> = {}, shell: Shell = 'text'): string {
  if (!text) return ''
  const byKey = new Map((vars ?? []).map((v) => [v.key, v]))
  const ctx = contexts(text, shell)
  let out = ''
  let last = 0
  for (const m of text.matchAll(PLACEHOLDER)) {
    const v = byKey.get(m[1]!)
    out += text.slice(last, m.index)
    if (!v) out += m[0]
    else {
      const raw = values[v.key]?.trim() ? values[v.key]! : v.default
      out += escapeValue(raw, shell, ctx.get(m.index!) ?? 'bare')
    }
    last = m.index! + m[0].length
  }
  return out + text.slice(last)
}

/** Check a reader's value against the variable's pattern. Returns a plain-English problem, or null. */
export function checkValue(v: Variable, raw: string): string | null {
  const value = raw.trim()
  if (!value) return null // empty means "use the default"
  if (value.length > 256) return 'Keep this under 256 characters.'
  if (/[\r\n]/.test(raw)) return 'This can’t contain line breaks.'
  if (v.pattern) {
    let re: RegExp
    try { re = new RegExp(v.pattern) } catch { return null }
    if (!re.test(value)) return v.help ? `Doesn’t look right. ${v.help}` : 'Doesn’t match the expected format.'
  }
  return null
}

/** The values to use: each variable's own value if valid, otherwise its default. */
export function effectiveValues(vars: Variable[] | null | undefined, values: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const v of vars ?? []) out[v.key] = values[v.key]?.trim() && !checkValue(v, values[v.key]!) ? values[v.key]!.trim() : v.default
  return out
}
