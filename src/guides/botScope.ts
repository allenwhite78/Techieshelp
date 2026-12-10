/**
 * What the freshness bot may change on a guide (setup guides §3.1): the machine-written `freshness` group,
 * and nothing else, except one automatic fix: a source URL that permanently redirects (301/308) to the same
 * document. The bot never edits instructions. `guides` runs this in a beforeChange hook for bot saves.
 */
import type { GuideStep } from './types'

export class BotScopeError extends Error {}

const strip = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(strip)
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(v as object).sort()) if (k !== 'id' && (v as Record<string, unknown>)[k] !== undefined && (v as Record<string, unknown>)[k] !== null) out[k] = strip((v as Record<string, unknown>)[k])
    return out
  }
  return v
}
const same = (a: unknown, b: unknown) => JSON.stringify(strip(a)) === JSON.stringify(strip(b))

/** Steps may differ only in source URLs (titles and everything else identical). */
function onlySourceUrlsChanged(before: GuideStep[], after: GuideStep[]): boolean {
  if (before.length !== after.length) return false
  return before.every((b, i) => {
    const a = after[i]!
    const withoutUrls = (s: GuideStep) => ({ ...s, sources: (s.sources ?? []).map((x) => ({ title: x.title })) })
    return same(withoutUrls(b), withoutUrls(a)) && (a.sources ?? []).every((x) => /^https:\/\//.test(x.url))
  })
}

/**
 * Reduce a bot's incoming data to what it may write. Throws BotScopeError if it tries to change anything else,
 * so a mistake in the bot shows up as a failed run rather than a silently edited guide.
 */
export function scopeBotUpdate(original: Record<string, unknown>, data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(data)) {
    if (k === 'freshness') { out.freshness = v; continue }
    if (k === 'steps' && onlySourceUrlsChanged((original.steps ?? []) as GuideStep[], (v ?? []) as GuideStep[])) { out.steps = v; continue }
    if (['id', 'updatedAt', 'createdAt'].includes(k)) continue
    if (same(original[k], v)) continue // unchanged fields sent back are fine
    throw new BotScopeError(`freshness-bot may not change "${k}"`)
  }
  return out
}
