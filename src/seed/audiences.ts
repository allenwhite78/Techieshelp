import { mapAudienceText, type Audience } from '../lib/audiences'
import { TOOLS } from './roadmap'

/**
 * Audiences for seeded content. Tools map their old free-text audience to the fixed list; anything that maps to
 * nothing is listed in the E1 PR for Chalks to decide. Put his decisions here (slug → audiences); they win.
 */
export const AUDIENCE_OVERRIDES: Record<string, Audience[]> = {}

export function toolAudiences(slug: string): Audience[] {
  if (AUDIENCE_OVERRIDES[slug]) return AUDIENCE_OVERRIDES[slug]
  return mapAudienceText(TOOLS.find((t) => t.slug === slug)?.audience).audiences
}

/** The union of the audiences of the tools an item relates to (articles, walkthroughs, cheat sheets, templates). */
export function audiencesForTools(slugs: readonly string[] | null | undefined): Audience[] {
  const set = new Set((slugs ?? []).flatMap(toolAudiences))
  return (['architect', 'administrator', 'engineer', 'security', 'developer', 'manager'] as Audience[]).filter((a) => set.has(a))
}
