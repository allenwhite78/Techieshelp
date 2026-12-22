/**
 * Change risk: impact (what breaks if it goes wrong) × likelihood (how likely it is to go wrong),
 * then change type, approvals, required mitigations and a CAB summary.
 */
export type Q = { key: keyof Answers; label: string; axis: 'impact' | 'likelihood'; options: { label: string; score: number }[] }

export const QUESTIONS: Q[] = [
  { key: 'service', label: 'What could be affected?', axis: 'impact', options: [{ label: 'Nothing users rely on (test, dev)', score: 1 }, { label: 'An internal service with a workaround', score: 2 }, { label: 'A business-critical service', score: 3 }, { label: 'A customer-facing or regulated service', score: 4 }] },
  { key: 'users', label: 'Who would notice if it went wrong?', axis: 'impact', options: [{ label: 'A few people', score: 1 }, { label: 'A team or department', score: 2 }, { label: 'The whole organisation', score: 3 }, { label: 'Customers or the public', score: 4 }] },
  { key: 'outage', label: 'Planned downtime', axis: 'impact', options: [{ label: 'None', score: 1 }, { label: 'Within an agreed maintenance window', score: 2 }, { label: 'Outside a maintenance window', score: 4 }] },
  { key: 'complexity', label: 'How complex is it?', axis: 'likelihood', options: [{ label: 'One setting or component', score: 1 }, { label: 'Several components, one team', score: 2 }, { label: 'Several systems or teams', score: 3 }, { label: 'Major: architecture or data migration', score: 4 }] },
  { key: 'experience', label: 'Have we done this before?', axis: 'likelihood', options: [{ label: 'Routinely, successfully', score: 1 }, { label: 'Once or twice here', score: 2 }, { label: 'Only elsewhere or by a supplier', score: 3 }, { label: 'Never', score: 4 }] },
  { key: 'testing', label: 'Testing', axis: 'likelihood', options: [{ label: 'Tested in a production-like environment', score: 1 }, { label: 'Tested in a test environment', score: 2 }, { label: 'Partly tested', score: 3 }, { label: 'Not tested', score: 4 }] },
  { key: 'backout', label: 'Backout plan', axis: 'likelihood', options: [{ label: 'Automated and tested', score: 1 }, { label: 'Documented and tested', score: 2 }, { label: 'Documented, not tested', score: 3 }, { label: 'No backout possible', score: 4 }] },
  { key: 'timing', label: 'When', axis: 'likelihood', options: [{ label: 'Maintenance window, quiet period', score: 1 }, { label: 'Business hours', score: 2 }, { label: 'Peak period or change freeze', score: 4 }] },
]
export type Answers = { service: number; users: number; outage: number; complexity: number; experience: number; testing: number; backout: number; timing: number; security: boolean; supplier: boolean; monitoring: boolean; preApproved: boolean; emergency: boolean }
export const DEFAULT_ANSWERS: Answers = { service: 1, users: 1, outage: 0, complexity: 1, experience: 0, testing: 1, backout: 1, timing: 0, security: false, supplier: false, monitoring: true, preApproved: false, emergency: false }

export type Details = { title: string; description: string; reason: string; start: string; end: string; implementer: string; plan: string; backoutPlan: string; verification: string; comms: string }
export const BLANK_DETAILS: Details = { title: '', description: '', reason: '', start: '', end: '', implementer: '', plan: '', backoutPlan: '', verification: '', comms: '' }
export const SAMPLE: { a: Answers; d: Details } = {
  a: { service: 2, users: 2, outage: 1, complexity: 1, experience: 1, testing: 1, backout: 1, timing: 0, security: true, supplier: false, monitoring: true, preApproved: false, emergency: false },
  d: {
    title: 'Upgrade Contoso VPN gateways to firmware 7.4.6', description: 'Upgrade both HA VPN gateways at the London data centre, one at a time, to fix a published vulnerability.',
    reason: 'Vendor security advisory rated high; the current firmware is affected.', start: '2026-12-10T21:00', end: '2026-12-10T23:30', implementer: 'Network team (on call: A. Patel)',
    plan: '1. Back up configs\n2. Fail over to the secondary gateway\n3. Upgrade the primary and verify tunnels\n4. Fail back, upgrade the secondary\n5. Verify all site-to-site tunnels and remote access',
    backoutPlan: 'Boot the previous firmware image from the alternate partition (about 10 minutes per gateway) and restore the saved config.',
    verification: 'All 14 site-to-site tunnels up; test remote access login from two test accounts; no errors in the gateway log for 15 minutes.',
    comms: 'Service desk briefed; notice on the IT status page 48 hours before; remote workers warned of a possible 2-minute disconnect.',
  },
}

export type Level = 'Low' | 'Medium' | 'High' | 'Very high'
export type Result = { impact: number; likelihood: number; score: number; level: Level; type: 'Standard' | 'Normal' | 'Emergency'; approvals: string[]; mitigations: string[]; reasons: string[]; leadDays: number }

const pick = (q: Q, i: number) => q.options[Math.min(q.options.length - 1, Math.max(0, i))]

/** A question's label ready for its answer: "Testing:", "How complex is it?". */
const ask = (label: string) => (label.endsWith('?') ? label : `${label}:`)

