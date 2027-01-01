import type { Source } from './kit/sources'
// UK PSTI readiness: scope and exceptions (Schedule 3), the three security requirements (Schedule 1),
// deemed-compliance routes (Schedule 2), statement of compliance contents (Schedule 4),
// plus a self-assessment against the wider ETSI EN 303 645 provisions.

export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'The UK PSTI product security regime (GOV.UK)', url: 'https://www.gov.uk/government/publications/the-uk-product-security-and-telecommunications-infrastructure-product-security-regime' },
  { label: 'Product Security and Telecommunications Infrastructure Act 2022 (legislation.gov.uk)', url: 'https://www.legislation.gov.uk/ukpga/2022/46/contents' },
  { label: 'PSTI (Security Requirements for Relevant Connectable Products) Regulations 2023 (legislation.gov.uk)', url: 'https://www.legislation.gov.uk/uksi/2023/1007/contents' },
  { label: 'ETSI EN 303 645 V2.1.1: Cyber security for consumer IoT (ETSI)', url: 'https://www.etsi.org/deliver/etsi_en/303600_303699/303645/02.01.01_60/en_303645v020101p.pdf' },
]

export const PRODUCT_TYPES = [
  { key: 'smart', label: 'Smart home, wearable, toy, camera, speaker, router or other connected product', scope: 'in' },
  { key: 'phone', label: 'Smartphone, or tablet with mobile (cellular) connectivity', scope: 'in' },
  { key: 'kids-computer', label: 'Laptop, desktop or tablet designed only for children under 14', scope: 'in' },
  { key: 'computer', label: 'Laptop, desktop or tablet without cellular connectivity', scope: 'out', why: 'Excepted (Schedule 3), unless designed exclusively for children under 14.' },
  { key: 'evcharger', label: 'Electric vehicle charge point', scope: 'out', why: 'Excepted: covered by the Electric Vehicles (Smart Charge Points) Regulations 2021 instead.' },
  { key: 'medical', label: 'Medical device', scope: 'out', why: 'Excepted: covered by the Medical Devices Regulations 2002. Separate software that isn’t itself a regulated medical device may still be in scope.' },
  { key: 'meter', label: 'Smart meter supplied by a licensed supplier and assured under the NCSC scheme', scope: 'out', why: 'Excepted under Schedule 3.' },
  { key: 'vehicle', label: 'Motor vehicle, motorbike, quadricycle, or agricultural or forestry vehicle', scope: 'out', why: 'Excepted in Great Britain since 25 February 2025 (type-approved vehicles).' },
] as const

export type Status = 'yes' | 'partly' | 'no' | 'na' | ''
export type Item = { id: string; text: string; hint?: string }
export type Group = { id: string; title: string; ref: string; legal: boolean; items: Item[] }

