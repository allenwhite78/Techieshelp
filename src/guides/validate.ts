/**
 * Guide checks, run on every save (collection hook) and in CI over the seed files (setup guides part 2 §2.9).
 * Errors block a save or a merge; warnings are listed in the PR checklist.
 */
import { PLACEHOLDER, SECRET_KEY, placeholders } from './template'
import type { GuideData, GuideStep } from './types'

export type GuideIssue = { level: 'error' | 'warn'; where: string; msg: string }

export const MAX_STEPS = 25
const KEY = /^[a-z0-9][a-z0-9-]{0,62}$/
const VAR_KEY = /^[a-zA-Z][a-zA-Z0-9_]{0,40}$/
/** Placeholder values must look obviously fake (part 2 §2.3.5). */
const REALISTIC_SECRET = /(AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{20,}|xox[bap]-[A-Za-z0-9-]{10,}|sk_live_[A-Za-z0-9]{10,})/
/** "Fixes" that disable a security control (part 2 §2.3.3). Allowed only in a step labelled as temporary diagnosis. */
const DISABLES_CONTROL = /(chmod\s+(-R\s+)?777|setenforce\s+0|Set-MpPreference\s+-DisableRealtimeMonitoring\s+\$?true|netsh\s+advfirewall\s+set\s+\w+\s+state\s+off|ufw\s+disable|systemctl\s+(stop|disable)\s+firewalld)/i

/** Lock-out-risk guides need Chalks' review and the lock-out sections (part 2 §2.3.2). */
export const LOCKOUT_HINT = /conditional access|break-?glass|emergency access|\bmfa\b|multi-?factor|firewall|admin access|privileged/i

export const codeFields = (s: GuideStep): [string, string | null | undefined][] => [
  ['cli', s.cli?.code],
  ['powershell', s.powershell],
  ['bicep', s.bicep],
  ['terraform', s.terraform],
  ['verify', s.verify?.code],
]

/** All the text in a step that may hold placeholders. */
function stepTexts(s: GuideStep): [string, string | null | undefined][] {
  return [
    ...codeFields(s),
    ['title', s.title],
    ['why', s.why],
    ['watchOut', s.watchOut],
    ['expected', s.verify?.expected],
    ['rollback', s.rollback],
    ...(s.portal?.breadcrumb ?? []).map((b, i) => [`breadcrumb ${i + 1}`, b.item] as [string, string]),
    ...(s.portal?.settings ?? []).flatMap((r, i) => [[`setting ${i + 1}`, r.value], [`setting ${i + 1} note`, r.note]] as [string, string | null | undefined][]),
  ]
}