export function assess(a: Answers): Result {
  const scores = (axis: Q['axis']) => QUESTIONS.filter((q) => q.axis === axis).map((q) => pick(q, a[q.key] as number).score)
  // Impact is the worst case; likelihood averages the risk factors, pulled up by the worst one.
  let impact = Math.max(...scores('impact'))
  if (a.security && impact < 4) impact += 1
  const lk = scores('likelihood')
  let likelihood = Math.round((lk.reduce((s, x) => s + x, 0) / lk.length + Math.max(...lk)) / 2)
  if (a.supplier) likelihood = Math.min(4, likelihood + 1)
  if (!a.monitoring) likelihood = Math.min(4, likelihood + 1)
  const score = impact * likelihood
  const level: Level = score >= 12 ? 'Very high' : score >= 8 ? 'High' : score >= 4 ? 'Medium' : 'Low'
  const reasons: string[] = []
  for (const q of QUESTIONS) { const o = pick(q, a[q.key] as number); if (o.score >= 3) reasons.push(`${ask(q.label)} ${o.label.toLowerCase()}`) }
  if (a.security) reasons.push('It changes security controls or compliance scope')
  if (a.supplier) reasons.push('It depends on a supplier or third party')
  if (!a.monitoring) reasons.push('There’s no way to check it worked')

  const type = a.emergency ? 'Emergency' : a.preApproved && level === 'Low' ? 'Standard' : 'Normal'
  const approvals = type === 'Standard' ? ['None: pre-approved standard change (log it and follow the template)']
    : type === 'Emergency' ? ['Emergency CAB (ECAB) or the on-call change authority', 'Retrospective review at the next CAB']
    : level === 'Low' ? ['Change manager or peer review'] : level === 'Medium' ? ['Change advisory board (CAB)', 'Service owner'] : ['CAB', 'Service owner', 'Business owner of affected services', ...(level === 'Very high' ? ['Head of IT or delegated authority'] : [])]
  const mitigations: string[] = []
  if (a.testing >= 2) mitigations.push('Test in a production-like environment, or do a smaller pilot first')
  if (a.backout >= 2) mitigations.push('Test the backout plan, and set the point at which you will back out')
  if (a.backout >= 3) mitigations.push('No backout: take a full backup or snapshot first and get explicit business sign-off')
  if (a.timing >= 2) mitigations.push('Move it out of the peak period or freeze, or get an exception approved')
  if (a.complexity >= 2) mitigations.push('Split it into smaller changes that can be done and verified separately')
  if (a.experience >= 2) mitigations.push('Rehearse it, and have someone who has done it before on hand (or the supplier on the call)')
  if (!a.monitoring) mitigations.push('Define how you’ll check it worked: tests, dashboards and alerts to watch')
  if (pick(QUESTIONS[2], a.outage).score >= 2) mitigations.push('Tell affected users in advance, and put a notice on the status page')
  if (level === 'High' || level === 'Very high') mitigations.push('Write a step-by-step runbook with timings and a named decision-maker for go/no-go')
  const leadDays = type === 'Emergency' ? 0 : type === 'Standard' ? 0 : level === 'Low' ? 2 : level === 'Medium' ? 5 : 10
  return { impact, likelihood, score, level, type, approvals, mitigations, reasons, leadDays }
}

export function checks(d: Details, r: Result): string[] {
  const w: string[] = []
  if (d.start && d.end && new Date(d.end) <= new Date(d.start)) w.push('The window ends before it starts.')
  if (d.start && r.leadDays) {
    const days = (new Date(d.start).getTime() - Date.now()) / 86400000
    if (days < r.leadDays && days > -1) w.push(`A ${r.level.toLowerCase()}-risk normal change usually needs ${r.leadDays} days’ notice for review; this one starts in ${Math.max(0, days).toFixed(1)}.`)
  }
  if (r.level !== 'Low' && !d.backoutPlan.trim()) w.push('Add a backout plan: CAB will ask for it.')
  if (!d.verification.trim()) w.push('Add how you’ll verify success.')
  return w
}

const lines = (s: string) => s.trim() || '—'
export function summary(d: Details, a: Answers, r: Result): string {
  return `# Change request: ${d.title || 'untitled'}

| | |
|---|---|
| **Type** | ${r.type} |
| **Risk** | ${r.level} (impact ${r.impact}/4 × likelihood ${r.likelihood}/4 = ${r.score}) |
| **Window** | ${d.start ? d.start.replace('T', ' ') : '—'} to ${d.end ? d.end.replace('T', ' ') : '—'} |
| **Implementer** | ${d.implementer || '—'} |
| **Approvals** | ${r.approvals.join('; ')} |

## What and why
${lines(d.description)}

**Reason:** ${lines(d.reason)}

## Risk assessment
${QUESTIONS.map((q) => `- ${ask(q.label)} ${pick(q, a[q.key] as number).label}`).join('\n')}
- Security or compliance impact: ${a.security ? 'yes' : 'no'}
- Supplier involved: ${a.supplier ? 'yes' : 'no'}
- Verification and monitoring planned: ${a.monitoring ? 'yes' : 'no'}
${r.reasons.length ? `\n**Main risk factors:** ${r.reasons.join('; ')}.\n` : ''}
## Implementation plan
${lines(d.plan)}

## Backout plan
${lines(d.backoutPlan)}

## Verification
${lines(d.verification)}

## Communications
${lines(d.comms)}
${r.mitigations.length ? `\n## Recommended mitigations\n${r.mitigations.map((m) => `- ${m}`).join('\n')}\n` : ''}`
}
