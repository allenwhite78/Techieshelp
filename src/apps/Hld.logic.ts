/** High-level design document skeleton from a short form, with completeness checks. Pure functions. */

export type Hld = {
  name: string; owner: string; version: string; status: 'Draft' | 'For review' | 'Approved'
  purpose: string; inScope: string; outOfScope: string; stakeholders: string; users: string
  requirements: string; nfrs: string; context: string; integrations: string; components: string
  data: string; security: string; hosting: string; operations: string; costs: string
  decisions: string; risks: string; assumptions: string; questions: string
}

export const FIELDS: { key: keyof Hld; label: string; section: string; hint: string; required: boolean; lines?: number }[] = [
  { key: 'purpose', label: 'Purpose and business outcome', section: '1. Overview', hint: 'Why this exists and what success looks like', required: true, lines: 3 },
  { key: 'inScope', label: 'In scope', section: '2. Scope', hint: 'One item per line', required: true },
  { key: 'outOfScope', label: 'Out of scope', section: '2. Scope', hint: 'Stops scope creep and wrong assumptions', required: true },
  { key: 'stakeholders', label: 'Stakeholders', section: '3. Stakeholders and users', hint: 'Name – role, one per line', required: false },
  { key: 'users', label: 'Users and volumes', section: '3. Stakeholders and users', hint: 'Who uses it and how many', required: true },
  { key: 'requirements', label: 'Key functional requirements', section: '4. Requirements', hint: 'One per line', required: true },
  { key: 'nfrs', label: 'Non-functional requirements', section: '4. Requirements', hint: 'Availability, performance, RPO/RTO, security; link the NFR list', required: true },
  { key: 'context', label: 'Solution overview', section: '5. Solution', hint: 'The design in a paragraph; add the context diagram link', required: true, lines: 3 },
  { key: 'components', label: 'Components', section: '5. Solution', hint: 'Component – responsibility – technology, one per line', required: true },
  { key: 'integrations', label: 'Integrations', section: '6. Integrations', hint: 'System – direction – method – frequency, one per line', required: false },
  { key: 'data', label: 'Data', section: '7. Data', hint: 'Main data, classification, system of record, retention', required: true },
  { key: 'security', label: 'Security', section: '8. Security', hint: 'Authentication, authorisation, encryption, secrets, threat model', required: true },
  { key: 'hosting', label: 'Hosting and environments', section: '9. Infrastructure', hint: 'Platform, regions, environments, networking', required: true },
  { key: 'operations', label: 'Operations and support', section: '10. Operations', hint: 'Monitoring, backup, DR, support model, deployment', required: true },
  { key: 'costs', label: 'Costs', section: '11. Costs', hint: 'Build and run costs, licences', required: false },
  { key: 'decisions', label: 'Key decisions', section: '12. Decisions', hint: 'Decision – reason, one per line; link ADRs', required: false },
  { key: 'risks', label: 'Risks and mitigations', section: '13. Risks, assumptions and open questions', hint: 'Risk – mitigation, one per line', required: true },
  { key: 'assumptions', label: 'Assumptions', section: '13. Risks, assumptions and open questions', hint: 'One per line', required: false },
  { key: 'questions', label: 'Open questions', section: '13. Risks, assumptions and open questions', hint: 'One per line', required: false },
]

const listish = new Set<keyof Hld>(['inScope', 'outOfScope', 'stakeholders', 'requirements', 'components', 'integrations', 'decisions', 'risks', 'assumptions', 'questions'])

function block(h: Hld, key: keyof Hld): string[] {
  const v = String(h[key] ?? '').trim()
  const f = FIELDS.find((x) => x.key === key)!
  if (!v) return [`> **TODO:** ${f.hint}.`]
  const lines = v.split('\n').map((l) => l.trim()).filter(Boolean)
  if (!listish.has(key)) return lines
  // "a – b – c" lines become table rows for components and integrations
  if ((key === 'components' || key === 'integrations') && lines.every((l) => /\s[–-]\s/.test(l))) {
    const head = key === 'components' ? ['Component', 'Responsibility', 'Technology'] : ['System', 'Direction', 'Method', 'Frequency']
    const rows = lines.map((l) => l.split(/\s[–-]\s/).map((c) => c.trim().replace(/\|/g, '\\|')))
    return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${head.map((_, k) => r[k] ?? '').join(' | ')} |`)]
  }
  return lines.map((l) => `- ${l}`)
}

export function completeness(h: Hld) {
  const req = FIELDS.filter((f) => f.required)
  const done = req.filter((f) => String(h[f.key] ?? '').trim().length >= 3)
  return { done: done.length, total: req.length, pct: Math.round((done.length / req.length) * 100), missing: req.filter((f) => !done.includes(f)).map((f) => f.label) }
}

export function markdown(h: Hld): string {
  const out = [`# ${h.name || 'Solution'}: high-level design`, '', '| | |', '|---|---|', `| Owner | ${h.owner || 'TBC'} |`, `| Version | ${h.version || '0.1'} |`, `| Status | ${h.status} |`, '']
  let section = ''
  for (const f of FIELDS) {
    if (f.section !== section) { section = f.section; out.push(`## ${section}`, '') }
    out.push(`### ${f.label}`, '', ...block(h, f.key), '')
  }
  const c = completeness(h)
  if (c.missing.length) out.push('---', '', `_Incomplete: ${c.missing.join(', ')}._`)
  return out.join('\n').trimEnd() + '\n'
}

export const SAMPLE: Hld = {
  name: 'Customer Self-Service Portal', owner: 'Jane Smith, Solution Architect', version: '0.3', status: 'Draft',
  purpose: 'Let customers view orders, download invoices and raise support requests online, cutting calls to the contact centre by 30% within a year.',
  inScope: 'Customer sign-up and sign-in\nOrder history and invoice download\nSupport requests linked to orders', outOfScope: 'Payments (stay in the existing billing system)\nMobile apps (phase 2)',
  stakeholders: 'Head of Customer Service – sponsor\nIT Operations – support\nInformation Security – assurance', users: 'About 40,000 business customers; 2,000 peak concurrent users in month-end.',
  requirements: 'Customers sign in with email and MFA\nShow 24 months of orders and invoices\nRaise and track support requests', nfrs: '99.9% availability, p95 < 500 ms, RPO 15 min, RTO 4 h (see NFR list)',
  context: 'A web front end on Azure App Service calls an API layer that reads orders from the ERP through an integration service and creates cases in the CRM.',
  components: 'Web front end – customer UI – Next.js on App Service\nPortal API – business logic – .NET 8 on App Service\nIntegration – ERP and CRM sync – Logic Apps', integrations: 'ERP – inbound – REST API – near real time\nCRM – outbound – REST API – on demand',
  data: 'Order and invoice data (Confidential), mastered in the ERP; the portal caches 24 months. Customer accounts held in Entra External ID.', security: 'Entra External ID with MFA; API protected by OAuth 2.0; TLS 1.2+; secrets in Key Vault; threat model reviewed.',
  hosting: 'Azure UK South with DR in UK West; dev, test and production subscriptions; private endpoints to data stores.', operations: 'Azure Monitor and Application Insights; daily backups; deploy via GitHub Actions; 24x7 monitoring, business-hours support.',
  costs: 'Estimated £3,500 a month to run, plus build costs.', decisions: 'Use Entra External ID – supports MFA and self-service with low admin\nRead ERP via integration layer – avoid direct database access',
  risks: 'ERP API rate limits – cache order data in the portal\nLow adoption – launch campaign with customer service', assumptions: 'ERP API available by March', questions: 'Do invoices need to be kept for 7 years in the portal?',
}
