// AI acceptable use policy generator: structured choices → an editable policy, a one-page staff summary,
// a tool register and a mapping to ISO/IEC 42001 Annex A control themes.

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'legislation.gov.uk: automated decision-making, Data (Use and Access) Act 2025 section 80', url: 'https://www.legislation.gov.uk/ukpga/2025/18/section/80' },
  { label: 'ICO: check whether you make automated decisions', url: 'https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/12/organisations-urged-to-check-whether-they-are-making-automated-decisions/' },
  { label: 'European Commission: navigating the AI Act', url: 'https://digital-strategy.ec.europa.eu/en/faqs/navigating-ai-act' },
  { label: 'European Commission: AI Act Article 50 transparency', url: 'https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act' },
  { label: 'NIST: AI RMF to ISO/IEC 42001 crosswalk', url: 'https://airc.nist.gov/docs/NIST_AI_RMF_to_ISO_IEC_42001_Crosswalk.pdf' },
]

export const CLASSES = [
  { key: 'none', label: 'No company data' },
  { key: 'public', label: 'Public' },
  { key: 'internal', label: 'Internal' },
  { key: 'confidential', label: 'Confidential' },
  { key: 'restricted', label: 'Restricted (incl. special category personal data)' },
] as const
export type Cls = (typeof CLASSES)[number]['key']
const RANK: Record<Cls, number> = { none: 0, public: 1, internal: 2, confidential: 3, restricted: 4 }
export const clsLabel = (k: Cls) => CLASSES.find((c) => c.key === k)!.label

export type Tool = { name: string; status: 'approved' | 'limited' | 'prohibited'; maxData: Cls; personal: boolean; notes: string }

export const REVIEW = [
  { key: 'customer', label: 'Anything sent to customers or the public' },
  { key: 'code', label: 'Code before it is merged or deployed' },
  { key: 'people', label: 'Anything that affects a decision about a person (hiring, performance, eligibility)' },
  { key: 'advice', label: 'Legal, financial, medical or safety advice' },
  { key: 'facts', label: 'Facts, figures and citations in any document' },
] as const
export const DISCLOSE = [
  { key: 'customer', label: 'Customer-facing chatbots and messages written mainly by AI' },
  { key: 'published', label: 'Published content where AI produced a substantial part' },
  { key: 'images', label: 'AI-generated or altered images, audio and video' },
  { key: 'recruitment', label: 'Use of AI in recruitment and selection' },
] as const
export const PROHIBITED = [
  { key: 'secrets', label: 'Entering passwords, keys, tokens or other credentials' },
  { key: 'decisions', label: 'Fully automated decisions about people with legal or similarly significant effect' },
  { key: 'biometric', label: 'Emotion recognition or biometric categorisation of staff or customers' },
  { key: 'deceive', label: 'Creating deceptive content, deepfakes or impersonating real people' },
  { key: 'security', label: 'Using AI to bypass security controls or test systems without authorisation' },
  { key: 'personal-acc', label: 'Using personal AI accounts for company work' },
  { key: 'extensions', label: 'Installing AI browser extensions, plug-ins or agents that are not approved' },
  { key: 'third-party', label: 'Pasting third-party confidential information without permission' },
] as const

export type Spec = {
  org: string; owner: string; effective: string; reviewMonths: number; contact: string
  tools: Tool[]; review: string[]; disclose: string[]; prohibited: string[]
  agents: 'none' | 'approved' | 'review'; training: 'none' | 'once' | 'annual'; exceptions: string; extra: string
}

export const EMPTY: Spec = { org: '', owner: '', effective: '', reviewMonths: 12, contact: '', tools: [], review: ['customer', 'code', 'people', 'advice', 'facts'], disclose: ['customer', 'images'], prohibited: ['secrets', 'decisions', 'deceive', 'security', 'personal-acc', 'extensions'], agents: 'approved', training: 'annual', exceptions: '', extra: '' }

