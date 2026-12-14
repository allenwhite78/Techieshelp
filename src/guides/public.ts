/**
 * What a guide may show the public. Review dates, reviewer, review notes and the freshness internals are
 * admin-only (setup guides §0.4 and §3.4): no verification badges, ever. Pages, twins and JSON-LD all take
 * their data from `toPublicGuide`, and a test checks nothing internal leaks through.
 */
import { MAX_BASE_TITLE } from '../lib/titles'
import type { FreshnessSignal, GuideData, GuideStep } from './types'

export type StepNotice = { tone: 'note' | 'warn'; text: string; href?: string }
export type PublicStep = Omit<GuideStep, never> & { notice?: StepNotice }
export type PublicGuide = Omit<GuideData, 'lastReviewedAt' | 'reviewedBy' | 'reviewNotes' | 'reviewIntervalDays' | 'freshness' | 'needsChalksReview' | 'chalksApproved' | 'steps'> & { steps: PublicStep[] }

const INTERNAL = ['lastReviewedAt', 'reviewedBy', 'reviewNotes', 'reviewIntervalDays', 'freshness', 'needsChalksReview', 'chalksApproved', 'seedHash', 'contentHash'] as const

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Vendor whose documentation a source URL belongs to, for the neutral note. */
export function sourceOwner(url: string): string {
  const h = (() => { try { return new URL(url).hostname } catch { return '' } })()
  if (/(^|\.)microsoft\.com$|(^|\.)azure\.com$/.test(h)) return 'Microsoft'
  if (/(^|\.)aws\.amazon\.com$|(^|\.)amazon\.com$/.test(h)) return 'AWS'
  if (/(^|\.)google\.com$/.test(h)) return 'Google'
  if (/(^|\.)oracle\.com$/.test(h)) return 'Oracle'
  if (/(^|\.)fortinet\.com$/.test(h)) return 'Fortinet'
  if (/(^|\.)paloaltonetworks\.com$/.test(h)) return 'Palo Alto Networks'
  if (/(^|\.)cloudflare\.com$/.test(h)) return 'Cloudflare'
  if (/(^|\.)github\.com$/.test(h)) return 'GitHub'
  return 'The vendor'
}

/**
 * The one reader-facing freshness signal per step (§3.4): a neutral note when a cited page changed
 * (Medium), an amber warning when something is known to be broken (High). Low (review due) shows nothing.
 */
export function stepNotice(step: GuideStep, signals: FreshnessSignal[]): StepNotice | undefined {
  const mine = signals.filter((s) => s.stepKey === step.key)
  const high = mine.find((s) => s.severity === 'high')
  const official = step.sources?.[0]?.url
  if (high) return { tone: 'warn', text: 'This step may be out of date; we’re updating it. Check the official documentation linked below.', href: high.sourceUrl ?? official }
  const changed = mine.find((s) => s.severity === 'medium' && s.signal === 'sourceChanged')
  if (changed) {
    const who = sourceOwner(changed.sourceUrl ?? official ?? '')
    const when = changed.changedOn ? ` on ${fmt(changed.changedOn)}` : ' recently'
    return { tone: 'note', text: `${who} updated its documentation for this step${when}. If what you see differs, follow the linked official page.`, href: changed.sourceUrl ?? official }
  }
  const medium = mine.find((s) => s.severity === 'medium')
  if (medium) return { tone: 'note', text: 'Part of this step may have changed. If what you see differs, follow the linked official page.', href: official }
  return undefined
}

export function toPublicGuide(doc: GuideData): PublicGuide {
  const signals = doc.freshness?.signals ?? []
  const copy: Record<string, unknown> = { ...doc }
  for (const k of INTERNAL) delete copy[k]
  const steps: PublicStep[] = (doc.steps ?? []).map((s) => {
    const notice = stepNotice(s, signals)
    return notice ? { ...s, notice } : { ...s }
  })
  return { ...(copy as Omit<PublicGuide, 'steps'>), steps }
}

/** The public "Updated" date: the latest real content change, falling back to publication. */
export const updatedDate = (g: Pick<GuideData, 'contentUpdatedAt' | 'updatedAt' | 'publishedAt' | 'createdAt'>) =>
  g.contentUpdatedAt || g.publishedAt || g.updatedAt || g.createdAt || new Date(0).toISOString()

/** Step anchors never change once published: #step-<n> as the SEO standard asks, plus the stable key. */
export const stepAnchor = (i: number) => `step-${i + 1}`

/** SEO title (standard §3): "How to set up <thing>: step-by-step guide", shortened to stay within 60 characters. */
export function guideSeoTitle(title: string): string {
  if (/^(how to|create|build|set up|deploy|configure|enable|move|switch|rotate|install|connect|publish|lock|migrate|upgrade|renew)\b/i.test(title)) return title
  // Budget for the " | Techies Help" the layout adds, so the whole title fits in search results.
  const full = `How to set up ${title}: step-by-step guide`
  if (full.length <= MAX_BASE_TITLE) return full
  const short = `How to set up ${title}`
  return short.length <= MAX_BASE_TITLE ? short : title
}

/**
 * "Next steps" links are typed into each guide, so one can point at a guide that isn't public: a lock-out
 * draft waiting for Chalks' approval 404s (found 12 Dec 2026: six published guides linked to three drafts).
 * Keep every link except a `/guides/<slug>` whose slug isn't in `reachable` (published or planned guides).
 * Once the draft is published, the link comes back by itself.
 */
export function reachableNextSteps<T extends { href: string }>(steps: T[] | null | undefined, reachable: Set<string>): T[] {
  return (steps ?? []).filter((n) => {
    const m = /^\/guides\/([a-z0-9-]+)\/?(?:[?#].*)?$/.exec(n.href)
    return !m || reachable.has(m[1])
  })
}

/**
 * Default meta description for a published guide with no SEO description set in the admin. The SEO standard asks
 * for 140–160 characters; guides with short titles came out at 129–137 (found 12 Dec 2026), so use the longer
 * wording when it still fits in 160, and never cut a sentence mid-word.
 */
const VERB_START = /^(how to|create|build|set up|deploy|configure|enable|move|switch|rotate|install|connect|publish|lock|migrate|upgrade|renew|apply|protect|onboard|enrol|enroll|back up|recover|secure|automate|monitor)\b/i

export function guideMetaDescription(title: string, minutes?: number | null): string {
  const lead = VERB_START.test(title) ? title : `Set up ${title}`
  const time = minutes ? ` Takes about ${minutes} minutes.` : ''
  const candidates = [
    `${lead} step by step with portal, CLI and IaC instructions, checks and rollback, and your own values filled in.${time}`,
    `${lead} step by step with portal, CLI and IaC steps, checks and rollback, and your own values filled in.${time}`,
    `${lead} with portal, CLI and IaC steps, checks and rollback, and your own values filled in.${time}`,
    `${lead} with portal and CLI steps, checks, rollback and your own values filled in.${time}`,
    `${lead} with portal and CLI steps, checks, rollback and your values.${time}`,
    `${lead} with portal and CLI steps, checks and rollback.${time}`,
  ]
  return candidates.find((c) => c.length <= 160) ?? candidates[candidates.length - 1]
}