export const PSTI: Group[] = [
  { id: 'pw', title: 'No universal default passwords', ref: 'PSTI Schedule 1 para 1 · ETSI 5.1-1, 5.1-2', legal: true, items: [
    { id: 'pw-unique', text: 'Every password is unique to each device, or set by the user, or there are no passwords', hint: 'Applies to every interface once out of the factory state: app, web admin page, Telnet/SSH, Bluetooth pairing passwords, local APIs' },
    { id: 'pw-counter', text: 'Unique passwords are not based on incremental counters' },
    { id: 'pw-public', text: 'Unique passwords are not derived from public information (MAC address, Wi-Fi SSID, model name)' },
    { id: 'pw-serial', text: 'Unique passwords are not derived from serial numbers or IDs, unless made with a keyed hash or encryption' },
    { id: 'pw-guess', text: 'Passwords are not otherwise easy to guess (no admin, 1234 or dictionary words)' },
  ] },
  { id: 'vr', title: 'A published way to report security issues', ref: 'PSTI Schedule 1 para 2 · ETSI 5.2-1 or ISO/IEC 29147', legal: true, items: [
    { id: 'vr-contact', text: 'At least one contact point for reporting security issues is published' },
    { id: 'vr-ack', text: 'It says when the reporter will get an acknowledgement' },
    { id: 'vr-status', text: 'It says when the reporter will get status updates until the issue is resolved' },
    { id: 'vr-access', text: 'It is in English, free, public (no need to ask for it) and doesn’t require personal details to read' },
  ] },
  { id: 'sp', title: 'A published minimum security update period', ref: 'PSTI Schedule 1 para 3 · ETSI 5.3-13', legal: true, items: [
    { id: 'sp-defined', text: 'The defined support period (how long security updates will be provided) is published' },
    { id: 'sp-clear', text: 'It is understandable without technical knowledge' },
    { id: 'sp-price', text: 'Where you sell on your own website, it appears alongside the price, with equal prominence' },
    { id: 'sp-noshort', text: 'It will not be shortened, and any extension will be published as soon as practicable' },
  ] },
  { id: 'soc', title: 'Statement of compliance', ref: 'PSTI Act s.9 · Schedule 4', legal: true, items: [
    { id: 'soc-product', text: 'Product type and batch' },
    { id: 'soc-names', text: 'Name and address of each manufacturer and any authorised representative' },
    { id: 'soc-by', text: 'A declaration that it was prepared by or on behalf of the manufacturer' },
    { id: 'soc-decl', text: 'A declaration of compliance with the security requirements (or the deemed-compliance standards)' },
    { id: 'soc-period', text: 'The defined support period at the time the product was first supplied' },
    { id: 'soc-sign', text: 'Signature, name and function of the signatory, and place and date of issue' },
    { id: 'soc-std', text: 'Where a standard is relied on: its number, version and date', hint: 'For example ETSI EN 303 645 V3.1.3 (2024-09)' },
    { id: 'soc-ship', text: 'The statement accompanies the product (in the box, or a clear link to it)' },
  ] },
]

export const ETSI: Group[] = [
  { id: 'e3', title: 'Keep software updated', ref: 'ETSI EN 303 645 5.3', legal: false, items: [
    { id: 'e3-update', text: 'All software components can be securely updated' },
    { id: 'e3-auth', text: 'Updates are signed and their authenticity checked before install' },
    { id: 'e3-timely', text: 'Security updates are timely, and easy for users to apply (or automatic)' },
  ] },
  { id: 'e4', title: 'Store secrets securely', ref: '5.4', legal: false, items: [
    { id: 'e4-store', text: 'Keys and credentials are stored securely (secure element, encrypted storage)' },
    { id: 'e4-nohard', text: 'No hard-coded critical security parameters shared across devices' },
  ] },
  { id: 'e5', title: 'Communicate securely', ref: '5.5', legal: false, items: [
    { id: 'e5-crypto', text: 'Best-practice cryptography for all network communication (e.g. TLS 1.2 or later)' },
    { id: 'e5-api', text: 'Network interfaces that change settings require authentication' },
  ] },
  { id: 'e6', title: 'Minimise attack surface', ref: '5.6', legal: false, items: [
    { id: 'e6-ports', text: 'Unused network ports and services are disabled' },
    { id: 'e6-debug', text: 'Debug interfaces (UART, JTAG) are disabled or protected in production' },
    { id: 'e6-priv', text: 'Software runs with least privilege' },
  ] },
  { id: 'e7', title: 'Ensure software integrity', ref: '5.7', legal: false, items: [
    { id: 'e7-boot', text: 'Secure boot verifies firmware at start-up' },
  ] },
  { id: 'e8', title: 'Protect personal data', ref: '5.8 and 6', legal: false, items: [
    { id: 'e8-transit', text: 'Personal data is encrypted in transit, especially between device and app or cloud' },
    { id: 'e8-info', text: 'Users are told what personal data is processed, why, and by whom' },
    { id: 'e8-consent', text: 'Consent is valid where it is the lawful basis (UK GDPR)' },
  ] },
  { id: 'e9', title: 'Resilient to outages', ref: '5.9', legal: false, items: [
    { id: 'e9-local', text: 'Core functions keep working locally when the network or cloud is down' },
    { id: 'e9-recover', text: 'The device recovers cleanly after a power or network loss' },
  ] },
  { id: 'e10', title: 'Examine telemetry', ref: '5.10', legal: false, items: [
    { id: 'e10-anom', text: 'Telemetry is monitored for security anomalies' },
  ] },
  { id: 'e11', title: 'Easy to delete user data', ref: '5.11', legal: false, items: [
    { id: 'e11-reset', text: 'A factory reset removes user data and credentials' },
    { id: 'e11-cloud', text: 'Users can delete their data from the cloud service and app' },
  ] },
  { id: 'e12', title: 'Easy installation and maintenance', ref: '5.12', legal: false, items: [
    { id: 'e12-setup', text: 'Secure setup is the default and guided, with minimal steps' },
  ] },
  { id: 'e13', title: 'Validate input', ref: '5.13', legal: false, items: [
    { id: 'e13-input', text: 'Input from apps, APIs, networks and user interfaces is validated' },
  ] },
]

