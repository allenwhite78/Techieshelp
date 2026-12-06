/**
 * Blameless postmortems: timeline with key times, contributing factors, actions with owners,
 * metrics (time to detect, mitigate and resolve) and a language check.
 */
export type EventKind = 'start' | 'detect' | 'escalate' | 'action' | 'mitigate' | 'resolve' | 'note'
export type Event = { at: string; kind: EventKind; text: string }
export type Factor = { kind: 'Technical' | 'Process' | 'Detection' | 'Change' | 'Dependency' | 'Communication'; text: string }
export type Action = { text: string; type: 'Prevent' | 'Detect' | 'Mitigate' | 'Process'; owner: string; due: string; priority: 'P1' | 'P2' | 'P3'; ticket: string }
export type Doc = {
  title: string; date: string; authors: string; status: 'Draft' | 'In review' | 'Final'; severity: string
  summary: string; impact: string; usersAffected: string
  events: Event[]; trigger: string; factors: Factor[]
  wentWell: string; wentBadly: string; lucky: string; actions: Action[]; lessons: string
}
export const KIND_LABEL: Record<EventKind, string> = { start: 'Impact starts', detect: 'Detected', escalate: 'Escalated', action: 'Action', mitigate: 'Mitigated', resolve: 'Resolved', note: 'Note' }
export const BLANK: Doc = { title: '', date: '', authors: '', status: 'Draft', severity: 'SEV2', summary: '', impact: '', usersAffected: '', events: [], trigger: '', factors: [], wentWell: '', wentBadly: '', lucky: '', actions: [], lessons: '' }

export const SAMPLE: Doc = {
  title: 'Checkout errors after payment gateway certificate expiry', date: '2026-11-18', authors: 'Platform team', status: 'In review', severity: 'SEV1',
  summary: 'For 47 minutes, 62% of card payments on the Contoso web shop failed because the client certificate used to authenticate to the payment gateway expired.',
  impact: 'About 3,100 failed checkout attempts; an estimated £41,000 of orders delayed, of which most completed on retry. No data was exposed.', usersAffected: 'Online customers paying by card (store tills unaffected)',
  events: [
    { at: '2026-11-18T09:00', kind: 'start', text: 'Client certificate for the payment gateway expires; new TLS sessions start failing' },
    { at: '2026-11-18T09:14', kind: 'detect', text: 'Checkout error-rate alert fires (5% threshold)' },
    { at: '2026-11-18T09:18', kind: 'escalate', text: 'On-call engineer declares a major incident; incident manager joins' },
    { at: '2026-11-18T09:31', kind: 'action', text: 'Gateway logs show certificate_expired; certificate team paged' },
    { at: '2026-11-18T09:44', kind: 'mitigate', text: 'Renewed certificate deployed to the payment service' },
    { at: '2026-11-18T09:47', kind: 'resolve', text: 'Error rate back to normal; incident resolved' },
  ],
  trigger: 'The payment gateway client certificate reached its expiry date.',
  factors: [
    { kind: 'Detection', text: 'Certificate expiry monitoring covered public website certificates but not client certificates held in the secret store' },
    { kind: 'Process', text: 'Renewal reminders went to a shared mailbox that was retired in September' },
    { kind: 'Technical', text: 'Long-lived TLS connections kept some payments working, which made the failure partial and slower to diagnose' },
  ],
  wentWell: 'The error-rate alert fired within 14 minutes\nThe renewed certificate was deployed without a code change',
  wentBadly: 'It took 13 minutes to find the error in the gateway logs\nCustomers saw a generic error message with no retry advice',
  lucky: 'It happened on a weekday morning with the certificate team in the office',
  actions: [
    { text: 'Monitor expiry of every certificate in the secret store, alerting at 30 and 7 days', type: 'Detect', owner: 'Platform team', due: '2026-12-05', priority: 'P1', ticket: 'PLAT-412' },
    { text: 'Automate renewal of the gateway client certificate', type: 'Prevent', owner: 'Payments team', due: '2027-01-31', priority: 'P2', ticket: 'PAY-88' },
    { text: 'Show a “please try again in a few minutes” message when the gateway is unavailable', type: 'Mitigate', owner: 'Web team', due: '2027-01-15', priority: 'P2', ticket: 'WEB-1204' },
    { text: 'Review all notifications sent to retired shared mailboxes', type: 'Process', owner: 'IT operations', due: '2026-12-19', priority: 'P2', ticket: '' },
  ],
  lessons: 'Inventory every certificate, not just the public ones\nPartial failures need dashboards that show success rate per dependency',
}

