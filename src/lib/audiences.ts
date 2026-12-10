/**
 * Who an item is for: one fixed list shared by every content type (engagement handoff §1).
 * Replaces the free-text `audience` on tools; the visible "Who it's for" chip renders from this.
 */
export const AUDIENCES = [
  { value: 'architect', label: 'Architect', plural: 'Architects', long: 'Architects' },
  { value: 'administrator', label: 'Administrator', plural: 'Administrators', long: 'Administrators and sysadmins' },
  { value: 'engineer', label: 'Engineer', plural: 'Engineers', long: 'Cloud, network and platform engineers' },
  { value: 'security', label: 'Security', plural: 'Security teams', long: 'Security teams' },
  { value: 'developer', label: 'Developer', plural: 'Developers', long: 'Developers' },
  { value: 'manager', label: 'IT manager', plural: 'IT managers', long: 'IT managers and leaders' },
] as const

export type Audience = (typeof AUDIENCES)[number]['value']
export const AUDIENCE_VALUES = AUDIENCES.map((a) => a.value) as Audience[]
export const isAudience = (v: unknown): v is Audience => typeof v === 'string' && (AUDIENCE_VALUES as string[]).includes(v)
export const audienceLabel = (v: Audience) => AUDIENCES.find((a) => a.value === v)?.label ?? v
export const audienceOptions = AUDIENCES.map((a) => ({ label: a.long, value: a.value }))

/** "Architects, administrators and security teams" from a list, in the fixed order. */
export function audienceSentence(list: readonly string[] | null | undefined): string {
  const names = AUDIENCES.filter((a) => list?.includes(a.value)).map((a) => a.plural)
  const lower = names.map((n, i) => (i === 0 || n.startsWith('IT ') ? n : n.charAt(0).toLowerCase() + n.slice(1)))
  return lower.length <= 1 ? lower.join('') : `${lower.slice(0, -1).join(', ')} and ${lower[lower.length - 1]}`
}

/**
 * Mapping from the old free-text audience words to the fixed list. A phrase is split on "&", "," and "and";
 * each part must match at least one rule, or it's reported as unmapped rather than guessed.
 */
const RULES: [RegExp, Audience[]][] = [
  [/\barchitects?\b/, ['architect']],
  [/\b(sys)?admins?\b|\bhelpdesks?\b|\bservice desks?\b|\bsupport engineers?\b|\bdbas?\b/, ['administrator']],
  [/\bengineers?\b|\bsres?\b|\bops\b|\bdevops\b/, ['engineer']],
  [/\bsecurity\b|\bgrc\b|\bsoc\b/, ['security']],
  [/\bdevelopers?\b/, ['developer']],
  [/\bmanagers?\b|\bleads?\b|\bowners?\b|\bleaders?\b/, ['manager']],
]

export function mapAudienceText(text: string | null | undefined): { audiences: Audience[]; unmapped: string[] } {
  const found = new Set<Audience>()
  const unmapped: string[] = []
  // "security analysts & sysadmins" → ["security analysts", "sysadmins"]
  const parts = (text ?? '').toLowerCase().split(/\s*(?:&|,|\band\b)\s*/).map((p) => p.trim()).filter(Boolean)
  // "network & cloud engineers": the noun at the end applies to the bare words before it
  const lastWord = parts.length ? parts[parts.length - 1].split(/\s+/).pop()! : ''
  for (const raw of parts) {
    const part = RULES.some(([re]) => re.test(raw)) || raw === parts[parts.length - 1] ? raw : `${raw} ${lastWord}`
    const hits = RULES.filter(([re]) => re.test(part)).flatMap(([, a]) => a)
    if (/\bsupport engineers?\b/.test(part)) hits.splice(0, hits.length, 'administrator')
    if (hits.length) hits.forEach((h) => found.add(h))
    else unmapped.push(raw)
  }
  return { audiences: AUDIENCE_VALUES.filter((v) => found.has(v)), unmapped }
}

/** "For architects and IT managers": the visible "Who it's for" chip text, or '' when untagged. */
export function audienceChip(list: readonly string[] | null | undefined): string {
  const s = audienceSentence(list)
  return s ? `For ${s.startsWith('IT ') ? s : s.charAt(0).toLowerCase() + s.slice(1)}` : ''
}
