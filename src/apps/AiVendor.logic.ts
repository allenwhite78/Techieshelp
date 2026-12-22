// AI vendor questionnaire: the usual supplier security questions extended for AI, sized to the risk
// of the use case, with what a good answer looks like, red flags, and scoring of the replies.

export type Profile = {
  vendor: string; product: string
  kind: 'assistant' | 'feature' | 'api' | 'agent' | 'custom'
  data: 'none' | 'internal' | 'confidential' | 'personal' | 'special'
  output: 'internal' | 'customer' | 'decisions'
  actions: boolean; euUsers: boolean
}
export const KINDS: { key: Profile['kind']; label: string }[] = [
  { key: 'assistant', label: 'Chat or writing assistant for staff' },
  { key: 'feature', label: 'AI feature inside a SaaS product we use' },
  { key: 'api', label: 'Model API we build on' },
  { key: 'agent', label: 'AI agent that takes actions in our systems' },
  { key: 'custom', label: 'Model trained or fine-tuned on our data' },
]
export const DEFAULTS: Profile = { vendor: '', product: '', kind: 'feature', data: 'personal', output: 'customer', actions: false, euUsers: false }
export const SAMPLE: Profile = { vendor: 'Fabrikam AI Ltd', product: 'Fabrikam Service Copilot', kind: 'agent', data: 'personal', output: 'customer', actions: true, euUsers: true }

export type Tier = 1 | 2 | 3
export function tier(p: Profile): { tier: Tier; why: string[] } {
  let s = 0
  const why: string[] = []
  const d = { none: 0, internal: 1, confidential: 2, personal: 2, special: 4 }[p.data]
  s += d
  if (d >= 2) why.push(p.data === 'special' ? 'processes special category personal data' : p.data === 'personal' ? 'processes personal data' : 'processes confidential information')
  if (p.output === 'decisions') { s += 3; why.push('its output affects decisions about people') } else if (p.output === 'customer') { s += 1; why.push('its output reaches customers') }
  if (p.actions || p.kind === 'agent') { s += 2; why.push('it can take actions in our systems') }
  if (p.kind === 'custom') { s += 1; why.push('a model is trained on our data') }
  return { tier: s >= 5 ? 3 : s >= 2 ? 2 : 1, why }
}
export const TIER_TEXT: Record<Tier, string> = {
  1: 'Light review: core data-use questions. Suitable for low-risk tools with no sensitive data.',
  2: 'Standard review: data, security, model governance and contract questions.',
  3: 'Full review: everything, with evidence. Involve your DPO and legal, and complete a DPIA before go-live.',
}

export type Q = { id: string; area: string; q: string; good: string; red: string; tier: Tier; ref: string; when?: (p: Profile) => boolean }
const agentish = (p: Profile) => p.actions || p.kind === 'agent'

