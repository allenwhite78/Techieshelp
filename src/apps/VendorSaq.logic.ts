/** Supplier security questionnaire sized to risk, mapped to ISO 27001:2022 Annex A and Cyber Essentials. Pure functions. */

export type Profile = {
  supplier: string
  service: 'saas' | 'managed' | 'software' | 'hardware' | 'professional'
  data: 'none' | 'internal' | 'personal' | 'special' | 'payment'
  access: 'none' | 'remote' | 'admin' | 'onsite'
  critical: 'low' | 'medium' | 'high'
  volume: 'small' | 'large' // number of records or people affected
}

export type Tier = 1 | 2 | 3
export type Q = { id: string; area: string; q: string; tier: Tier; iso: string; ce?: string; when?: (p: Profile) => boolean; evidence?: string }

export const DEFAULTS: Profile = { supplier: 'Fabrikam CRM Ltd', service: 'saas', data: 'personal', access: 'none', critical: 'medium', volume: 'large' }

export function tier(p: Profile): { tier: Tier; why: string[] } {
  let score = 0
  const why: string[] = []
  const dataScore = { none: 0, internal: 1, personal: 2, special: 3, payment: 3 }[p.data]
  score += dataScore
  if (dataScore >= 2) why.push(p.data === 'personal' ? 'handles personal data' : p.data === 'special' ? 'handles special category personal data' : 'handles payment card data')
  const accessScore = { none: 0, onsite: 1, remote: 2, admin: 3 }[p.access]
  score += accessScore
  if (accessScore >= 2) why.push(p.access === 'admin' ? 'has privileged access to our systems' : 'connects remotely to our network')
  const crit = { low: 0, medium: 1, high: 2 }[p.critical]
  score += crit
  if (crit === 2) why.push('a failure would stop a critical service')
  if (p.volume === 'large' && dataScore >= 2) { score += 1; why.push('holds a large volume of records') }
  if (p.service === 'managed') score += 1
  const t: Tier = score >= 5 ? 3 : score >= 2 ? 2 : 1
  if (!why.length) why.push(t === 1 ? 'has low data sensitivity, little access to our systems and low criticality' : 'handles some of our data or supports work we rely on')
  return { tier: t, why }
}

const hasData = (p: Profile) => p.data !== 'none'
const personal = (p: Profile) => ['personal', 'special'].includes(p.data)
const hosted = (p: Profile) => p.service === 'saas' || p.service === 'managed'
const hasAccess = (p: Profile) => p.access === 'remote' || p.access === 'admin'