export type Spec = {
  product: string; brand: string; model: string; batch: string; type: string; role: 'manufacturer' | 'importer' | 'distributor'
  manufacturer: string; address: string; rep: string; contact: string; ackDays: number; updateDays: number
  supportEnd: string; signatory: string; role2: string; place: string; std: 'none' | 'etsi' | 'iso29147'; stdVer: string
  euToo: boolean; answers: Record<string, Status>
}
export const EMPTY: Spec = { product: '', brand: '', model: '', batch: '', type: 'smart', role: 'manufacturer', manufacturer: '', address: '', rep: '', contact: '', ackDays: 5, updateDays: 30, supportEnd: '', signatory: '', role2: '', place: '', std: 'etsi', stdVer: 'V3.1.3 (2024-09)', euToo: false, answers: {} }
export const SAMPLE: Spec = {
  product: 'Indoor air quality sensor', brand: 'Contoso Home', model: 'AQ-200', batch: 'All units from batch 2026-41', type: 'smart', role: 'manufacturer',
  manufacturer: 'Contoso Devices Ltd', address: '1 Example Street, Sunderland, SR1 0AA', rep: '', contact: 'security@contoso-home.example.com', ackDays: 5, updateDays: 30,
  supportEnd: '2031-12-31', signatory: 'Alex Morgan', role2: 'Head of Product Security', place: 'Sunderland', std: 'etsi', stdVer: 'V3.1.3 (2024-09)', euToo: true,
  answers: { 'pw-unique': 'yes', 'pw-counter': 'yes', 'pw-public': 'yes', 'pw-serial': 'partly', 'pw-guess': 'yes', 'vr-contact': 'yes', 'vr-ack': 'yes', 'vr-status': 'no', 'vr-access': 'yes', 'sp-defined': 'yes', 'sp-clear': 'yes', 'sp-price': 'no', 'sp-noshort': 'yes', 'soc-product': 'yes', 'soc-names': 'yes', 'soc-by': 'yes', 'soc-decl': 'yes', 'soc-period': 'yes', 'soc-sign': 'partly', 'soc-std': 'no', 'soc-ship': 'no', 'e3-update': 'yes', 'e3-auth': 'yes', 'e3-timely': 'partly', 'e4-store': 'partly', 'e4-nohard': 'yes', 'e5-crypto': 'yes', 'e5-api': 'yes', 'e6-ports': 'yes', 'e6-debug': 'no', 'e6-priv': 'partly', 'e7-boot': 'no', 'e8-transit': 'yes', 'e8-info': 'yes', 'e8-consent': 'yes', 'e9-local': 'partly', 'e9-recover': 'yes', 'e10-anom': 'no', 'e11-reset': 'yes', 'e11-cloud': 'partly', 'e12-setup': 'yes', 'e13-input': 'partly' },
}