export const QUESTIONS: Q[] = [
  // Data use and training
  { id: 'train', area: 'Data use and training', tier: 1, ref: 'UK GDPR Art. 5, 28; ISO 42001 A.7', q: 'Do you use our prompts, files, outputs or usage data to train or improve any model, including your own or a third party’s?', good: 'No, by default and in contract, for all of our data including feedback and logs.', red: '“Opt out available” in a settings page only; “anonymised” data used for training; terms that can change by notice.' },
  { id: 'retain', area: 'Data use and training', tier: 1, ref: 'UK GDPR Art. 5(1)(e)', q: 'How long do you keep prompts, outputs, files and logs, and can we set or shorten that?', good: 'A stated period (for example 30 days or zero retention for API use), configurable, with deletion on request and at contract end.', red: 'Indefinite retention; “as long as needed”; no deletion at exit.' },
  { id: 'abuse', area: 'Data use and training', tier: 2, ref: 'UK GDPR Art. 28', q: 'Do your staff or contractors read our content (for example for abuse monitoring or quality review)? When, and with what controls?', good: 'Only for specific abuse investigations, logged, with access controls; option to disable for enterprise customers.', red: 'Routine human review of samples; reviewers in unstated locations.' },
  { id: 'isolation', area: 'Data use and training', tier: 2, ref: 'ISO 27001 A.8.3', q: 'How is our data kept separate from other customers’ data, including in retrieval indexes, caches, fine-tunes and memory features?', good: 'Tenant isolation at storage, index and cache level; no cross-tenant memory; tested regularly.', red: 'Shared indexes or vector stores filtered only in application code.' },
  { id: 'custom-own', area: 'Data use and training', tier: 2, ref: 'Contract', when: (p) => p.kind === 'custom', q: 'Who owns a model fine-tuned on our data, and is it used for anyone else?', good: 'Exclusive to us, deleted at exit, never used for other customers.', red: 'Vendor retains rights to models or “learnings”.' },
  // Hosting
  { id: 'region', area: 'Hosting and sub-processors', tier: 1, ref: 'UK GDPR Ch. V', q: 'Where is our data processed and stored, including model inference? Can we keep it in the UK or EEA?', good: 'Named regions, a UK or EEA option, and no inference routed elsewhere without consent.', red: 'Global routing for capacity; “may be processed anywhere”.' },
  { id: 'models', area: 'Hosting and sub-processors', tier: 1, ref: 'UK GDPR Art. 28(2)', q: 'Which underlying models and model providers do you use, and will you tell us before you change them?', good: 'A named list (for example a cloud-hosted model service under your enterprise terms) with notice of changes.', red: 'Won’t say; consumer API terms; changes without notice.' },
  { id: 'subproc', area: 'Hosting and sub-processors', tier: 2, ref: 'UK GDPR Art. 28', q: 'Provide your sub-processor list, the transfer mechanism for each, and how you notify changes.', good: 'Public list, IDTA or Addendum/SCCs in place, 30 days’ notice with a right to object.', red: 'No list; transfers without safeguards.' },
  // Security
  { id: 'certs', area: 'Security', tier: 1, ref: 'ISO 27001; Cyber Essentials', q: 'Which security certifications or reports cover the AI service itself (ISO 27001, SOC 2 Type II, Cyber Essentials Plus)?', good: 'Current certificates or reports whose scope includes the AI features.', red: 'Certificates that exclude the AI product, or self-assessment only.' },
  { id: 'injection', area: 'Security', tier: 2, ref: 'OWASP Top 10 for LLM Applications', q: 'How do you defend against prompt injection, including instructions hidden in documents, emails or web pages the AI reads?', good: 'Layered controls: content isolation, output filtering, least-privilege tools, human approval for risky actions, regular red-teaming.', red: '“The model is trained to ignore it” as the only control.' },
  { id: 'exfil', area: 'Security', tier: 2, ref: 'OWASP LLM02', q: 'Can model output leak data, for example through links, images or tool calls to external addresses? How is that prevented?', good: 'No automatic loading of external images or links from output; allow-lists for outbound tool calls.', red: 'Markdown images rendered from any URL.' },
  { id: 'access', area: 'Security', tier: 2, ref: 'ISO 27001 A.5.15', q: 'Does the AI respect our existing permissions, so users only get answers from content they can already access?', good: 'Permission-trimmed retrieval using our identity provider; tested; admin controls for sources.', red: 'One service account that can read everything.' },
  { id: 'logs', area: 'Security', tier: 2, ref: 'ISO 27001 A.8.15', q: 'What audit logs can we get for prompts, responses, tool calls and admin changes, and how long are they kept?', good: 'Exportable logs to our SIEM, including tool calls, kept for at least a year.', red: 'No customer-accessible logs.' },
  { id: 'pentest', area: 'Security', tier: 3, ref: 'ISO 27001 A.8.8', q: 'When was the AI service last penetration tested or red-teamed by an independent party, and can we see a summary?', good: 'Within 12 months, AI-specific scope, summary available under NDA.', red: 'Never, or traditional web testing only.' },
  // Agents
  { id: 'agent-perms', area: 'Agents and actions', tier: 2, ref: 'OWASP LLM06 Excessive Agency', when: agentish, q: 'What actions can the agent take, with which permissions, and can we restrict them per tool?', good: 'Scoped, least-privilege credentials; per-tool allow-lists; read-only by default.', red: 'Broad admin permissions; no per-tool control.' },
  { id: 'agent-approve', area: 'Agents and actions', tier: 2, ref: 'EU AI Act Art. 14', when: agentish, q: 'Can we require a person to approve actions that send messages, change data or spend money?', good: 'Configurable approval steps, with a full record of who approved what.', red: 'Fully autonomous only.' },
  { id: 'agent-stop', area: 'Agents and actions', tier: 3, ref: 'Resilience', when: agentish, q: 'How do we stop the agent immediately, and roll back what it did?', good: 'A kill switch, rate limits, and an action log that supports reversal.', red: 'No way to pause; actions can’t be traced.' },
  // Model governance
  { id: 'eval', area: 'Model quality and governance', tier: 2, ref: 'ISO 42001 A.6', q: 'How do you test accuracy, hallucination and harmful output before releasing model or prompt changes? Can we see results?', good: 'Documented evaluation sets, release gates and change notes; regression testing before updates.', red: 'No evaluation; silent model swaps.' },
  { id: 'bias', area: 'Model quality and governance', tier: 2, ref: 'Equality Act 2010; EU AI Act Art. 10', when: (p) => p.output !== 'internal', q: 'How do you test for unfair bias in outputs that affect people, and what did you find?', good: 'Tests across protected characteristics relevant to the use, with results and mitigations.', red: '“The model isn’t biased.”' },
  { id: 'iso42001', area: 'Model quality and governance', tier: 3, ref: 'ISO/IEC 42001', q: 'Do you have an AI management system, and is it certified to ISO/IEC 42001?', good: 'Certified, or a documented AI governance programme with named owners.', red: 'No AI governance.' },
  { id: 'explain', area: 'Model quality and governance', tier: 3, ref: 'UK GDPR Arts 22A–22D; EU AI Act Art. 86', when: (p) => p.output === 'decisions', q: 'How can we explain an individual output to the person it affects, and support human review of decisions?', good: 'Reasons, sources and confidence shown; human override built in.', red: 'Black box with no explanation.' },
  // Transparency and law
  { id: 'disclose', area: 'Transparency and law', tier: 2, ref: 'EU AI Act Art. 50', when: (p) => p.output === 'customer', q: 'Does the product tell end users they are interacting with AI, and mark AI-generated content?', good: 'Built-in disclosure and machine-readable marking, configurable wording.', red: 'No disclosure options.' },
  { id: 'aiact', area: 'Transparency and law', tier: 2, ref: 'EU AI Act', when: (p) => p.euUsers, q: 'What is your role and the system’s risk classification under the EU AI Act, and what documentation will you give deployers?', good: 'A clear classification, instructions for use and support for our deployer obligations.', red: 'Hasn’t been assessed.' },
  { id: 'dpia', area: 'Transparency and law', tier: 2, ref: 'UK GDPR Art. 35', when: (p) => p.data === 'personal' || p.data === 'special', q: 'Will you provide the information we need for a DPIA, and sign a data processing agreement?', good: 'A DPA as standard, and a DPIA support pack.', red: 'Consumer terms only.' },
  { id: 'ip', area: 'Transparency and law', tier: 2, ref: 'Contract', q: 'Who owns outputs, and do you indemnify us against third-party IP claims arising from them?', good: 'We own outputs; IP indemnity for outputs when the service is used as intended.', red: 'Vendor claims rights to outputs; no indemnity.' },
  // Incidents and exit
  { id: 'incident', area: 'Incidents and exit', tier: 1, ref: 'UK GDPR Art. 33', q: 'How quickly will you tell us about a security incident or data breach affecting our data?', good: 'Within 24–48 hours, with a named contact and regular updates.', red: '“Without undue delay” with no timescale.' },
  { id: 'ai-incident', area: 'Incidents and exit', tier: 3, ref: 'EU AI Act Art. 73', q: 'Will you tell us about AI-specific incidents, such as harmful outputs at scale, a model change that breaks behaviour, or a successful prompt injection?', good: 'Yes, with the same process as security incidents.', red: 'Only data breaches are reported.' },
  { id: 'exit', area: 'Incidents and exit', tier: 2, ref: 'ISO 27001 A.5.20', q: 'At the end of the contract, how do we get our data, prompts and configuration back, and how do you prove deletion?', good: 'Export in standard formats and a deletion certificate covering backups, logs and fine-tunes.', red: 'No export; deletion not confirmed.' },
]

