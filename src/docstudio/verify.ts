/**
 * The check every output goes through (handoff §2.5): which values to look for, and whether any is still there.
 * No dependencies, so the MCP tool can use it without pulling in pdf-lib.
 */

/* ---------- verification ---------- */

/** Values are compared ignoring case and spacing, so "4111 1111 1111 1111" is found as "4111111111111111" too. */
export const normalise = (s: string) => s.toLowerCase().replace(/[\s\u00a0\u200b]+/g, '')

/**
 * The values to look for in the output: every redacted value, except those the reader chose to keep somewhere else
 * in the same file (those are listed, so the check can say why it didn't look for them).
 */
export function valuesToVerify(items: { value: string; accepted: boolean; kind?: string }[]): { check: string[]; keptElsewhere: string[] } {
  const kept = new Set(items.filter((i) => !i.accepted && i.kind !== 'box').map((i) => normalise(i.value)))
  const check = new Map<string, string>()
  const keptElsewhere = new Set<string>()
  for (const i of items) {
    if (!i.accepted || i.kind === 'box') continue
    const n = normalise(i.value)
    if (n.length < 2) continue
    if (kept.has(n)) keptElsewhere.add(i.value)
    else check.set(n, i.value)
  }
  return { check: [...check.values()], keptElsewhere: [...keptElsewhere] }
}

export type Survivor = { value: string; where: string }

const esc = (c: string) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const WORD = /[\p{L}\p{N}]/u

/**
 * A pattern for a value that ignores case and spacing ("4111 1111 1111 1111" also finds "4111111111111111"), and
 * only matches whole words where the value starts or ends with a letter or digit ("Jo" isn't found in "Jones").
 */
export function survivorPattern(value: string): RegExp | null {
  const chars = [...value].filter((c) => !/[\s\u00a0\u200b]/.test(c))
  if (chars.length < 2) return null
  const body = chars.map(esc).join('[\\s\\u00a0\\u200b]*')
  const pre = WORD.test(chars[0]) ? '(?<![\\p{L}\\p{N}])' : ''
  const post = WORD.test(chars[chars.length - 1]) ? '(?![\\p{L}\\p{N}])' : ''
  return new RegExp(pre + body + post, 'iu')
}

/** Every redacted value still present in the output's text, and where. An empty list means the check passed. */
export function findSurvivors(texts: { where: string; text: string }[], values: string[]): Survivor[] {
  const out: Survivor[] = []
  for (const v of values) {
    const re = survivorPattern(v)
    if (!re) continue
    for (const t of texts) if (re.test(t.text)) out.push({ value: v, where: t.where })
  }
  return out
}

