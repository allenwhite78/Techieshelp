/**
 * Compliance readiness mapper: one set of common security controls, mapped to the clauses they help
 * satisfy in several frameworks. Answer once, see readiness for each framework.
 * References are indicative (category level), not an official crosswalk.
 */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'NCSC: Cyber Essentials', url: 'https://www.ncsc.gov.uk/cyberessentials/overview' },
  { label: 'ISO: ISO/IEC 27001:2022', url: 'https://www.iso.org/standard/27001' },
  { label: 'AICPA: 2017 Trust Services Criteria (2022 points of focus)', url: 'https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022' },
  { label: 'NIST: Cybersecurity Framework 2.0', url: 'https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf' },
  { label: 'EUR-Lex: NIS2 Directive (EU) 2022/2555', url: 'https://eur-lex.europa.eu/eli/dir/2022/2555/oj/eng' },
  { label: 'legislation.gov.uk: UK GDPR', url: 'https://www.legislation.gov.uk/eur/2016/679/contents' },
]

export type FrameworkKey = 'ce' | 'iso' | 'soc2' | 'nist' | 'nis2' | 'gdpr'
export const FRAMEWORKS: { key: FrameworkKey; name: string; short: string; note: string }[] = [
  { key: 'ce', name: 'Cyber Essentials (UK)', short: 'Cyber Essentials', note: 'Five technical controls; certification by self-assessment or Plus audit' },
  { key: 'iso', name: 'ISO/IEC 27001:2022', short: 'ISO 27001', note: 'Clauses 4–10 plus Annex A controls' },
  { key: 'soc2', name: 'SOC 2 (Trust Services Criteria)', short: 'SOC 2', note: 'Common criteria CC1–CC9 plus Availability, Confidentiality and Privacy' },
  { key: 'nist', name: 'NIST Cybersecurity Framework 2.0', short: 'NIST CSF 2.0', note: 'Govern, Identify, Protect, Detect, Respond, Recover' },
  { key: 'nis2', name: 'NIS2 Directive (EU)', short: 'NIS2', note: 'Article 21(2) risk-management measures, Articles 20 and 23' },
  { key: 'gdpr', name: 'UK / EU GDPR', short: 'GDPR', note: 'Security and accountability articles only' },
]

export type Control = { id: string; area: string; text: string; refs: Partial<Record<FrameworkKey, string>> }

