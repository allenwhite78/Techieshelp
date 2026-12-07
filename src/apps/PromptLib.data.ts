// IT prompt templates. {{key}} placeholders are filled from fields; [[key]] marks optional lines
// that are dropped when the field is empty.

export type FieldDef = { key: string; label: string; ph?: string; long?: boolean; optional?: boolean }
export type Template = { id: string; title: string; cat: string; desc: string; fields: FieldDef[]; text: string }

export const CATS = ['Incidents', 'Problems and changes', 'Knowledge', 'Troubleshooting', 'Communication', 'Security', 'Scripting', 'Documentation'] as const

export const TEMPLATES: Template[] = [
  { id: 'inc-summary', title: 'Summarise an incident for handover', cat: 'Incidents', desc: 'Turn a long ticket or chat thread into a clear handover note.',
    fields: [{ key: 'thread', label: 'Ticket notes or chat thread', long: true }, { key: 'audience', label: 'Who is taking over', ph: 'the night shift engineer' }],
    text: `You are a senior service desk analyst. Summarise the incident below for {{audience}}.\n\nUse these headings: Current status, Impact, What has been tried (with results), Working theory, Next steps, Open questions.\nKeep it under 200 words. Don’t invent details; write “unknown” where the notes don’t say.\n\nIncident notes:\n"""\n{{thread}}\n"""` },
  { id: 'inc-update', title: 'Write a customer incident update', cat: 'Incidents', desc: 'Plain-language status update without jargon or blame.',
    fields: [{ key: 'facts', label: 'What you know', long: true, ph: 'What’s broken, since when, who’s affected, workaround' }, { key: 'next', label: 'Next update time', ph: '15:30' }],
    text: `Write a short status page update for customers about the incident below.\n\nRules: plain English, no technical jargon, no blame, no guesses about the cause unless it’s stated as confirmed, include any workaround, end with “We’ll update you by {{next}}.” Maximum 80 words.\n\nFacts:\n"""\n{{facts}}\n"""` },
  { id: 'prob-rca', title: 'Draft a root cause analysis', cat: 'Problems and changes', desc: 'Structure an RCA with contributing factors and actions.',
    fields: [{ key: 'timeline', label: 'Timeline and findings', long: true }, { key: 'service', label: 'Service', ph: 'payments API' }],
    text: `Draft a blameless root cause analysis for an incident affecting {{service}}.\n\nSections: Summary (3 sentences), Impact, Timeline (table), Trigger, Contributing factors (technical, process, detection), What went well, Actions (each with type: prevent / detect / mitigate, and a suggested owner role).\nFocus on conditions and systems, not individuals. Flag any gaps in the evidence as questions.\n\nFindings:\n"""\n{{timeline}}\n"""` },
  { id: 'change-request', title: 'Write a change request', cat: 'Problems and changes', desc: 'Complete a change record with risk, testing and backout.',
    fields: [{ key: 'change', label: 'What you plan to change', long: true }, { key: 'window', label: 'Planned window', ph: 'Sat 02:00–04:00' }, { key: 'systems', label: 'Systems affected', optional: true }],
    text: `Write a change request for the change below, planned for {{window}}.\n[[systems]]Systems affected: {{systems}}\n\nInclude: Description, Business justification, Risk assessment (likelihood, impact, overall), Pre-implementation checks, Implementation steps (numbered), Test plan, Backout plan with a clear trigger point, Communication plan.\nPoint out any risks or missing information I should resolve before submitting.\n\nChange:\n"""\n{{change}}\n"""` },
  { id: 'kb-article', title: 'Turn a fix into a knowledge article', cat: 'Knowledge', desc: 'User-facing or technical KB article from your notes.',
    fields: [{ key: 'notes', label: 'How it was fixed', long: true }, { key: 'reader', label: 'Written for', ph: 'end users / service desk analysts' }],
    text: `Write a knowledge base article for {{reader}} from the notes below.\n\nStructure: Title (the symptom in the user’s words), Applies to, Symptoms, Cause, Resolution (numbered steps, one action each), If this doesn’t work, Keywords.\nUse short sentences and UK English. Don’t include internal hostnames, IP addresses or names.\n\nNotes:\n"""\n{{notes}}\n"""` },
  { id: 'kb-simplify', title: 'Rewrite technical text for end users', cat: 'Knowledge', desc: 'Make instructions readable by non-technical staff.',
    fields: [{ key: 'text', label: 'Original text', long: true }],
    text: `Rewrite the text below for non-technical staff. Use plain words, short sentences, and numbered steps for anything they have to do. Explain any term they can’t avoid. Keep every step that matters; remove the rest. Aim for a reading age of about 12.\n\n"""\n{{text}}\n"""` },
  { id: 'log-triage', title: 'Triage a log or error', cat: 'Troubleshooting', desc: 'Find the likely cause and next diagnostic steps.',
    fields: [{ key: 'log', label: 'Log excerpt or error', long: true }, { key: 'context', label: 'What was happening', ph: 'Users can’t sign in to the VPN since 09:00' }, { key: 'platform', label: 'Platform', ph: 'Windows Server 2022, IIS', optional: true }],
    text: `Act as an experienced systems engineer. Context: {{context}}.\n[[platform]]Platform: {{platform}}\n\nFrom the log below:\n1. List the errors or warnings that matter, in order of likely relevance.\n2. Give the two or three most likely causes, with the evidence for each.\n3. Suggest the next diagnostic commands or checks, safest first.\nSay clearly if the log doesn’t contain enough information.\n\nLog:\n"""\n{{log}}\n"""` },
  { id: 'troubleshoot-plan', title: 'Plan a troubleshooting approach', cat: 'Troubleshooting', desc: 'A structured diagnostic plan for an intermittent fault.',
    fields: [{ key: 'symptom', label: 'Symptom', long: true }, { key: 'tried', label: 'Already tried', long: true, optional: true }],
    text: `I’m troubleshooting this problem:\n"""\n{{symptom}}\n"""\n[[tried]]Already tried: {{tried}}\n\nGive me a step-by-step diagnostic plan that splits the problem in half at each step (network vs host, client vs server, and so on). For each step: what to check, the command or tool, and what each result would tell me. Note what evidence to capture while the fault is happening.` },
  { id: 'user-email', title: 'Reply to a frustrated user', cat: 'Communication', desc: 'Calm, empathetic reply that sets expectations.',
    fields: [{ key: 'message', label: 'Their message', long: true }, { key: 'facts', label: 'What you can tell them', long: true }],
    text: `Draft a reply to the user message below. Be calm, acknowledge the impact on them without over-apologising, explain what is happening using the facts given, say what happens next and when. No jargon. Under 150 words.\n\nTheir message:\n"""\n{{message}}\n"""\n\nFacts I can share:\n"""\n{{facts}}\n"""` },
  { id: 'exec-brief', title: 'Brief an executive on a technical issue', cat: 'Communication', desc: 'Business-focused summary with options and a recommendation.',
    fields: [{ key: 'issue', label: 'The issue in detail', long: true }, { key: 'decision', label: 'Decision needed', ph: 'Approve £12k for emergency replacement' }],
    text: `Turn the technical detail below into a briefing for a non-technical executive.\n\nFormat: one-line summary; business impact (money, customers, risk, compliance); options (2–3, each with cost, time and risk); recommendation; decision needed: {{decision}}.\nMaximum 250 words. No acronyms without explanation.\n\nDetail:\n"""\n{{issue}}\n"""` },
  { id: 'phish', title: 'Assess a suspicious email', cat: 'Security', desc: 'Red flags and recommended action, without clicking anything.',
    fields: [{ key: 'email', label: 'Email headers and body (links defanged)', long: true }],
    text: `Assess whether the email below is likely to be phishing. Don’t visit any links.\n\nList: red flags found (sender, links, urgency, requests, headers such as SPF/DKIM/DMARC results), anything that looks legitimate, an overall verdict (likely phishing / suspicious / likely legitimate) with confidence, and recommended actions for the recipient and the security team.\n\nEmail:\n"""\n{{email}}\n"""` },
  { id: 'policy-explain', title: 'Explain a security policy to staff', cat: 'Security', desc: 'Turn policy wording into practical do’s and don’ts.',
    fields: [{ key: 'policy', label: 'Policy text', long: true }],
    text: `Explain the policy below to non-technical staff as: why it matters (2 sentences), what you must do (bullets), what you must not do (bullets), and who to contact. Keep the meaning exact; don’t add rules that aren’t there.\n\nPolicy:\n"""\n{{policy}}\n"""` },
  { id: 'script-ps', title: 'Write a PowerShell script', cat: 'Scripting', desc: 'Safe, commented script with -WhatIf and error handling.',
    fields: [{ key: 'task', label: 'What it should do', long: true }, { key: 'env', label: 'Environment', ph: 'PowerShell 7, Microsoft Graph SDK, Entra ID' }],
    text: `Write a PowerShell script that does the following:\n"""\n{{task}}\n"""\nEnvironment: {{env}}.\n\nRequirements: comment-based help; parameters instead of hard-coded values; support -WhatIf for anything that changes data; try/catch with clear errors; log what it does to a CSV; no secrets in the script. After the script, list the permissions it needs and how to test it safely.` },
  { id: 'script-review', title: 'Review a script before running it', cat: 'Scripting', desc: 'Find bugs, risky commands and missing safeguards.',
    fields: [{ key: 'script', label: 'Script', long: true }],
    text: `Review this script before I run it in production. List, in order of severity: anything destructive or irreversible, bugs, security problems (secrets, injection, permissions), missing error handling, and assumptions about the environment. Then suggest a corrected version of the riskiest parts.\n\n"""\n{{script}}\n"""` },
  { id: 'regex', title: 'Explain or build a regular expression', cat: 'Scripting', desc: 'With test cases that should and shouldn’t match.',
    fields: [{ key: 'need', label: 'What it should match, or the regex to explain', long: true }, { key: 'flavour', label: 'Regex flavour', ph: 'PowerShell / .NET' }],
    text: `{{need}}\n\nUsing {{flavour}} regex syntax: give the pattern, explain each part, and list five strings that should match and five that shouldn’t (including edge cases).` },
  { id: 'doc-runbook', title: 'Write a runbook', cat: 'Documentation', desc: 'Step-by-step operational procedure with checks.',
    fields: [{ key: 'procedure', label: 'Rough procedure', long: true }, { key: 'who', label: 'Who runs it', ph: 'on-call engineer, no prior knowledge of the system' }],
    text: `Write a runbook for {{who}} from the rough procedure below.\n\nSections: Purpose, When to use it, Prerequisites and access, Steps (numbered, one action each, with the expected result after each), How to check it worked, Rollback, Escalation.\nMark any step that is risky or irreversible with ⚠.\n\nProcedure:\n"""\n{{procedure}}\n"""` },
  { id: 'doc-diagram', title: 'Describe an architecture as a diagram', cat: 'Documentation', desc: 'Mermaid diagram from a written description.',
    fields: [{ key: 'arch', label: 'Architecture description', long: true }],
    text: `Turn this architecture description into a Mermaid flowchart (left to right). Group components into subgraphs by network zone or tier, label connections with protocol and port, and list any parts of the description that were ambiguous.\n\n"""\n{{arch}}\n"""` },
  { id: 'meeting', title: 'Turn meeting notes into actions', cat: 'Documentation', desc: 'Decisions, actions with owners, and open questions.',
    fields: [{ key: 'notes', label: 'Meeting notes or transcript', long: true }],
    text: `From the notes below, extract: Decisions made; Actions (table: action, owner, due date, or “not stated”); Open questions; Risks raised. Don’t invent owners or dates.\n\n"""\n{{notes}}\n"""` },
]

export function fill(t: Template, values: Record<string, string>) {
  return t.text
    .split('\n')
    .filter((line) => { const m = line.match(/^\[\[(\w+)\]\]/); return !m || (values[m[1]] ?? '').trim() })
    .map((line) => line.replace(/^\[\[\w+\]\]/, ''))
    .join('\n')
    .replace(/\{\{(\w+)\}\}/g, (_, k: string) => (values[k] ?? '').trim() || `[${t.fields.find((f) => f.key === k)?.label ?? k}]`)
}

export function missing(t: Template, values: Record<string, string>) {
  return t.fields.filter((f) => !f.optional && !(values[f.key] ?? '').trim()).map((f) => f.label)
}

export function search(q: string, cat: string) {
  const s = q.trim().toLowerCase()
  return TEMPLATES.filter((t) => (!cat || t.cat === cat) && (!s || `${t.title} ${t.desc} ${t.cat}`.toLowerCase().includes(s)))
}