const minutes = (a?: string, b?: string) => (a && b ? (new Date(b).getTime() - new Date(a).getTime()) / 60000 : null)
export function metrics(d: Doc) {
  const first = (k: EventKind) => d.events.filter((e) => e.kind === k && e.at).map((e) => e.at).sort()[0]
  const start = first('start'), detect = first('detect'), mitigate = first('mitigate'), resolve = first('resolve')
  return { start, ttd: minutes(start, detect), ttm: minutes(start, mitigate), ttr: minutes(start, resolve), detectToMitigate: minutes(detect, mitigate) }
}
export const dur = (m: number | null) => (m === null ? '–' : m < 0 ? 'check times' : m < 60 ? `${Math.round(m)} min` : m < 2880 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${(m / 1440).toFixed(1)} days`)

/** Phrases that assign blame to people rather than explain how the system allowed the failure. */
const BLAME = [/\bhuman error\b/i, /\b(he|she|they) (forgot|failed|didn[’']t|should have)\b/i, /\bshould have (known|checked|noticed|tested)\b/i, /\b(careless|negligent|incompetent|stupid|sloppy|lazy)\b/i, /\b(fault|blame)\b/i, /\bwas not paying attention\b/i, /\bjust (needed|had) to\b/i]
export function languageCheck(d: Doc): string[] {
  const text = [d.summary, d.impact, d.trigger, ...d.factors.map((f) => f.text), d.wentBadly, ...d.events.map((e) => e.text), d.lessons].join('\n')
  const hits = new Set<string>()
  for (const re of BLAME) { const m = text.match(re); if (m) hits.add(m[0]) }
  return [...hits]
}

export function checks(d: Doc): string[] {
  const w: string[] = []
  const m = metrics(d)
  if (!m.start) w.push('Add when the impact started, so time to detect and time to resolve can be measured.')
  if (m.ttd === null) w.push('Add when the problem was detected, and how (alert, customer report, engineer noticed).')
  if (d.events.some((e, i) => i && e.at && d.events[i - 1].at && e.at < d.events[i - 1].at)) w.push('The timeline isn’t in time order.')
  if (!d.factors.length) w.push('List contributing factors. Incidents rarely have a single root cause.')
  if (!d.actions.some((a) => a.type === 'Prevent' || a.type === 'Detect')) w.push('No action prevents a repeat or detects it sooner.')
  const loose = d.actions.filter((a) => !a.owner.trim() || !a.due).length
  if (loose) w.push(`${loose} action${loose === 1 ? ' has' : 's have'} no owner or due date. Actions without both rarely get done.`)
  if (d.actions.length > 8) w.push('More than 8 actions: prioritise the few that matter most, or they all slip.')
  if (m.ttd !== null && m.ttd > 30) w.push(`It took ${dur(m.ttd)} to detect. Consider an action to detect this sooner.`)
  return w
}

const bl = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => `- ${x}`).join('\n') || '- —'
const t = (at: string) => (at ? at.replace('T', ' ') : '—')
export function markdown(d: Doc): string {
  const m = metrics(d)
  return `# Postmortem: ${d.title || 'untitled'}

| | |
|---|---|
| **Date** | ${d.date || '—'} |
| **Severity** | ${d.severity} |
| **Status** | ${d.status} |
| **Authors** | ${d.authors || '—'} |
| **Time to detect** | ${dur(m.ttd)} |
| **Time to mitigate** | ${dur(m.ttm)} |
| **Time to resolve** | ${dur(m.ttr)} |

This is a blameless postmortem: it looks at how our systems and processes allowed this to happen, not at who did what.

## Summary
${d.summary || '—'}

## Impact
${d.impact || '—'}${d.usersAffected ? `\n\n**Who was affected:** ${d.usersAffected}` : ''}

## Timeline
| Time | | Event |
|---|---|---|
${d.events.map((e) => `| ${t(e.at)} | ${KIND_LABEL[e.kind]} | ${e.text} |`).join('\n') || '| — | | |'}

## What happened and why
**Trigger:** ${d.trigger || '—'}

**Contributing factors:**
${d.factors.map((f) => `- **${f.kind}:** ${f.text}`).join('\n') || '- —'}

## What went well
${bl(d.wentWell)}

## What didn’t go well
${bl(d.wentBadly)}

## Where we got lucky
${bl(d.lucky)}

## Actions
| Action | Type | Owner | Priority | Due | Ticket |
|---|---|---|---|---|---|
${d.actions.map((a) => `| ${a.text} | ${a.type} | ${a.owner || '—'} | ${a.priority} | ${a.due || '—'} | ${a.ticket || '—'} |`).join('\n') || '| — | | | | | |'}

## Lessons learned
${bl(d.lessons)}
`
}
