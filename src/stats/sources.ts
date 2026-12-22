/**
 * Where a visit came from, worked out from the referrer's domain alone. Search engines don't pass on what people
 * searched for, and nothing here tries to guess it.
 */
import { AI_REFERRERS } from './config'

export const LANDING_SOURCES = ['google', 'bing', 'ai', 'other'] as const
export type LandingSource = (typeof LANDING_SOURCES)[number]
export const LANDING_SOURCE_LABEL: Record<LandingSource, string> = { google: 'Google', bing: 'Bing', ai: 'AI assistants', other: 'Other sites' }

const under = (d: string, root: string) => d === root || d.endsWith(`.${root}`)
export const isAi = (domain: string) => AI_REFERRERS.some((a) => under(domain.toLowerCase(), a))
/** Google's search results only: search.google.com is Search Console, and mail, docs and translate aren't searches. */
export const isGoogleSearch = (domain: string) => /^(www\.|images\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(domain.toLowerCase())

/** The group a landing counts under. AI assistants first: Gemini and Copilot live under Google's and Microsoft's domains. */
export function landingSource(domain: string): LandingSource {
  if (isAi(domain)) return 'ai'
  if (isGoogleSearch(domain)) return 'google'
  if (under(domain.toLowerCase(), 'bing.com')) return 'bing'
  return 'other'
}
