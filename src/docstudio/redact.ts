/**
 * Redact module settings and review state (handoff §2.2–2.3). Settings without content (which rules are on, the
 * output style, the label codes) are kept with the project. The reader's lists, searches and own patterns can hold
 * names, so they're kept only when the project stores data in this browser, like the files themselves.
 */
import type { Candidate, FindQuery, ListTerm, TextStyle } from './detect'
import { DEFAULT_RULES, type CustomPattern } from './rules'

export type LabelMode = 'none' | 'redacted' | 'codes'

export type RedactSettings = {
  rules: string[]
  textStyle: TextStyle
  labelMode: LabelMode
  /** The reader's own codes, such as "s.40" or "s.43" (FOI exemptions) or "PII". */
  codes: string[]
}

export type RedactLists = {
  always: ListTerm[]
  alwaysMatchCase: boolean
  alwaysWholeWord: boolean
  never: string[]
  searches: FindQuery[]
  custom: CustomPattern[]
}

export const DEFAULT_REDACT: RedactSettings = { rules: DEFAULT_RULES, textStyle: 'tag', labelMode: 'redacted', codes: ['s.40'] }
export const EMPTY_LISTS: RedactLists = { always: [], alwaysMatchCase: false, alwaysWholeWord: true, never: [], searches: [], custom: [] }

/** A box drawn by hand, as fractions of the page or image (so it survives zoom), page 1 for an image. */
export type ManualBox = { id: string; page: number; x: number; y: number; w: number; h: number; accepted: boolean; label?: string }

/** Keep a box inside its page and at least a few pixels big. */
export function clampBox<T extends Pick<ManualBox, 'x' | 'y' | 'w' | 'h'>>(b: T, min = 0.005): T {
  const w = Math.min(1, Math.max(min, b.w))
  const h = Math.min(1, Math.max(min, b.h))
  return { ...b, w, h, x: Math.min(1 - w, Math.max(0, b.x)), y: Math.min(1 - h, Math.max(0, b.y)) }
}

/** A box from two corners, in either drag direction. */
export const boxFrom = (x1: number, y1: number, x2: number, y2: number) => clampBox({ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) })

/** Turn the always-list textarea (one per line) into terms. */
export const parseLines = (s: string) => [...new Set(s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))]

/** The label shown on a redaction box, per the review settings (handoff §2.3). */
export function labelFor(mode: LabelMode, codes: string[], chosen?: string): string | undefined {
  if (mode === 'none') return undefined
  if (mode === 'redacted') return 'Redacted'
  return chosen && codes.includes(chosen) ? chosen : codes[0]
}

/** Carry review decisions across a re-run (rules or lists changed): same id keeps its tick and label. */
export function carryDecisions(next: Candidate[], prev: Map<string, { accepted: boolean; label?: string }>): (Candidate & { label?: string })[] {
  return next.map((c) => {
    const d = prev.get(c.id)
    return d ? { ...c, accepted: d.accepted, label: d.label } : c
  })
}

/** "12 to redact, 3 left in" for the review summary. */
export function summary(items: { accepted: boolean }[]): string {
  const on = items.filter((i) => i.accepted).length
  const off = items.length - on
  if (!items.length) return 'Nothing found yet'
  return `${on} to redact${off ? `, ${off} left in` : ''}`
}

/** Bands, never counts, for analytics (handoff §2.6: `items_band`). */
export const itemsBand = (n: number) => (n === 0 ? '0' : n <= 5 ? '1-5' : n <= 20 ? '6-20' : n <= 100 ? '21-100' : '100+')
