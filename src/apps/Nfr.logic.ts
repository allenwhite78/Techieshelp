/** Measurable non-functional requirements from chosen quality attributes and targets. Pure functions. */

export type Values = Record<string, string>
export type Attr = {
  id: string
  name: string
  code: string
  fields: { key: string; label: string; def: string; hint?: string }[]
  statements: (v: Values) => { req: string; measure: string; test: string }[]
}

const n = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0
const downtime = (pct: number, hours: number) => {
  const mins = (1 - pct / 100) * hours * 60
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${Math.round(mins % 60)} min` : `${mins.toFixed(mins < 10 ? 1 : 0)} min`
}

export const ATTRS: Attr[] = [
  {
    id: 'availability', name: 'Availability', code: 'AV',
    fields: [{ key: 'pct', label: 'Availability target (%)', def: '99.9' }, { key: 'hours', label: 'Service hours', def: '24x7', hint: '24x7 or e.g. Mon–Fri 07:00–19:00' }],
    statements: (v) => [{ req: `The service shall be available ${v.pct}% of the time during service hours (${v.hours}) each calendar month, excluding agreed maintenance windows.`, measure: `Allows at most ${downtime(n(v.pct), 730)} of unplanned downtime a month. Measured by synthetic checks every minute from two locations.`, test: 'Monthly availability report from the monitoring tool; failover test passes without breaching the target.' }],
  },
  {
    id: 'performance', name: 'Performance', code: 'PF',
    fields: [{ key: 'p95', label: '95th percentile response time (ms)', def: '500' }, { key: 'p99', label: '99th percentile (ms)', def: '1500' }, { key: 'rps', label: 'At a load of (requests per second)', def: '200' }],
    statements: (v) => [{ req: `User-facing requests shall complete within ${v.p95} ms at the 95th percentile and ${v.p99} ms at the 99th percentile at a sustained load of ${v.rps} requests per second.`, measure: 'Server-side latency from APM, excluding client network time, over any 15-minute window.', test: `Load test at ${v.rps} rps for 30 minutes meets both percentiles with an error rate below 0.1%.` }],
  },
  {
    id: 'scalability', name: 'Scalability', code: 'SC',
    fields: [{ key: 'users', label: 'Peak concurrent users', def: '2,000' }, { key: 'growth', label: 'Growth to plan for (% per year)', def: '30' }, { key: 'scaleMins', label: 'Scale-out time (minutes)', def: '5' }],
    statements: (v) => [{ req: `The service shall support ${v.users} concurrent users at launch and scale to ${Math.round(n(v.users) * (1 + n(v.growth) / 100) ** 3).toLocaleString('en-GB')} within three years (${v.growth}% a year) without redesign.`, measure: `New capacity is added automatically within ${v.scaleMins} minutes of a sustained load increase.`, test: 'Load test at 2× peak shows horizontal scale-out without errors and within the performance targets.' }],
  },
  {
    id: 'recoverability', name: 'Recoverability (RPO / RTO)', code: 'RC',
    fields: [{ key: 'rpo', label: 'RPO: maximum data loss', def: '15 minutes' }, { key: 'rto', label: 'RTO: maximum time to restore', def: '4 hours' }, { key: 'dr', label: 'Disaster recovery location', def: 'a second UK region' }],
    statements: (v) => [
      { req: `In a disaster, no more than ${v.rpo} of committed data shall be lost (RPO).`, measure: 'Backup and replication lag monitored and alerted.', test: 'Restore test from the latest recovery point shows data loss within the RPO.' },
      { req: `The service shall be restored within ${v.rto} (RTO) in ${v.dr}.`, measure: 'Time from invoking DR to the service passing smoke tests.', test: 'DR rehearsal at least once a year, timed and documented.' },
    ],
  },
  {
    id: 'security', name: 'Security', code: 'SE',
    fields: [{ key: 'auth', label: 'User authentication', def: 'single sign-on with Microsoft Entra ID and MFA' }, { key: 'tls', label: 'Minimum TLS version', def: '1.2' }, { key: 'pentest', label: 'Penetration test frequency', def: 'annually and after major changes' }],
    statements: (v) => [
      { req: `All users shall authenticate through ${v.auth}; no local accounts except documented break-glass accounts.`, measure: 'Sign-in logs show 100% SSO and MFA.', test: 'Access review and Conditional Access report.' },
      { req: `All data shall be encrypted in transit (TLS ${v.tls} or later) and at rest (AES-256 or platform equivalent).`, measure: 'TLS scan and storage encryption settings.', test: `External TLS scan rates A or better; configuration review.` },
      { req: `The service shall have no unresolved critical or high vulnerabilities at go-live, and shall be penetration tested ${v.pentest}.`, measure: 'Vulnerability scanner and pen test reports.', test: 'Signed-off pen test with remediation evidence.' },
    ],
  },
  {
    id: 'data', name: 'Data & retention', code: 'DA',
    fields: [{ key: 'volume', label: 'Data volume after year 1', def: '500 GB' }, { key: 'retention', label: 'Retention period', def: '7 years' }, { key: 'residency', label: 'Data residency', def: 'the UK' }],
    statements: (v) => [
      { req: `The solution shall store up to ${v.volume} in year one and retain records for ${v.retention}, then delete or anonymise them.`, measure: 'Storage growth and retention policy reports.', test: 'Retention policy configured and tested on sample records.' },
      { req: `Personal and business data shall be stored and processed in ${v.residency}, including backups and logs.`, measure: 'Resource locations and supplier data processing terms.', test: 'Architecture review of every data store and integration.' },
    ],
  },
  {
    id: 'observability', name: 'Observability', code: 'OB',
    fields: [{ key: 'logs', label: 'Log retention (days)', def: '90' }, { key: 'alert', label: 'Alert within (minutes)', def: '5' }],
    statements: (v) => [{ req: `The service shall send logs, metrics and traces to the central monitoring platform, keep logs for ${v.logs} days, and alert the support team within ${v.alert} minutes of an outage or error-rate breach.`, measure: 'Alert latency from synthetic failure to notification.', test: 'Inject a failure in a test environment and confirm the alert arrives in time with a runbook link.' }],
  },
  {
    id: 'maintainability', name: 'Maintainability & deployment', code: 'MA',
    fields: [{ key: 'deploy', label: 'Deployment downtime', def: 'zero' }, { key: 'lead', label: 'Change lead time', def: 'under one day' }],
    statements: (v) => [{ req: `Releases shall be deployed through an automated pipeline with ${v.deploy} downtime, and a change shall be deployable to production in ${v.lead}.`, measure: 'Pipeline metrics (DORA: lead time, deployment frequency, change failure rate).', test: 'Production deployment during business hours with no failed health checks.' }],
  },
  {
    id: 'accessibility', name: 'Accessibility', code: 'AC',
    fields: [{ key: 'level', label: 'Standard', def: 'WCAG 2.2 AA' }],
    statements: (v) => [{ req: `All user interfaces shall meet ${v.level}.`, measure: 'Automated accessibility scans plus manual keyboard and screen reader testing.', test: 'Accessibility audit with no failures at the target level; accessibility statement published.' }],
  },
  {
    id: 'supportability', name: 'Support', code: 'SU',
    fields: [{ key: 'hours', label: 'Support hours', def: 'Mon–Fri 08:00–18:00' }, { key: 'p1', label: 'Priority 1 response', def: '30 minutes' }],
    statements: (v) => [{ req: `The service shall be supported ${v.hours}, with a ${v.p1} response to priority 1 incidents, documented runbooks and a named service owner.`, measure: 'ITSM ticket response times.', test: 'Service acceptance into operations, including runbooks and support handover.' }],
  },
  {
    id: 'cost', name: 'Cost', code: 'CO',
    fields: [{ key: 'monthly', label: 'Run cost limit per month', def: '£4,000' }],
    statements: (v) => [{ req: `Infrastructure and licence run costs shall not exceed ${v.monthly} a month at expected load, with budget alerts at 80% and 100%.`, measure: 'Cloud cost reports with resource tagging by service.', test: 'Cost model reviewed before go-live; budget alerts configured.' }],
  },
]

export type Selection = { on: boolean; values: Values }
export type State = { system: string; sel: Record<string, Selection> }

export function initial(onIds = ['availability', 'performance', 'recoverability', 'security', 'observability']): State {
  return { system: 'Customer portal', sel: Object.fromEntries(ATTRS.map((a) => [a.id, { on: onIds.includes(a.id), values: Object.fromEntries(a.fields.map((f) => [f.key, f.def])) }])) }
}

export type Row = { id: string; attr: string; req: string; measure: string; test: string }

export function build(s: State): Row[] {
  const rows: Row[] = []
  for (const a of ATTRS) {
    const sel = s.sel[a.id]
    if (!sel?.on) continue
    const v = { ...Object.fromEntries(a.fields.map((f) => [f.key, f.def])), ...sel.values }
    a.statements(v).forEach((st, k) => rows.push({ id: `NFR-${a.code}-${String(k + 1).padStart(2, '0')}`, attr: a.name, ...st }))
  }
  return rows
}

const esc = (x: string) => x.replace(/\|/g, '\\|')
const csv = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)

export function markdown(s: State): string {
  const rows = build(s)
  return [`# Non-functional requirements: ${s.system || 'system'}`, '', '| ID | Attribute | Requirement | How it’s measured | Acceptance test |', '|---|---|---|---|---|', ...rows.map((r) => `| ${r.id} | ${r.attr} | ${esc(r.req)} | ${esc(r.measure)} | ${esc(r.test)} |`)].join('\n')
}

export function toCsv(s: State): string {
  return [['ID', 'Attribute', 'Requirement', 'Measure', 'Acceptance test'], ...build(s).map((r) => [r.id, r.attr, r.req, r.measure, r.test])].map((r) => r.map(csv).join(',')).join('\n')
}

/** Words that make a requirement untestable. */
export const VAGUE = /\b(fast|quick|user[- ]friendly|easy|robust|scalable|secure|seamless|intuitive|as soon as possible|minimal|state of the art|best practice|high(ly)? available)\b/i