export function build(p: Profile) {
  const t = tier(p).tier
  return QUESTIONS.filter((q) => q.tier <= t && (!q.when || q.when(p)))
}

export type Score = 'good' | 'partial' | 'poor' | ''
export function assess(p: Profile, scores: Record<string, Score>) {
  const qs = build(p)
  const answered = qs.filter((q) => scores[q.id])
  const pts = { good: 2, partial: 1, poor: 0, '': 0 }
  const total = answered.reduce((a, q) => a + pts[scores[q.id]], 0)
  const pct = answered.length ? total / (answered.length * 2) : 0
  const poor = qs.filter((q) => scores[q.id] === 'poor')
  const critical = poor.filter((q) => q.tier === 1 || ['train', 'injection', 'agent-perms', 'agent-approve', 'dpia'].includes(q.id))
  const verdict = !answered.length ? 'Not assessed yet' : critical.length ? 'Don’t proceed until the critical gaps are fixed' : pct >= 0.8 && answered.length === qs.length ? 'Acceptable' : pct >= 0.6 ? 'Acceptable with conditions' : 'High risk: needs remediation'
  return { qs, answered: answered.length, pct, poor, critical, verdict }
}

const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
export function toCsv(p: Profile) {
  return [['ID', 'Area', 'Question', 'What good looks like', 'Reference', 'Vendor answer', 'Evidence'], ...build(p).map((q) => [q.id, q.area, q.q, q.good, q.ref, '', ''])].map((r) => r.map(esc).join(',')).join('\n')
}
export function toMarkdown(p: Profile) {
  const t = tier(p)
  const L = [`# AI supplier questionnaire: ${p.vendor || '[vendor]'}${p.product ? ` – ${p.product}` : ''}`, '', `Review level ${t.tier}: ${TIER_TEXT[t.tier]}`, '']
  if (t.why.length) L.push(`Because it ${t.why.join(', ')}.`, '')
  let area = ''
  build(p).forEach((q, i) => {
    if (q.area !== area) { area = q.area; L.push(`## ${area}`, '') }
    L.push(`**${i + 1}. ${q.q}**`, '', '_Answer:_', '', '')
  })
  return L.join('\n')
}
export function report(p: Profile, scores: Record<string, Score>, notes: Record<string, string>) {
  const a = assess(p, scores)
  const L = [`# AI supplier assessment: ${p.vendor || '[vendor]'}`, '', `**Verdict:** ${a.verdict}  `, `**Answered:** ${a.answered} of ${a.qs.length} · **Score:** ${Math.round(a.pct * 100)}%`, '']
  if (a.poor.length) { L.push('## Gaps', ''); for (const q of a.poor) L.push(`- **${q.area}:** ${q.q}${notes[q.id] ? ` – ${notes[q.id]}` : ''}${a.critical.includes(q) ? ' **(critical)**' : ''}`); L.push('') }
  const partial = a.qs.filter((q) => scores[q.id] === 'partial')
  if (partial.length) { L.push('## Conditions to agree', ''); for (const q of partial) L.push(`- ${q.q}${notes[q.id] ? ` – ${notes[q.id]}` : ''}`); L.push('') }
  const open = a.qs.filter((q) => !scores[q.id])
  if (open.length) { L.push('## Not yet answered', ''); for (const q of open) L.push(`- ${q.q}`) }
  return L.join('\n')
}