export const QUESTIONS: Q[] = [
  { id: 'GOV-1', area: 'Governance', q: 'Do you hold a current certification (ISO 27001, SOC 2 Type II or Cyber Essentials Plus)? Please provide the certificate and scope.', tier: 1, iso: '5.1, 5.36', ce: 'All', evidence: 'Certificate, scope, latest audit report' },
  { id: 'GOV-2', area: 'Governance', q: 'Do you have an information security policy approved by management and reviewed at least annually?', tier: 2, iso: '5.1' },
  { id: 'GOV-3', area: 'Governance', q: 'Who is accountable for information security, and how do we contact your security team?', tier: 1, iso: '5.2, 5.5' },
  { id: 'GOV-4', area: 'Governance', q: 'Which subcontractors or sub-processors will be involved in delivering the service, and how do you assess them?', tier: 2, iso: '5.19–5.22', when: hasData },
  { id: 'PEO-1', area: 'People', q: 'Are staff screened before employment, and do they complete security awareness training at least annually?', tier: 2, iso: '6.1, 6.3' },
  { id: 'PEO-2', area: 'People', q: 'Do staff sign confidentiality agreements, and how is access removed when they leave?', tier: 2, iso: '6.2, 6.5, 6.6' },
  { id: 'ACC-1', area: 'Access control', q: 'Is MFA enforced for all staff access to systems holding our data, including administrators and remote access?', tier: 1, iso: '5.17, 8.5', ce: 'User access control' },
  { id: 'ACC-2', area: 'Access control', q: 'How do you grant, review and remove privileged access? How often are access reviews carried out?', tier: 2, iso: '5.15, 5.18, 8.2' },
  { id: 'ACC-3', area: 'Access control', q: 'Do you support SSO with our identity provider (SAML or OIDC with Microsoft Entra ID) and SCIM provisioning?', tier: 2, iso: '5.16, 5.17', when: (p) => p.service === 'saas' },
  { id: 'ACC-4', area: 'Access control', q: 'How will your staff connect to our network or systems? Is access named, time-limited, logged and approved per session?', tier: 1, iso: '5.15, 8.2, 8.15', when: hasAccess },
  { id: 'ACC-5', area: 'Access control', q: 'Will your staff use their own devices to access our systems? If so, what controls apply to them?', tier: 2, iso: '6.7, 8.1', when: hasAccess },
  { id: 'DAT-1', area: 'Data protection', q: 'Where will our data be stored and processed, including backups and support access? Please list countries and data centres.', tier: 1, iso: '5.34', when: hasData },
  { id: 'DAT-2', area: 'Data protection', q: 'Is our data encrypted in transit (TLS 1.2+) and at rest? Who manages the keys, and can we bring our own?', tier: 1, iso: '8.24', when: hasData },
  { id: 'DAT-3', area: 'Data protection', q: 'How is our data separated from other customers’ data?', tier: 2, iso: '8.3, 8.22', when: hosted },
  { id: 'DAT-4', area: 'Data protection', q: 'How will our data be returned and securely deleted when the contract ends, and within what timescale?', tier: 2, iso: '8.10, 5.10', when: hasData },
  { id: 'DAT-5', area: 'Data protection', q: 'Will you sign our data processing agreement (UK GDPR Article 28)? Do you transfer personal data outside the UK/EEA, and under what safeguard?', tier: 1, iso: '5.34', when: personal },
  { id: 'DAT-6', area: 'Data protection', q: 'What additional controls protect special category data (health, biometric, etc.)?', tier: 2, iso: '5.34, 8.11', when: (p) => p.data === 'special' },
  { id: 'DAT-7', area: 'Data protection', q: 'Please confirm your PCI DSS compliance level and provide your Attestation of Compliance (AOC).', tier: 1, iso: '5.31', when: (p) => p.data === 'payment', evidence: 'PCI DSS AOC' },
  { id: 'OPS-1', area: 'Operations', q: 'How quickly are critical and high security patches applied to servers, endpoints and applications?', tier: 1, iso: '8.8', ce: 'Security update management' },
  { id: 'OPS-2', area: 'Operations', q: 'Do you run anti-malware or EDR on all endpoints and servers?', tier: 2, iso: '8.7', ce: 'Malware protection' },
  { id: 'OPS-3', area: 'Operations', q: 'How are firewalls and secure configuration baselines managed?', tier: 2, iso: '8.9, 8.20', ce: 'Firewalls; Secure configuration' },
  { id: 'OPS-4', area: 'Operations', q: 'What security events are logged, how long are logs kept, and are they monitored 24x7?', tier: 2, iso: '8.15, 8.16', when: hosted },
  { id: 'OPS-5', area: 'Operations', q: 'Are vulnerability scans and independent penetration tests carried out? Please share the latest summary and remediation status.', tier: 2, iso: '8.8', evidence: 'Pen test executive summary' },
  { id: 'DEV-1', area: 'Development', q: 'Do you follow a secure development lifecycle (code review, dependency scanning, separation of environments)?', tier: 2, iso: '8.25–8.29', when: (p) => p.service === 'saas' || p.service === 'software' },
  { id: 'DEV-2', area: 'Development', q: 'How do you notify customers of security fixes, and how long are versions supported?', tier: 2, iso: '8.8, 8.32', when: (p) => p.service === 'software' || p.service === 'hardware' },
  { id: 'INC-1', area: 'Incidents', q: 'How quickly will you notify us of a security incident or personal data breach affecting our data, and through which contact?', tier: 1, iso: '5.24–5.26', when: hasData },
  { id: 'INC-2', area: 'Incidents', q: 'Have you had a security incident or breach in the last three years that affected customers? What changed as a result?', tier: 2, iso: '5.27' },
  { id: 'BCP-1', area: 'Continuity', q: 'What are your RPO and RTO for the service, and when was disaster recovery last tested?', tier: 2, iso: '5.29, 5.30, 8.13, 8.14', when: (p) => p.critical !== 'low' },
  { id: 'BCP-2', area: 'Continuity', q: 'What is the contracted availability (SLA) and how is it reported?', tier: 2, iso: '5.30', when: hosted },
  { id: 'BCP-3', area: 'Continuity', q: 'Can we get our data out in a standard format at any time (exit plan)?', tier: 3, iso: '5.30', when: hosted },
  { id: 'PHY-1', area: 'Physical', q: 'What physical security protects your offices and data centres?', tier: 3, iso: '7.1–7.4', when: hosted },
  { id: 'PHY-2', area: 'Physical', q: 'Will your staff visit our sites? How are they identified and supervised?', tier: 1, iso: '7.2', when: (p) => p.access === 'onsite' },
  { id: 'AUD-1', area: 'Assurance', q: 'Will you allow us, or an independent auditor, to audit your controls, and do you provide annual evidence of compliance?', tier: 3, iso: '5.35' },
]

export function build(p: Profile) {
  const t = tier(p)
  const qs = QUESTIONS.filter((q) => q.tier <= t.tier && (!q.when || q.when(p)))
  return { ...t, questions: qs }
}

const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

export function toCsv(p: Profile) {
  const b = build(p)
  return [['ID', 'Area', 'Question', 'Evidence requested', 'ISO 27001:2022', 'Cyber Essentials', 'Supplier answer', 'Rating'], ...b.questions.map((q) => [q.id, q.area, q.q, q.evidence ?? '', q.iso, q.ce ?? '', '', ''])].map((r) => r.map(csvCell).join(',')).join('\n')
}

export function toMarkdown(p: Profile) {
  const b = build(p)
  const out = [`# Supplier security questionnaire: ${p.supplier || 'Supplier'}`, '', `**Risk tier ${b.tier}** because the supplier ${b.why.join(', ')}.`, '', 'Please answer each question and attach evidence where requested.', '']
  let area = ''
  for (const q of b.questions) {
    if (q.area !== area) { area = q.area; out.push(`## ${area}`, '') }
    out.push(`**${q.id}.** ${q.q}${q.evidence ? ` _Evidence: ${q.evidence}._` : ''}`, '', '> Answer:', '')
  }
  return out.join('\n')
}

export const TIER_TEXT: Record<Tier, string> = {
  1: 'Tier 1 (low): a short questionnaire and a certificate check. Review every two years.',
  2: 'Tier 2 (medium): full questionnaire with evidence. Review annually.',
  3: 'Tier 3 (high): full questionnaire, evidence, contract clauses and the right to audit. Review annually and on major change.',
}
