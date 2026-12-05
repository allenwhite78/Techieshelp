/** A library of architecture principles in TOGAF format: statement, rationale, implications. */

export type Principle = { id: string; domain: 'Business' | 'Data' | 'Application' | 'Technology' | 'Security'; name: string; statement: string; rationale: string; implications: string[] }

export const LIBRARY: Principle[] = [
  { id: 'b1', domain: 'Business', name: 'Business value first', statement: 'Technology decisions are made to deliver measurable business outcomes.', rationale: 'Spending must be tied to outcomes the organisation cares about, not technology for its own sake.', implications: ['Every initiative states the outcome and how it will be measured.', 'Investments are reviewed against those measures after delivery.'] },
  { id: 'b2', domain: 'Business', name: 'Reuse before buy before build', statement: 'We reuse existing capabilities first, then buy, and only build what differentiates us.', rationale: 'Building commodity capability is slow and leaves us maintaining it for years.', implications: ['Designs show the options considered in that order.', 'Custom builds need a clear differentiation case.'] },
  { id: 'b3', domain: 'Business', name: 'Compliance with law and regulation', statement: 'Solutions comply with all relevant laws, regulations and contracts.', rationale: 'Non-compliance carries legal, financial and reputational risk.', implications: ['Compliance needs are captured as requirements from the start.', 'Legal and data protection review is part of design assurance.'] },
  { id: 'b4', domain: 'Business', name: 'Service continuity', statement: 'Critical business services keep running through failures and disasters.', rationale: 'Outages of critical services directly affect customers and revenue.', implications: ['Each service has agreed RPO and RTO targets.', 'Recovery is tested, not assumed.'] },
  { id: 'd1', domain: 'Data', name: 'Data is an asset', statement: 'Data is managed as a business asset with a named owner.', rationale: 'Decisions are only as good as the data behind them.', implications: ['Every key data set has an owner and a steward.', 'Quality is measured and reported.'] },
  { id: 'd2', domain: 'Data', name: 'Single source of truth', statement: 'Each data entity has one authoritative source; other copies are derived from it.', rationale: 'Multiple masters lead to conflicting figures and costly reconciliation.', implications: ['Designs identify the system of record for each entity.', 'Copies are read-only and refreshed from the source.'] },
  { id: 'd3', domain: 'Data', name: 'Data is shared through governed interfaces', statement: 'Data is shared through documented, governed APIs and data products, not direct database access.', rationale: 'Direct access couples systems and bypasses security and quality controls.', implications: ['Integrations use published APIs, events or data products.', 'Point-to-point database links are retired over time.'] },
  { id: 'd4', domain: 'Data', name: 'Privacy by design', statement: 'Personal data is collected only when needed, protected and deleted when no longer required.', rationale: 'UK GDPR requires data protection by design and by default.', implications: ['New processing of personal data is screened for a DPIA.', 'Retention periods are defined and enforced.'] },
  { id: 'a1', domain: 'Application', name: 'Cloud first, SaaS preferred', statement: 'New solutions use SaaS where it fits, then PaaS, then IaaS; on-premises needs a justified exception.', rationale: 'Managed services reduce operational effort and speed up delivery.', implications: ['Designs justify any self-managed infrastructure.', 'Teams build skills in the chosen cloud platforms.'] },
  { id: 'a2', domain: 'Application', name: 'Loosely coupled services', statement: 'Applications interact through well-defined interfaces and can change independently.', rationale: 'Tight coupling makes every change slow and risky.', implications: ['Interfaces are versioned and documented.', 'Asynchronous messaging is preferred where immediate responses aren’t needed.'] },
  { id: 'a3', domain: 'Application', name: 'Design for operability', statement: 'Solutions are built to be monitored, supported and changed safely.', rationale: 'Most of a system’s cost and risk is in running it, not building it.', implications: ['Logging, metrics, alerts and runbooks are delivered with the solution.', 'Deployments are automated and repeatable.'] },
  { id: 'a4', domain: 'Application', name: 'Common user experience', statement: 'User-facing applications follow shared design and accessibility standards.', rationale: 'Consistency reduces training and support, and accessibility is a legal duty.', implications: ['WCAG 2.2 AA is the minimum.', 'Shared design components are used where available.'] },
  { id: 't1', domain: 'Technology', name: 'Standardise technology', statement: 'We use a small set of approved technologies and retire the rest.', rationale: 'Every extra technology adds skills, licences, patching and risk.', implications: ['A technology radar records adopt, trial, hold and retire decisions.', 'Exceptions need design authority approval and an exit plan.'] },
  { id: 't2', domain: 'Technology', name: 'Infrastructure as code', statement: 'Infrastructure and configuration are defined in version-controlled code.', rationale: 'Code is repeatable, reviewable and recoverable; manual changes drift.', implications: ['Production changes go through a pipeline.', 'Console changes are exceptions and are back-ported to code.'] },
  { id: 't3', domain: 'Technology', name: 'Supported versions only', statement: 'All software runs on versions that receive security updates.', rationale: 'Unsupported software can’t be patched and fails audits.', implications: ['End-of-support dates are tracked.', 'Upgrades are planned before support ends, not after.'] },
  { id: 't4', domain: 'Technology', name: 'Cost-aware design', statement: 'Solutions are designed with run costs visible and owned.', rationale: 'Cloud makes costs variable; without ownership they grow unchecked.', implications: ['Resources are tagged by service, owner and environment.', 'Budgets and alerts exist for every service.'] },
  { id: 's1', domain: 'Security', name: 'Secure by design', statement: 'Security is built into solutions from the start, not added at the end.', rationale: 'Retrofitting security is expensive and often incomplete.', implications: ['Threat modelling is part of design.', 'Security requirements are tested before go-live.'] },
  { id: 's2', domain: 'Security', name: 'Zero trust', statement: 'Every access request is verified explicitly, with least privilege, assuming breach.', rationale: 'Network location is no longer a reliable sign of trust.', implications: ['Strong authentication with MFA and device checks.', 'Access is granted per application, not per network.'] },
  { id: 's3', domain: 'Security', name: 'Least privilege', statement: 'People and systems get only the access they need, for only as long as they need it.', rationale: 'Excess access widens the impact of mistakes and compromises.', implications: ['Privileged access is just-in-time and reviewed.', 'Service accounts use managed identities where possible.'] },
  { id: 's4', domain: 'Security', name: 'Protect data by classification', statement: 'Data is protected according to its classification wherever it goes.', rationale: 'Consistent protection depends on knowing what data is sensitive.', implications: ['Data is labelled at creation.', 'Controls such as encryption and DLP follow the label.'] },
]

export type Chosen = { id: string; name: string; statement: string; rationale: string; implications: string }

export function toChosen(p: Principle): Chosen {
  return { id: p.id, name: p.name, statement: p.statement, rationale: p.rationale, implications: p.implications.join('\n') }
}

export function markdown(org: string, list: Chosen[], withNumbers = true): string {
  const out = [`# ${org ? `${org} ` : ''}architecture principles`, '']
  list.forEach((p, k) => {
    out.push(`## ${withNumbers ? `P${k + 1}. ` : ''}${p.name}`, '', `**Statement:** ${p.statement}`, '', `**Rationale:** ${p.rationale}`, '', '**Implications:**', ...p.implications.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => `- ${l}`), '')
  })
  return out.join('\n').trimEnd() + '\n'
}

export function checkList(list: Chosen[]): string[] {
  const out: string[] = []
  if (list.length > 15) out.push(`${list.length} principles is a lot. Most organisations keep 8–12 so people can remember them.`)
  for (const p of list) {
    if (!p.statement.trim()) out.push(`“${p.name || 'Untitled'}” has no statement.`)
    if (!p.implications.trim()) out.push(`“${p.name || 'Untitled'}” has no implications; a principle that changes nothing isn’t a principle.`)
  }
  return out
}