export const SAMPLE: Spec = {
  org: 'Contoso Ltd', owner: 'Head of IT and Information Security', effective: '2027-01-04', reviewMonths: 12, contact: 'security@contoso.example.com',
  tools: [
    { name: 'Microsoft 365 Copilot (work account)', status: 'approved', maxData: 'confidential', personal: true, notes: 'Uses existing Microsoft 365 permissions; label sensitive files' },
    { name: 'GitHub Copilot Business', status: 'approved', maxData: 'confidential', personal: false, notes: 'Public code matching filter on' },
    { name: 'ChatGPT Business (company workspace)', status: 'limited', maxData: 'internal', personal: false, notes: 'Marketing and IT teams only' },
    { name: 'Free consumer chatbots', status: 'prohibited', maxData: 'none', personal: false, notes: 'May train on inputs; no company data' },
  ],
  review: ['customer', 'code', 'people', 'advice', 'facts'], disclose: ['customer', 'published', 'images', 'recruitment'],
  prohibited: ['secrets', 'decisions', 'biometric', 'deceive', 'security', 'personal-acc', 'extensions', 'third-party'],
  agents: 'approved', training: 'annual', exceptions: 'Request an exception from the policy owner by email, stating the tool, the data and the business need. Exceptions last up to six months.', extra: '',
}

export const PRESETS: { key: string; label: string; patch: Partial<Spec> }[] = [
  { key: 'cautious', label: 'Cautious (regulated or public sector)', patch: { review: REVIEW.map((r) => r.key), disclose: DISCLOSE.map((d) => d.key), prohibited: PROHIBITED.map((p) => p.key), agents: 'none', training: 'annual' } },
  { key: 'balanced', label: 'Balanced (most organisations)', patch: { review: ['customer', 'code', 'people', 'advice', 'facts'], disclose: ['customer', 'images', 'recruitment'], prohibited: ['secrets', 'decisions', 'biometric', 'deceive', 'security', 'personal-acc', 'extensions'], agents: 'approved', training: 'annual' } },
  { key: 'open', label: 'Open (small, fast-moving team)', patch: { review: ['customer', 'code', 'people'], disclose: ['customer', 'images'], prohibited: ['secrets', 'decisions', 'deceive', 'security'], agents: 'review', training: 'once' } },
]

const pick = <T extends { key: string; label: string }>(all: readonly T[], keys: string[]) => all.filter((x) => keys.includes(x.key)).map((x) => x.label)

export function checks(s: Spec): { level: 'warn' | 'info' | 'ok'; text: string }[] {
  const out: { level: 'warn' | 'info' | 'ok'; text: string }[] = []
  const approved = s.tools.filter((t) => t.status !== 'prohibited')
  if (!approved.length) out.push({ level: 'warn', text: 'No approved tools. A policy that only says no pushes people to personal accounts; approve at least one tool with suitable data terms.' })
  if (!s.tools.some((t) => t.status === 'prohibited') && !s.prohibited.includes('personal-acc')) out.push({ level: 'info', text: 'Nothing says what is not allowed. Name the consumer tools or personal accounts staff must not use.' })
  const restricted = s.tools.filter((t) => t.status !== 'prohibited' && RANK[t.maxData] >= RANK.restricted)
  if (restricted.length) out.push({ level: 'warn', text: `${restricted.map((t) => t.name).join(', ')} allows Restricted data. Only do this with a DPIA, a signed data processing agreement and confirmed data residency.` })
  const pers = s.tools.filter((t) => t.status !== 'prohibited' && t.personal)
  if (pers.length) out.push({ level: 'info', text: `Personal data is allowed in ${pers.map((t) => t.name).join(', ')}. Record these tools in your record of processing and check a DPIA is in place.` })
  if (!s.review.includes('people') && !s.prohibited.includes('decisions')) out.push({ level: 'warn', text: 'Nothing requires human review of decisions about people. UK GDPR Articles 22A to 22D (which replaced Article 22) require safeguards when a significant decision is made with no meaningful human involvement.' })
  if (!s.prohibited.includes('secrets')) out.push({ level: 'warn', text: 'Credentials are not explicitly banned from prompts. Add it: it is the most common real leak.' })
  if (!s.contact) out.push({ level: 'warn', text: 'No contact for reporting incidents or asking questions.' })
  if (s.training === 'none') out.push({ level: 'warn', text: 'No training requirement. If you operate in the EU, the AI Act requires providers and deployers to take measures supporting their staff’s AI literacy (Article 4, as amended in 2026), and policies without training are rarely followed.' })
  if (s.agents === 'review') out.push({ level: 'info', text: 'Staff may set up AI agents that act on systems. Require least-privilege accounts and keep humans approving actions that change data or send messages.' })
  if (!out.some((o) => o.level === 'warn')) out.push({ level: 'ok', text: 'The main risks are covered. Have HR and legal review the wording before you publish it.' })
  return out
}