export function scope(s: Spec) {
  const t = PRODUCT_TYPES.find((x) => x.key === s.type)!
  return { inScope: t.scope === 'in', why: 'why' in t ? t.why : 'Consumer connectable products made available to UK consumers must meet the PSTI requirements.' }
}

export function score(groups: Group[], a: Record<string, Status>) {
  return groups.map((g) => {
    const items = g.items.filter((i) => a[i.id] !== 'na')
    const done = items.filter((i) => a[i.id] === 'yes').length
    const part = items.filter((i) => a[i.id] === 'partly').length
    const gaps = g.items.filter((i) => a[i.id] !== 'yes' && a[i.id] !== 'na')
    return { group: g, done, part, total: items.length, pct: items.length ? (done + part * 0.5) / items.length : 1, gaps }
  })
}

export function summary(s: Spec) {
  const legal = score(PSTI, s.answers)
  const etsi = score(ETSI, s.answers)
  const legalGaps = legal.flatMap((g) => g.gaps.map((i) => ({ g: g.group, i, status: s.answers[i.id] || '' })))
  const etsiGaps = etsi.flatMap((g) => g.gaps.map((i) => ({ g: g.group, i, status: s.answers[i.id] || '' })))
  const ready = scope(s).inScope ? legalGaps.length === 0 : true
  return { legal, etsi, legalGaps, etsiGaps, ready }
}

export function warnings(s: Spec): string[] {
  const out: string[] = []
  if (!scope(s).inScope) return out
  if (s.role !== 'manufacturer') out.push(`As ${s.role === 'importer' ? 'an importer' : 'a distributor'}, you must not make the product available unless it is accompanied by a statement of compliance, and you must act if you find a compliance failure: tell the manufacturer and the regulator (OPSS), and stop supply if needed.`)
  if (s.supportEnd) {
    const end = new Date(s.supportEnd)
    const years = (end.getTime() - Date.now()) / (365.25 * 86400000)
    if (years < 0) out.push('The support period end date has passed: the product can no longer be sold as supported.')
    else if (years < 2) out.push(`Security updates end in under two years (${end.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}). Buyers will see this at the point of sale; a longer period is a selling point.`)
  } else out.push('No support period end date set yet.')
  if (s.answers['pw-serial'] && s.answers['pw-serial'] !== 'yes') out.push('Passwords derived from serial numbers or MAC addresses only comply if made with a keyed hash or encryption; otherwise anyone who can read the label can compute them.')
  if (s.euToo) out.push('Selling in the EU too: the Radio Equipment Directive cybersecurity requirements (EN 18031 series) have applied to new wireless products since 1 August 2025, and the Cyber Resilience Act’s vulnerability reporting duties apply from 11 September 2026, with its main obligations from 11 December 2027.')
  if (!s.contact) out.push('No security contact set. A monitored shared mailbox or web form is needed before launch.')
  return out
}

const fmtDate = (d: string) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '[date]')