export function validateGuide(g: Partial<GuideData>): GuideIssue[] {
  const out: GuideIssue[] = []
  const err = (where: string, msg: string) => out.push({ level: 'error', where, msg })
  const warn = (where: string, msg: string) => out.push({ level: 'warn', where, msg })
  const vars = g.variables ?? []
  const known = new Set(vars.map((v) => v.key))

  if (g.slug !== undefined && !KEY.test(g.slug)) err('guide', `slug "${g.slug}" must be lowercase letters, numbers and hyphens`)
  if (g.slug === 'vendor' || g.slug === 'vendors') err('guide', `slug "${g.slug}" is reserved for the vendor pages`)
  const seenVar = new Set<string>()
  for (const v of vars) {
    if (!VAR_KEY.test(v.key)) err(`variable ${v.key}`, 'keys are letters, numbers and underscores, starting with a letter')
    if (seenVar.has(v.key)) err(`variable ${v.key}`, 'duplicate key')
    seenVar.add(v.key)
    if (SECRET_KEY.test(v.key) || SECRET_KEY.test(v.label ?? '')) err(`variable ${v.key}`, 'guides never ask for secrets: say "enter at the prompt" or "store in Key Vault / Secrets Manager" instead')
    if (v.pattern) {
      try { new RegExp(v.pattern) } catch { err(`variable ${v.key}`, 'pattern is not a valid regular expression') }
      try { if (!new RegExp(v.pattern).test(v.default)) err(`variable ${v.key}`, 'the default value does not match its own pattern') } catch { /* reported above */ }
    }
  }

  if (g.status && g.status !== 'planned') {
    for (const [k, label] of [['summary', 'summary'], ['outcome', 'outcome'], ['costNote', 'cost note']] as const) if (!String(g[k] ?? '').trim()) err('guide', `needs a ${label}`)
    if (!g.timeMinutes || g.timeMinutes < 1) err('guide', 'needs a time estimate in minutes')
  }
  const steps = g.steps ?? []
  if (g.status === 'published' && !steps.length) err('guide', 'a published guide needs steps')
  if (steps.length > MAX_STEPS) err('guide', `${steps.length} steps: over ${MAX_STEPS} means split it into a series`)
  const keys = new Set<string>()
  steps.forEach((s, i) => {
    const at = `step ${i + 1}${s.title ? ` (${s.title})` : ''}`
    if (!s.key || !KEY.test(s.key)) err(at, 'needs a key: lowercase letters, numbers and hyphens')
    else if (keys.has(s.key)) err(at, `duplicate key "${s.key}"`)
    keys.add(s.key)
    if (!s.why?.trim()) err(at, 'needs "Why"')
    if (!s.verify?.expected?.trim()) err(at, 'needs "Check it worked"')
    if (!s.rollback?.trim()) err(at, 'needs "Undo" (or "Nothing to undo")')
    if (!s.local && !(s.sources ?? []).some((x) => /^https:\/\//.test(x.url ?? ''))) err(at, 'needs at least one official source (https), unless it is a purely local step')
    for (const src of s.sources ?? []) if (src.url && !/^https:\/\//.test(src.url)) err(at, `source "${src.url}" must be https`)
    const methods = [s.portal?.breadcrumb?.length || s.portal?.settings?.length, s.cli?.code, s.powershell, s.bicep, s.terraform].filter(Boolean).length
    if (!methods && !s.local) warn(at, 'no method tabs: add Portal, CLI, PowerShell or IaC')
    for (const [field, text] of stepTexts(s)) {
      for (const key of placeholders(text)) if (!known.has(key)) err(`${at} ${field}`, `unknown placeholder {{${key}}}`)
    }
    for (const [field, code] of codeFields(s)) {
      if (code && REALISTIC_SECRET.test(code)) err(`${at} ${field}`, 'looks like a real secret: use an obviously fake placeholder')
      if (code && DISABLES_CONTROL.test(code) && !/temporar/i.test(s.title + (s.watchOut ?? ''))) err(`${at} ${field}`, 'disables a security control: only as a labelled, temporary diagnostic step with a "turn it back on" step')
    }
    if (s.cli?.code && !s.cli.tool) warn(at, 'CLI snippet has no tool set (az, aws, gcloud, oci or other), so the freshness check can’t test it')
  })

  // Shown on cards, feeds, search and meta tags, where nothing fills placeholders: plain text only.
  const plainOnly: [string, string | null | undefined][] = [
    ['title', g.title], ['summary', g.summary], ['outcome', g.outcome], ['inShort', g.inShort],
    ...(g.keyPoints ?? []).map((p, i) => [`key point ${i + 1}`, p.point] as [string, string]),
    ...(g.faqs ?? []).flatMap((f, i) => [[`FAQ ${i + 1} question`, f.question], [`FAQ ${i + 1} answer`, f.answer]] as [string, string][]),
  ]
  for (const [field, text] of plainOnly) if (placeholders(text).length) err(field, 'placeholders aren’t filled in here: write it without {{…}}')
  const guideTexts: [string, string | null | undefined][] = [
    ['finalChecks', g.finalChecks], ['teardown', g.teardown],
    ['licences', g.licences], ['blastRadius', g.blastRadius], ['productionWarning', g.productionWarning],
    ['lockout.beforeYouStart', g.lockout?.beforeYouStart], ['lockout.undo', g.lockout?.undo],
    ...(g.prerequisites ?? []).map((p, i) => [`prerequisite ${i + 1}`, p.item] as [string, string]),
    ...(g.roles ?? []).map((r, i) => [`role ${i + 1}`, r.role] as [string, string]),
    ...(g.goodLooksLike ?? []).map((p, i) => [`what good looks like ${i + 1}`, p.item] as [string, string]),
  ]
  for (const [field, text] of guideTexts) {
    for (const key of placeholders(text)) if (!known.has(key)) err(field, `unknown placeholder {{${key}}}`)
  }

  if (g.status === 'published') {
    if (!g.inShort?.trim()) err('guide', 'needs "In short"')
    const faqs = g.faqs?.length ?? 0
    if (faqs < 3 || faqs > 6) err('guide', `needs 3–6 FAQs (has ${faqs})`)
    if (g.guideType === 'deploy' && !g.teardown?.trim()) err('guide', 'deploy guides need a teardown and cost section')
    if (g.guideType === 'baseline' && !g.goodLooksLike?.length) err('guide', 'baseline guides need a "What good looks like" checklist')
    if (g.needsChalksReview && !g.chalksApproved) err('guide', 'needs Chalks’ review: tick "Approved by Chalks" before publishing')
  }
  if (g.needsChalksReview && !(g.lockout?.beforeYouStart?.trim() && g.lockout?.undo?.trim())) err('guide', 'lock-out-risk guides need "Before you start" (break-glass, second session) and "How to undo if you lock yourself out"')
  if (!g.needsChalksReview && LOCKOUT_HINT.test(`${g.title ?? ''} ${g.summary ?? ''}`)) warn('guide', 'looks like it could lock people out: consider ticking "Needs Chalks’ review"')
  return out
}

/** Every `{{…}}` placeholder anywhere in a guide, for tests and the PR checklist. */
export const allPlaceholders = (g: Partial<GuideData>) => [...new Set((g.steps ?? []).flatMap((s) => stepTexts(s).flatMap(([, t]) => placeholders(t))))]

export { PLACEHOLDER }