function table(rows: string[][]) {
  const [h, ...b] = rows
  return [`| ${h.join(' | ')} |`, `| ${h.map(() => '---').join(' | ')} |`, ...b.map((r) => `| ${r.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`)].join('\n')
}
const STATUS = { approved: 'Approved', limited: 'Approved for named teams or uses', prohibited: 'Not allowed' }
const AGENTS = {
  none: 'AI agents that take actions on company systems (sending email, changing records, running code against live systems) must not be used.',
  approved: 'AI agents that take actions on company systems may only be used if IT has approved them. They must run with the least access they need, and a person must approve any action that sends messages, changes data or spends money.',
  review: 'Staff may build or use AI agents that act on company systems. They must use a dedicated account with the least access needed, log what the agent does, and have a person approve actions that send messages, change data or spend money.',
}
const TRAIN = { none: '', once: 'Everyone must complete the AI awareness training before using AI tools for work.', annual: 'Everyone must complete AI awareness training before using AI tools for work, and refresh it every year.' }

export function policy(s: Spec): string {
  const org = s.org || '[Organisation]'
  const ok = s.tools.filter((t) => t.status !== 'prohibited')
  const no = s.tools.filter((t) => t.status === 'prohibited')
  const L: string[] = []
  L.push(`# ${org} AI Acceptable Use Policy`, '')
  L.push(table([['Owner', 'Effective', 'Review'], [s.owner || '[Owner]', s.effective || '[Date]', `Every ${s.reviewMonths} months, or sooner if laws or tools change`]]), '')
  L.push('## 1. Purpose', '', `This policy explains how people at ${org} may use artificial intelligence (AI) tools, including chat assistants, writing and coding assistants, image generators and AI features built into other software. It aims to let people benefit from AI while protecting our customers, our data and our reputation.`, '')
  L.push('## 2. Scope', '', `It applies to all employees, contractors and temporary staff, on any device, whenever ${org} information is involved or the work is done for ${org}.`, '')
  L.push('## 3. Principles', '', '- **You are responsible for the result.** AI output is a draft. You must check it before you use it, as if a new colleague had written it.', '- **Protect information.** Only put information into an AI tool if this policy allows that tool to hold that kind of information.', '- **Be open.** Do not pass off AI output as human work where people would expect to know.', '- **Be fair.** Do not use AI in ways that could unfairly discriminate against anyone.', '')
  L.push('## 4. Approved tools', '')
  if (ok.length) L.push(table([['Tool', 'Status', 'Highest data allowed', 'Personal data', 'Notes'], ...ok.map((t) => [t.name, STATUS[t.status], clsLabel(t.maxData), t.personal ? 'Allowed, within the limits in section 5' : 'Not allowed', t.notes || '']) ]), '')
  else L.push('_No tools have been approved yet._', '')
  if (no.length) L.push(`The following must not be used for ${org} work: ${no.map((t) => t.name + (t.notes ? ` (${t.notes})` : '')).join('; ')}.`, '')
  L.push(`Any tool not listed is not approved. To request a new tool, contact ${s.contact || '[contact]'}. IT will check its data handling terms (including whether it trains on our data, where data is stored and how long it is kept) before approving it.`, '')
  L.push('## 5. Information you can share', '', 'Use our information classification to decide what can go into each tool. If you are not sure how something is classified, treat it as Confidential.', '')
  L.push(table([['Classification', 'Can be used in'], ...CLASSES.filter((c) => c.key !== 'none').map((c) => [c.label, ok.filter((t) => RANK[t.maxData] >= RANK[c.key]).map((t) => t.name).join(', ') || 'No AI tools'])]), '')
  L.push('Personal data about customers, colleagues or anyone else may only be used in tools marked as allowing it, and only the minimum needed for the task. Never enter special category data (health, ethnicity, religion, sexual orientation and similar) unless the tool is approved for Restricted data and a data protection impact assessment covers the use.', '')
  L.push('## 6. Human review', '', 'A person with the right knowledge must review AI output before it is used for:', '', ...pick(REVIEW, s.review).map((x) => `- ${x}`), '', 'Check facts, figures, names, quotes and references against a reliable source: AI tools can produce confident, plausible errors.', '')
  if (s.disclose.length) L.push('## 7. Being open about AI use', '', 'Tell people when AI has been used for:', '', ...pick(DISCLOSE, s.disclose).map((x) => `- ${x}`), '', 'A short line such as “This reply was drafted with AI and checked by our team” is enough.', '')
  L.push(`## ${s.disclose.length ? 8 : 7}. Not allowed`, '', 'These are not allowed:', '', ...pick(PROHIBITED, s.prohibited).map((x) => `- ${x}`), '- Using AI to produce content that is unlawful, harassing, discriminatory or that breaches our other policies', '')
  let n = s.disclose.length ? 9 : 8
  L.push(`## ${n++}. AI agents and automation`, '', AGENTS[s.agents], '')
  L.push(`## ${n++}. Intellectual property and confidentiality`, '', '- Do not enter information that belongs to customers, suppliers or partners unless your agreement with them allows it.', '- Check AI-generated code for licence issues and security flaws as you would any other code; do not accept large blocks you do not understand.', '- Do not ask AI tools to reproduce copyrighted material such as articles, books or song lyrics.', `- Content you create with AI for ${org} belongs to ${org} in the same way as other work.`, '')
  if (s.training !== 'none') L.push(`## ${n++}. Training`, '', TRAIN[s.training], '')
  L.push(`## ${n++}. Reporting problems`, '', `Report it straight away to ${s.contact || '[contact]'} if you think you have put information into an AI tool that should not be there, if an AI tool produced something harmful, or if you see AI being misused. Early reports limit the damage; you will not be penalised for an honest mistake you report promptly.`, '')
  L.push(`## ${n++}. Exceptions`, '', s.exceptions || 'Exceptions must be agreed in writing by the policy owner before the use starts.', '')
  if (s.extra.trim()) L.push(`## ${n++}. Additional rules`, '', s.extra.trim(), '')
  L.push(`## ${n++}. Breaches`, '', 'Breaking this policy may lead to disciplinary action. Serious breaches involving personal data may have to be reported to the Information Commissioner’s Office.', '')
  return L.join('\n')
}