export function statement(s: Spec): string {
  const v = s.stdVer || '[version and date]'
  const std = s.std === 'etsi' ? `ETSI EN 303 645 ${v}, provisions 5.1-1, 5.1-2, 5.2-1 and 5.3-13` : s.std === 'iso29147' ? `ETSI EN 303 645 ${v}, provisions 5.1-1, 5.1-2 and 5.3-13; ISO/IEC 29147:2018, paragraphs 6.2.2, 6.2.5 and 6.5` : ''
  const L = [
    '# Statement of compliance',
    '',
    'Product Security and Telecommunications Infrastructure Act 2022 and the Product Security and Telecommunications Infrastructure (Security Requirements for Relevant Connectable Products) Regulations 2023',
    '',
    `**Product type:** ${[s.brand, s.product, s.model].filter(Boolean).join(' ') || '[product]'}`,
    `**Batch:** ${s.batch || '[batch or serial range]'}`,
    '',
    `**Manufacturer:** ${s.manufacturer || '[manufacturer name]'}, ${s.address || '[address]'}`,
  ]
  if (s.rep) L.push(`**Authorised representative:** ${s.rep}`)
  L.push('', `This statement of compliance has been prepared by or on behalf of ${s.manufacturer || 'the manufacturer'}.`, '')
  L.push(std
    ? `In the opinion of the manufacturer, the manufacturer has complied with the relevant security requirements by meeting the conditions for deemed compliance in Schedule 2 to the Regulations, through compliance with: ${std}.`
    : 'In the opinion of the manufacturer, the manufacturer has complied with the security requirements in Schedule 1 to the Regulations.')
  L.push('', `**Defined support period:** security updates will be provided until at least ${fmtDate(s.supportEnd)}.`, '')
  L.push(`Signed: ____________________`, `**Name:** ${s.signatory || '[name]'}`, `**Function:** ${s.role2 || '[job title]'}`, `**Place of issue:** ${s.place || '[place]'}`, `**Date of issue:** ${fmtDate(new Date().toISOString().slice(0, 10))}`)
  return L.join('\n')
}

export function disclosure(s: Spec): string {
  const org = s.manufacturer || '[Company]'
  return [
    `# Reporting a security issue in ${s.brand || org} products`,
    '',
    `If you think you have found a security vulnerability in one of our products or services, please tell us at **${s.contact || '[security contact]'}**. You don’t need an account, and you don’t need to give personal details beyond a way to reply to you.`,
    '',
    '**What happens next**',
    '',
    `- We will acknowledge your report within ${s.ackDays} working days.`,
    `- We will send you a status update at least every ${s.updateDays} days until the issue is resolved.`,
    '- We will tell you when a fix is released and, if you wish, credit you for the report.',
    '',
    'Please give us a reasonable time to fix the issue before telling anyone else, and don’t access, change or delete other people’s data while testing.',
    '',
    `**Security updates:** ${s.product || 'This product'} ${s.model ? `(${s.model}) ` : ''}will receive security updates until at least ${fmtDate(s.supportEnd)}.`,
  ].join('\n')
}

export function securityTxt(s: Spec): string {
  const exp = new Date(Date.now() + 365 * 86400000).toISOString().replace(/\.\d+Z$/, '.000Z')
  return [
    `Contact: ${/^[^:/\s]+@/.test(s.contact) ? `mailto:${s.contact}` : s.contact || 'mailto:security@example.com'}`,
    `Expires: ${exp}`,
    'Preferred-Languages: en',
    '# Add your published disclosure policy here, for example: Policy: https://www.example.com/security/vulnerability-disclosure',
  ].join('\n')
}

export function supportWording(s: Spec): string {
  return `Security updates: provided until at least ${fmtDate(s.supportEnd)}.`
}

export function gapReport(s: Spec): string {
  const sum = summary(s)
  const L = [`# PSTI readiness: ${[s.brand, s.product, s.model].filter(Boolean).join(' ') || 'product'}`, '', `Scope: ${scope(s).why}`, '']
  L.push('## Legal requirements (must fix before UK sale)', '')
  if (!sum.legalGaps.length) L.push('No gaps recorded.')
  for (const x of sum.legalGaps) L.push(`- [${x.status === 'partly' ? 'Partly' : x.status === 'no' ? 'Missing' : 'Not assessed'}] ${x.g.title}: ${x.i.text}`)
  L.push('', '## Wider ETSI EN 303 645 provisions (good practice)', '')
  if (!sum.etsiGaps.length) L.push('No gaps recorded.')
  for (const x of sum.etsiGaps) L.push(`- [${x.status === 'partly' ? 'Partly' : x.status === 'no' ? 'Missing' : 'Not assessed'}] ${x.g.title} (${x.g.ref}): ${x.i.text}`)
  return L.join('\n')
}
