/**
 * "Report a wrong date" on every IT Calendar item (handoff §4 rule 3). Pure validation; the route wires it to an
 * improvement task for the IT deadline calendar tool (itemType app). Only the event id and the reader's message
 * are kept: no IP, user agent or stack.
 */
export type DateReport = { event: string; text: string }

export function parseDateReport(body: unknown, knownIds: Set<string>): { ok: true; report: DateReport } | { ok: false; status: number; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, status: 400, error: 'Invalid request.' }
  const b = body as Record<string, unknown>
  if (typeof b.website === 'string' && b.website.trim()) return { ok: false, status: 400, error: 'Invalid request.' } // honeypot
  const event = typeof b.event === 'string' ? b.event : ''
  if (!/^[a-z0-9./_-]{3,160}$/i.test(event) || !knownIds.has(event)) return { ok: false, status: 400, error: 'That date wasn’t found.' }
  const text = (typeof b.text === 'string' ? b.text : '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, 500)
  if (text.length < 5) return { ok: false, status: 400, error: 'Say what’s wrong, ideally with a link to the vendor’s page.' }
  return { ok: true, report: { event, text } }
}

export const REPORT_ITEM = { itemType: 'app' as const, itemId: 'it-deadline-calendar' }
export const reportKey = (event: string) => `app:it-deadline-calendar:${event}:readerReport`