export function summary(s: Spec): string {
  const ok = s.tools.filter((t) => t.status !== 'prohibited')
  const L = [`# Using AI at ${s.org || '[Organisation]'}: the short version`, '', '**Do**', '']
  L.push(`- Use the approved tools: ${ok.map((t) => t.name).join(', ') || '[none yet]'}`)
  L.push('- Check everything AI produces before you use it; you are responsible for it')
  if (s.review.length) L.push(`- Get a person to review it before it is used for: ${pick(REVIEW, s.review).map((x) => x.replace(/ \(.*\)$/, '').toLowerCase()).join('; ')}`)
  if (s.disclose.length) L.push('- Say when AI wrote or made something customers or the public will see')
  L.push(`- Report mistakes and concerns to ${s.contact || '[contact]'} straight away`, '', '**Not allowed**', '')
  for (const p of pick(PROHIBITED, s.prohibited)) L.push(`- ${p.replace(/^./, (c) => c)}`)
  const max = ok.map((t) => `${t.name}: up to ${clsLabel(t.maxData)}`)
  if (max.length) L.push('', '**What data can go where**', '', ...max.map((m) => `- ${m}`))
  L.push('', 'If in doubt, leave it out, and ask.')
  return L.join('\n')
}

export function register(s: Spec): string {
  const rows = [['Tool', 'Status', 'Highest data', 'Personal data', 'Notes']]
  for (const t of s.tools) rows.push([t.name, STATUS[t.status], clsLabel(t.maxData), t.personal ? 'Yes' : 'No', t.notes])
  return rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n')
}

/** Which ISO/IEC 42001 Annex A control themes each part of the policy supports. */
export function iso(s: Spec) {
  return [
    { a: 'A.2', theme: 'Policies related to AI', how: 'This document, with an owner and review cycle', ok: !!s.owner },
    { a: 'A.3', theme: 'Internal organisation', how: 'Named owner, contact and exceptions process', ok: !!s.owner && !!s.contact },
    { a: 'A.4', theme: 'Resources for AI systems', how: 'Approved tool register', ok: s.tools.length > 0 },
    { a: 'A.5', theme: 'Assessing impacts of AI systems', how: 'DPIA for personal data; review of decisions about people', ok: s.review.includes('people') || s.prohibited.includes('decisions') },
    { a: 'A.6', theme: 'AI system life cycle', how: 'Tool approval process and agent rules', ok: s.agents !== 'review' || s.review.includes('code') },
    { a: 'A.7', theme: 'Data for AI systems', how: 'Classification limits per tool', ok: s.tools.some((t) => t.status !== 'prohibited') },
    { a: 'A.8', theme: 'Information for interested parties', how: 'Disclosure rules', ok: s.disclose.length > 0 },
    { a: 'A.9', theme: 'Use of AI systems', how: 'Human review, prohibited uses, training', ok: s.review.length > 0 && s.training !== 'none' },
    { a: 'A.10', theme: 'Third-party and customer relationships', how: 'Vendor checks before approval; third-party information rules', ok: true },
  ]
}
