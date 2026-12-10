/**
 * Reader reports of outdated steps (setup guides §3.4). Validation, abuse limits and task merging are pure
 * so they're tested; the route (src/app/api/guide-report/route.ts) only wires them to Payload.
 *
 * Rate limits use the shared in-memory limiter (src/lib/rateLimit.ts) and bots are refused with isBot()
 * (src/lib/engage.ts), both in the route. No IP or user agent is stored or logged.
 */
import { REPORT_REASON_LABELS, type ReportReason } from './reportReasons'

export { REPORT_REASON_LABELS, type ReportReason }

export type ReportInput = { guide: string; step: string; reason: ReportReason; text: string; email?: string }

/** Clean and validate a request body. Returns the report or a plain-English error. */
export function parseReport(body: unknown): { ok: true; report: ReportInput } | { ok: false; status: number; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, status: 400, error: 'Invalid request.' }
  const b = body as Record<string, unknown>
  if (typeof b.website === 'string' && b.website.trim()) return { ok: false, status: 400, error: 'Invalid request.' } // honeypot
  const guide = typeof b.guide === 'string' ? b.guide : ''
  const step = typeof b.step === 'string' ? b.step : ''
  if (!/^[a-z0-9-]{1,80}$/.test(guide) || !/^[a-z0-9-]{1,63}$/.test(step)) return { ok: false, status: 400, error: 'Invalid request.' }
  const reason = typeof b.reason === 'string' && b.reason in REPORT_REASON_LABELS ? (b.reason as ReportReason) : null
  if (!reason) return { ok: false, status: 400, error: 'Pick what’s wrong.' }
  const text = (typeof b.text === 'string' ? b.text : '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, 500)
  const rawEmail = typeof b.email === 'string' ? b.email.trim().slice(0, 200) : ''
  if (rawEmail && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(rawEmail)) return { ok: false, status: 400, error: 'That email address doesn’t look right.' }
  return { ok: true, report: { guide, step, reason, text, ...(rawEmail ? { email: rawEmail } : {}) } }
}

export const dedupeKey = (itemType: string, itemId: string | number, step: string | null | undefined, signal: string) => `${itemType}:${itemId}:${step ?? '-'}:${signal}`

type Existing = { reports?: number | null; evidence?: unknown; severity?: string | null } | undefined

/** Merge a report into the open task for that step: count it, keep the latest 20 notes, High at 3+ reports. */
export function mergeReport(existing: Existing, r: ReportInput, now = new Date().toISOString()) {
  const reports = (existing?.reports ?? 0) + 1
  const prev = (existing?.evidence as { reports?: unknown[] } | undefined)?.reports ?? []
  const note = { at: now, reason: r.reason, ...(r.text ? { text: r.text } : {}) }
  return {
    reports,
    severity: (reports >= 3 ? 'high' : 'medium') as 'high' | 'medium',
    evidence: { reports: [...prev, note].slice(-20) },
  }
}
