import type { Action, Scene } from '../types'

/**
 * No. 144 (handoff part 2 §3.9): handling a subject access request under UK GDPR, following the ICO's guidance:
 * recognise the request, verify identity proportionately, the one-month clock (paused for ID, a permitted fee or
 * genuine clarification; extendable by two months), a reasonable and proportionate search, third-party data, and the
 * copy plus supplementary information. Not legal advice. ArchiMate elements; the organisation is fictional.
 */
const SYS: [string, string][] = [['crm', 'CRM'], ['mail', 'Email'], ['hr', 'Support tickets'], ['logs', 'Call recordings']]
export const gdprSubjectAccessRequest: Scene = {
  slug: 'gdpr-subject-access-request',
  title: 'A GDPR subject access request',
  summary: 'Follow a UK GDPR subject access request through an organisation: recognising it, checking identity, the one-month time limit and when it pauses or extends, searching systems, handling other people’s data, and what the response must contain.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'person', kind: 'archimate:business-actor', label: 'Customer (data subject)', x: 20, y: 240, w: 220, h: 80 },
    { id: 'privacy', kind: 'archimate:business-role', label: 'Privacy team', x: 380, y: 240, w: 240, h: 80, hidden: true },
    { id: 'clock', kind: 'archimate:assessment', label: 'Time limit: one month', x: 380, y: 60, w: 240, h: 70, hidden: true },
    ...SYS.map(([id, label], i) => ({ id, kind: 'archimate:data-object' as const, label, x: 820, y: 40 + i * 125, w: 300, h: 80, hidden: true })),
    { id: 'reply', kind: 'archimate:business-object', label: 'Response: copy of the data and supplementary information', x: 330, y: 470, w: 340, h: 90, hidden: true },
  ],
  edges: [
    { id: 'req', from: 'person', to: 'privacy', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' , hidden: true },
    ...SYS.map(([id]) => ({ id: `s-${id}`, from: 'privacy', to: id, kind: 'archimate:access' as const, fromSide: 'right' as const, toSide: 'left' as const, hidden: true })),
    { id: 'out', from: 'privacy', to: 'reply', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'send', from: 'reply', to: 'person', kind: 'archimate:flow', fromSide: 'left', toSide: 'bottom', hidden: true },
  ],
  steps: [
    {
      id: 'request', title: 'A request can arrive any way',
      caption: 'A customer emails support: “send me everything you hold about me”. That is a subject access request. It doesn’t need a form, special wording or to go to a particular team, so staff need to recognise one and pass it on quickly.',
      actions: [{ do: 'show', target: 'privacy' }, { do: 'draw', edge: 'req', at: 300 }, { do: 'packet', edge: 'req', label: 'SAR by email', at: 600 }],
    },
    {
      id: 'clock', title: 'The clock starts',
      caption: 'The organisation must respond without undue delay and within one month of receiving the request. A fee can’t be charged in most cases. Logging the date received matters, because the deadline is a calendar date.',
      actions: [{ do: 'show', target: 'clock' }, { do: 'badge', target: 'clock', text: 'Due 3 April', tone: 'warn', sticky: true, at: 400 }],
    },
    {
      id: 'identity', title: 'Check identity, proportionately',
      caption: 'Before sending personal data, be reasonably sure who is asking. If the email comes from the address on file, that may be enough; if not, ask for proof. The time limit starts once the proof is received.',
      actions: [{ do: 'packet', edge: 'req', label: 'proof of ID?', colour: 'amber', reverse: true }, { do: 'highlight', target: 'person', colour: 'amber', at: 900 }],
    },
    {
      id: 'pause', title: 'Clarify, or extend',
      caption: 'Where the organisation holds a lot about someone and genuinely needs to know what they want, it can ask, and the clock pauses until they reply. For complex requests it can extend by two more months, telling the person why within the first month.',
      actions: [{ do: 'badge', target: 'clock', text: 'Paused for clarification', tone: 'warn' }, { do: 'highlight', target: 'clock', colour: 'amber', pulse: true }],
    },
    {
      id: 'search', title: 'A reasonable and proportionate search',
      caption: 'Search every system likely to hold the person’s data: the CRM, email, support tickets, call recordings and more. The search must be reasonable and proportionate, which is easier if you already know where personal data lives.',
      actions: [{ do: 'show', target: SYS.map(([id]) => id) }, ...SYS.map(([id], i): Action => ({ do: 'draw', edge: `s-${id}`, at: 300 + i * 200 })), ...SYS.map(([id], i): Action => ({ do: 'packet', edge: `s-${id}`, label: 'search', at: 1200 + i * 300 }))],
    },
    {
      id: 'others', title: 'Other people’s data',
      caption: 'Emails and recordings often mention other people: colleagues, other customers. Their data usually needs to be removed or redacted unless they agree or it is reasonable to disclose it. Some exemptions can also apply; record each decision.',
      actions: [{ do: 'badge', target: 'mail', text: 'Redact third parties', tone: 'warn' }, { do: 'badge', target: 'logs', text: 'Redact third parties', tone: 'warn', at: 300 }],
    },
    {
      id: 'respond', title: 'What the response includes',
      caption: 'The person gets a copy of their data and supplementary information: why it is used, who it is shared with, how long it is kept, where it came from, their other rights and how to complain to the ICO. Send it securely and keep a record.',
      actions: [{ do: 'show', target: 'reply' }, { do: 'draw', edge: 'out', at: 300 }, { do: 'draw', edge: 'send', at: 700 }, { do: 'packet', edge: 'send', label: 'secure delivery', colour: 'lime', at: 1100 }, { do: 'badge', target: 'clock', text: 'Sent 28 March', tone: 'ok', at: 2200 }],
    },
  ],
  transcript: 'Based on the UK Information Commissioner’s Office guidance on the right of access under UK GDPR, summarised in our own words. This is general information, not legal advice; check the ICO’s current guidance and take advice for specific cases. The organisation and dates are fictional.',
  related: { tools: ['dpia-screening', 'data-retention-planner'], walkthroughs: ['data-lineage', 'master-data-golden-record', 'data-quality-checks'] },
}
