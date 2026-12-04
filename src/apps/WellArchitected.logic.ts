/**
 * Well-Architected review checklist: the six pillars shared by the AWS and Azure frameworks
 * (Azure folds sustainability into the others), as practical yes/partly/no questions.
 * Wording is our own summary of each practice.
 */

export type Answer = 'yes' | 'partial' | 'no' | 'na' | ''
export type Item = { id: string; text: string; hint: string; weight: 1 | 2 | 3 }
export type Pillar = { key: string; name: string; items: Item[] }

export const PILLARS: Pillar[] = [
  { key: 'ops', name: 'Operational excellence', items: [
    { id: 'ops1', weight: 3, text: 'All infrastructure is defined as code and deployed through a pipeline', hint: 'Terraform, Bicep, CloudFormation or CDK, with no hand-built production resources' },
    { id: 'ops2', weight: 2, text: 'Every change goes through version control, review and automated tests', hint: 'Including config and database migrations' },
    { id: 'ops3', weight: 3, text: 'Dashboards and alerts cover the user-facing health of the workload', hint: 'Not just CPU: error rates, latency and failed jobs' },
    { id: 'ops4', weight: 2, text: 'There are runbooks for common incidents, and an on-call rota', hint: '' },
    { id: 'ops5', weight: 1, text: 'Incidents get a blameless review with tracked actions', hint: '' },
    { id: 'ops6', weight: 2, text: 'Deployments can be rolled back quickly (blue/green, canary or feature flags)', hint: '' },
  ] },
  { key: 'sec', name: 'Security', items: [
    { id: 'sec1', weight: 3, text: 'All human access uses SSO with MFA, and nobody uses root/global admin day to day', hint: 'Break-glass accounts kept separate and monitored' },
    { id: 'sec2', weight: 3, text: 'Permissions follow least privilege and are reviewed regularly', hint: 'No wildcard IAM policies or Owner roles “just in case”' },
    { id: 'sec3', weight: 3, text: 'Secrets live in a vault, not in code, pipelines or config files', hint: 'Key Vault, Secrets Manager; workload identities instead of keys where possible' },
    { id: 'sec4', weight: 2, text: 'Data is encrypted in transit (TLS 1.2+) and at rest', hint: 'Customer-managed keys where policy requires' },
    { id: 'sec5', weight: 2, text: 'Only what must be public is exposed; everything else uses private networking', hint: 'Private endpoints, no public databases or storage' },
    { id: 'sec6', weight: 2, text: 'Security findings and audit logs are centralised and someone acts on them', hint: 'Defender for Cloud, Security Hub, GuardDuty, a SIEM' },
    { id: 'sec7', weight: 2, text: 'Dependencies and images are scanned and patched on a schedule', hint: '' },
  ] },
  { key: 'rel', name: 'Reliability', items: [
    { id: 'rel1', weight: 3, text: 'The workload has agreed availability, RTO and RPO targets', hint: 'Use the HA & DR Planner to set them' },
    { id: 'rel2', weight: 3, text: 'It runs across more than one availability zone', hint: 'Or has a tested reason not to' },
    { id: 'rel3', weight: 3, text: 'Backups are automated, kept in another region/account, and restores are tested', hint: 'An untested backup is a hope, not a backup' },
    { id: 'rel4', weight: 2, text: 'It scales automatically and has limits/quotas checked', hint: '' },
    { id: 'rel5', weight: 2, text: 'Health checks, retries with back-off and timeouts are in place', hint: '' },
    { id: 'rel6', weight: 2, text: 'The disaster recovery plan has been exercised in the last 12 months', hint: '' },
  ] },
  { key: 'perf', name: 'Performance efficiency', items: [
    { id: 'perf1', weight: 2, text: 'Instance types and service tiers were chosen from measured load, not guesses', hint: '' },
    { id: 'perf2', weight: 2, text: 'Performance is load-tested before major releases', hint: '' },
    { id: 'perf3', weight: 1, text: 'Caching and a CDN are used where they help', hint: '' },
    { id: 'perf4', weight: 2, text: 'Latency and throughput are tracked against targets', hint: 'p95/p99, not averages' },
    { id: 'perf5', weight: 1, text: 'Managed or serverless services are used where they fit, instead of self-run servers', hint: '' },
  ] },
  { key: 'cost', name: 'Cost optimisation', items: [
    { id: 'cost1', weight: 3, text: 'Every resource is tagged with an owner and cost centre', hint: '' },
    { id: 'cost2', weight: 2, text: 'Budgets and cost anomaly alerts are set up', hint: '' },
    { id: 'cost3', weight: 2, text: 'Steady workloads use reservations or savings plans', hint: '' },
    { id: 'cost4', weight: 2, text: 'Idle and oversized resources are reviewed every month', hint: '' },
    { id: 'cost5', weight: 1, text: 'Non-production environments shut down out of hours', hint: '' },
    { id: 'cost6', weight: 1, text: 'Storage has lifecycle rules to move or delete old data', hint: '' },
  ] },
  { key: 'sus', name: 'Sustainability', items: [
    { id: 'sus1', weight: 1, text: 'Regions are chosen with carbon intensity in mind where latency and data rules allow', hint: '' },
    { id: 'sus2', weight: 1, text: 'Utilisation is high: no fleets of mostly-idle servers', hint: '' },
    { id: 'sus3', weight: 1, text: 'Data retention is defined, and data nobody needs is deleted', hint: '' },
    { id: 'sus4', weight: 1, text: 'Efficient hardware is used where possible (e.g. ARM/Graviton/Cobalt)', hint: '' },
  ] },
]