export const CONTROLS: Control[] = [
  { id: 'gov', area: 'Governance', text: 'Security roles and responsibilities are defined, with senior management oversight', refs: { iso: 'Cl. 5, A.5.2', soc2: 'CC1.1–CC1.3', nist: 'GV.RR', nis2: 'Art. 20' } },
  { id: 'policy', area: 'Governance', text: 'An information security policy is approved, communicated and reviewed yearly', refs: { iso: 'Cl. 5.2, A.5.1', soc2: 'CC5.3', nist: 'GV.PO', nis2: '21(2)(a)' } },
  { id: 'risk', area: 'Governance', text: 'Security risks are assessed and treated on a regular cycle', refs: { iso: 'Cl. 6.1, 8.2–8.3', soc2: 'CC3.1–CC3.4', nist: 'ID.RA, GV.RM', nis2: '21(2)(a)', gdpr: 'Art. 32(1)' } },
  { id: 'review', area: 'Governance', text: 'Controls are checked through internal audit, metrics and management review', refs: { iso: 'Cl. 9.1–9.3', soc2: 'CC4.1–CC4.2', nist: 'GV.OV', nis2: '21(2)(f)', gdpr: 'Art. 32(1)(d)' } },
  { id: 'assets', area: 'Assets', text: 'Hardware, software, cloud services and data are inventoried with owners', refs: { ce: 'Scope', iso: 'A.5.9', soc2: 'CC6.1', nist: 'ID.AM', nis2: '21(2)(i)', gdpr: 'Art. 30' } },
  { id: 'mfa', area: 'Access', text: 'MFA is enforced for all users, admins and remote or cloud access', refs: { ce: 'User access control', iso: 'A.8.5', soc2: 'CC6.1', nist: 'PR.AA', nis2: '21(2)(j)' } },
  { id: 'priv', area: 'Access', text: 'Least privilege: separate admin accounts, access reviewed at least yearly', refs: { ce: 'User access control', iso: 'A.5.15, A.5.18, A.8.2', soc2: 'CC6.2–CC6.3', nist: 'PR.AA', nis2: '21(2)(i)' } },
  { id: 'jml', area: 'Access', text: 'Joiners, movers and leavers processes grant and remove access promptly', refs: { ce: 'User access control', iso: 'A.5.16, A.6.5', soc2: 'CC6.2', nist: 'PR.AA', nis2: '21(2)(i)' } },
  { id: 'patch', area: 'Technical', text: 'Critical and high-risk updates are applied within 14 days; unsupported software is removed', refs: { ce: 'Security update management', iso: 'A.8.8', soc2: 'CC7.1', nist: 'PR.PS', nis2: '21(2)(e)' } },
  { id: 'config', area: 'Technical', text: 'Secure configuration baselines: default passwords changed, unused services removed, auto-run off', refs: { ce: 'Secure configuration', iso: 'A.8.9', soc2: 'CC7.1', nist: 'PR.PS', nis2: '21(2)(g)' } },
  { id: 'firewall', area: 'Technical', text: 'Boundary firewalls and network segmentation, with rules reviewed', refs: { ce: 'Firewalls', iso: 'A.8.20, A.8.22', soc2: 'CC6.6', nist: 'PR.IR', nis2: '21(2)(g)' } },
  { id: 'malware', area: 'Technical', text: 'Anti-malware or EDR runs on every endpoint and server', refs: { ce: 'Malware protection', iso: 'A.8.7', soc2: 'CC6.8', nist: 'PR.PS, DE.CM', nis2: '21(2)(g)' } },
  { id: 'crypto', area: 'Technical', text: 'Data is encrypted in transit and at rest, with managed keys', refs: { iso: 'A.8.24', soc2: 'CC6.1, CC6.7', nist: 'PR.DS', nis2: '21(2)(h)', gdpr: 'Art. 32(1)(a)' } },
  { id: 'vuln', area: 'Technical', text: 'Vulnerability scanning and periodic penetration testing', refs: { iso: 'A.8.8', soc2: 'CC4.1, CC7.1', nist: 'ID.RA', nis2: '21(2)(e)', gdpr: 'Art. 32(1)(d)' } },
  { id: 'logging', area: 'Operations', text: 'Security logs are centralised, retained and monitored with alerting', refs: { iso: 'A.8.15, A.8.16', soc2: 'CC7.2', nist: 'DE.CM, DE.AE', nis2: '21(2)(b)' } },
  { id: 'change', area: 'Operations', text: 'Changes are approved, tested and recorded; development follows secure coding practice', refs: { iso: 'A.8.25–A.8.28, A.8.32', soc2: 'CC8.1', nist: 'PR.PS', nis2: '21(2)(e)', gdpr: 'Art. 25' } },
  { id: 'incident', area: 'Resilience', text: 'An incident response plan exists, is tested, and covers regulator notification deadlines', refs: { iso: 'A.5.24–A.5.28', soc2: 'CC7.3–CC7.5', nist: 'RS.MA, RS.CO', nis2: '21(2)(b), Art. 23', gdpr: 'Art. 33–34' } },
  { id: 'backup', area: 'Resilience', text: 'Backups are protected from ransomware (offline or immutable) and restores are tested', refs: { iso: 'A.8.13', soc2: 'A1.2', nist: 'PR.DS, RC.RP', nis2: '21(2)(c)', gdpr: 'Art. 32(1)(c)' } },
  { id: 'bcp', area: 'Resilience', text: 'Business continuity and disaster recovery plans are documented and exercised', refs: { iso: 'A.5.29, A.5.30', soc2: 'A1.3', nist: 'RC.RP', nis2: '21(2)(c)' } },
  { id: 'training', area: 'People', text: 'Security awareness training for all staff, including phishing exercises', refs: { iso: 'A.6.3', soc2: 'CC2.2', nist: 'PR.AT', nis2: '21(2)(g), Art. 20(2)' } },
  { id: 'hr', area: 'People', text: 'Background screening and confidentiality agreements where appropriate', refs: { iso: 'A.6.1, A.6.6', soc2: 'CC1.4', nist: 'GV.RR', nis2: '21(2)(i)' } },
  { id: 'supplier', area: 'Suppliers', text: 'Suppliers and cloud providers are assessed, with security terms in contracts', refs: { iso: 'A.5.19–A.5.23', soc2: 'CC9.2', nist: 'GV.SC', nis2: '21(2)(d)', gdpr: 'Art. 28' } },
  { id: 'physical', area: 'Physical', text: 'Offices and equipment rooms have physical access controls', refs: { iso: 'A.7.1–A.7.4', soc2: 'CC6.4', nist: 'PR.AA' } },
  { id: 'privacy', area: 'Privacy', text: 'Records of processing, privacy notices and DPIAs for high-risk processing', refs: { iso: 'A.5.34', soc2: 'P1–P8', nist: 'GV.OC', gdpr: 'Art. 13–14, 30, 35' } },
]