export const ALL_ITEMS = PILLARS.flatMap((p) => p.items.map((i) => ({ ...i, pillar: p.key })))
const VALUE: Record<Exclude<Answer, 'na' | ''>, number> = { yes: 1, partial: 0.5, no: 0 }

export type PillarScore = { key: string; name: string; score: number | null; answered: number; total: number }

export function scorePillar(p: Pillar, answers: Record<string, Answer>): PillarScore {
  let got = 0, max = 0, answered = 0
  for (const i of p.items) {
    const a = answers[i.id] ?? ''
    if (a) answered++
    if (a === '' || a === 'na') continue
    got += VALUE[a] * i.weight
    max += i.weight
  }
  return { key: p.key, name: p.name, score: max ? Math.round((got / max) * 100) : null, answered, total: p.items.length }
}

export function overall(answers: Record<string, Answer>): number | null {
  const s = PILLARS.map((p) => scorePillar(p, answers)).filter((x) => x.score != null)
  return s.length ? Math.round(s.reduce((t, x) => t + (x.score as number), 0) / s.length) : null
}

export type Risk = { level: 'High' | 'Medium' | 'Low'; pillar: string; text: string; hint: string }

export function risks(answers: Record<string, Answer>): Risk[] {
  const out: Risk[] = []
  for (const p of PILLARS) for (const i of p.items) {
    const a = answers[i.id]
    if (a !== 'no' && a !== 'partial') continue
    const sev = i.weight * (a === 'no' ? 2 : 1)
    out.push({ level: sev >= 6 ? 'High' : sev >= 3 ? 'Medium' : 'Low', pillar: p.name, text: i.text, hint: i.hint })
  }
  const rank = { High: 0, Medium: 1, Low: 2 }
  return out.sort((x, y) => rank[x.level] - rank[y.level])
}

export function report(workload: string, answers: Record<string, Answer>, notes: Record<string, string>, date: string): string {
  const label: Record<Answer, string> = { yes: 'Yes', partial: 'Partly', no: 'No', na: 'N/A', '': '—' }
  const out = [`# Well-Architected review: ${workload.trim() || 'Workload'}`, '', `Date: ${date}`, '', `**Overall score: ${overall(answers) ?? '—'}%**`, '', '| Pillar | Score | Answered |', '|---|---|---|']
  for (const p of PILLARS) {
    const s = scorePillar(p, answers)
    out.push(`| ${p.name} | ${s.score ?? '—'}${s.score != null ? '%' : ''} | ${s.answered}/${s.total} |`)
  }
  const r = risks(answers)
  out.push('', '## Risks to address', '')
  out.push(...(r.length ? r.map((x) => `- **${x.level}** (${x.pillar}): ${x.text}`) : ['- None recorded']))
  for (const p of PILLARS) {
    out.push('', `## ${p.name}`, '')
    for (const i of p.items) out.push(`- [${label[answers[i.id] ?? '']}] ${i.text}${notes[i.id]?.trim() ? `: _${notes[i.id].trim()}_` : ''}`)
  }
  out.push('', '_Generated with the Techies Help Well-Architected Review Checklist._')
  return out.join('\n') + '\n'
}