export type Status = 'yes' | 'partial' | 'no' | ''

export type Readiness = { key: FrameworkKey; pct: number | null; applicable: number; answered: number; gaps: Control[] }

export function readiness(fw: FrameworkKey, answers: Record<string, Status>): Readiness {
  const applicable = CONTROLS.filter((c) => c.refs[fw])
  let got = 0, answered = 0
  const gaps: Control[] = []
  for (const c of applicable) {
    const a = answers[c.id] ?? ''
    if (!a) continue
    answered++
    got += a === 'yes' ? 1 : a === 'partial' ? 0.5 : 0
    if (a !== 'yes') gaps.push(c)
  }
  return { key: fw, pct: answered ? Math.round((got / applicable.length) * 100) : null, applicable: applicable.length, answered, gaps }
}

export function toCsv(frameworks: FrameworkKey[], answers: Record<string, Status>): string {
  const fws = FRAMEWORKS.filter((f) => frameworks.includes(f.key))
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  return [
    ['area', 'control', 'status', ...fws.map((f) => f.short)].map(esc).join(','),
    ...CONTROLS.map((c) => [c.area, c.text, answers[c.id] || 'not answered', ...fws.map((f) => c.refs[f.key] ?? '')].map(esc).join(',')),
  ].join('\n')
}

export function toMarkdown(frameworks: FrameworkKey[], answers: Record<string, Status>, org: string): string {
  const out = [`# Compliance readiness${org.trim() ? `: ${org.trim()}` : ''}`, '', '| Framework | Readiness | Controls |', '|---|---|---|']
  for (const f of FRAMEWORKS.filter((x) => frameworks.includes(x.key))) {
    const r = readiness(f.key, answers)
    out.push(`| ${f.name} | ${r.pct ?? '—'}${r.pct != null ? '%' : ''} | ${r.answered}/${r.applicable} answered |`)
  }
  for (const f of FRAMEWORKS.filter((x) => frameworks.includes(x.key))) {
    const r = readiness(f.key, answers)
    out.push('', `## ${f.name}: gaps`, '')
    out.push(...(r.gaps.length ? r.gaps.map((c) => `- [${answers[c.id] === 'partial' ? 'Partly' : 'No'}] ${c.text} _(${c.refs[f.key]})_`) : ['- None recorded']))
  }
  out.push('', '_Indicative mapping only, not legal or audit advice. Generated with the Techies Help Compliance Readiness Mapper._')
  return out.join('\n') + '\n'
}
