/**
 * Knowledge article builder: KCS-style structure (issue, environment, cause,
 * resolution), readability checks, and Markdown, HTML and plain-text output.
 */
export type Audience = 'user' | 'it'
export type Article = {
  title: string; audience: Audience; service: string
  symptoms: string; errors: string; environment: string
  cause: string; steps: string; workaround: string; verify: string
  keywords: string; related: string; owner: string; reviewMonths: number
}

export const EMPTY: Article = { title: '', audience: 'user', service: '', symptoms: '', errors: '', environment: '', cause: '', steps: '', workaround: '', verify: '', keywords: '', related: '', owner: '', reviewMonths: 12 }

export const SAMPLE: Article = {
  title: 'Outlook keeps asking for my password',
  audience: 'user', service: 'Email (Microsoft 365)',
  symptoms: 'Outlook shows a password prompt every few minutes\nEntering the password works, then the prompt comes back\nOutlook on the web works normally',
  errors: 'Need password: Outlook needs your password to connect to Exchange',
  environment: 'Windows 11\nClassic Outlook for Microsoft 365\nCompany laptop',
  cause: 'Old saved passwords in Windows Credential Manager conflict with modern sign-in after a password change.',
  steps: 'Close Outlook\nOpen the Start menu and type Credential Manager, then open it\nSelect Windows Credentials\nRemove every entry that starts with MicrosoftOffice16 or contains outlook.office365.com\nRestart your laptop\nOpen Outlook and sign in when asked',
  workaround: 'Use Outlook on the web at outlook.office.com until the fix is done.',
  verify: 'Leave Outlook open for 30 minutes. If no prompt appears, the fix has worked.',
  keywords: 'password prompt, outlook credentials, keeps asking password, need password',
  related: 'Reset your Microsoft 365 password: https://intranet.contoso.example/kb/0012',
  owner: 'Service Desk', reviewMonths: 12,
}

export const lines = (s: string) => s.split(/\r?\n/).map((l) => l.trim().replace(/^(\d+[.)]|[-*•])\s*/, '')).filter(Boolean)

// ---------- Readability ----------

export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 0
  if (w.length <= 3) return 1
  const s = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g)
  return Math.max(1, s ? s.length : 1)
}

export function readability(text: string) {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s))
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) ?? []
  const syl = words.reduce((n, w) => n + syllables(w), 0)
  const wps = sentences.length ? words.length / sentences.length : 0
  const spw = words.length ? syl / words.length : 0
  const flesch = words.length ? Math.round(206.835 - 1.015 * wps - 84.6 * spw) : 0
  const long = sentences.filter((s) => (s.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).length > 25)
  const passive = sentences.filter((s) => /\b(is|are|was|were|be|been|being)\s+(\w+ed|done|made|given|shown|sent|set|taken|run|seen|known)\b/i.test(s))
  return { sentences: sentences.length, words: words.length, wps: Math.round(wps * 10) / 10, flesch, long, passive }
}

export const JARGON: Record<string, string> = {
  utilise: 'use', utilize: 'use', 'in order to': 'to', prior: 'before', commence: 'start', terminate: 'end or close', 'navigate to': 'go to', 'click on': 'select',
  execute: 'run', initiate: 'start', 'end user': 'you', 'end-user': 'you', authenticate: 'sign in', 'log in to': 'sign in to', 'login to': 'sign in to', simply: '(delete)', just: '(delete)', obviously: '(delete)', 'please note': '(delete)',
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(a: Article): Advice[] {
  const out: Advice[] = []
  const steps = lines(a.steps)
  const body = [a.title, ...lines(a.symptoms), a.cause, ...steps, a.workaround, a.verify].join('. ')
  if (!a.title.trim() && !steps.length) return [{ level: 'info', text: 'Start with a title in the words people use when they hit the problem, then add the steps.' }]
  if (!a.title.trim()) out.push({ level: 'warn', text: 'No title. Use the symptom as people would describe it, e.g. “Outlook keeps asking for my password”.' })
  else {
    if (/^(how to|fix|resolution|issue|problem)\b/i.test(a.title) && a.audience === 'user') out.push({ level: 'info', text: 'Titles that describe the symptom (“Outlook keeps asking for my password”) match what people search for better than “Fix for…” or “Issue with…”.' })
    if (a.title.length > 80) out.push({ level: 'info', text: `Title is ${a.title.length} characters. Under 70 shows in full in most search results and portals.` })
    if (/\b(KB|INC|PRB|CHG)\d+/i.test(a.title)) out.push({ level: 'info', text: 'Ticket numbers in the title don’t help anyone search. Put them in related links.' })
  }
  if (!lines(a.symptoms).length) out.push({ level: 'warn', text: 'No symptoms. People find articles by what they see; list what happens in their words.' })
  if (!lines(a.errors).length) out.push({ level: 'info', text: 'No error message. If there is one, paste it exactly: people search for the exact text.' })
  if (!lines(a.environment).length) out.push({ level: 'info', text: 'No environment. Say which versions, devices or locations this applies to, so people know if it’s for them.' })
  if (!steps.length) out.push({ level: 'warn', text: 'No resolution steps.' })
  if (steps.length > 12) out.push({ level: 'warn', text: `${steps.length} steps. Over 10 usually means two articles, or a task to hand to IT instead.` })
  const notVerb = steps.filter((s) => /^(the|a|an|you|it|this|there|then|now|next|after|once|if|when|make sure|ensure)\b/i.test(s))
  if (notVerb.length) out.push({ level: 'info', text: `Start each step with what to do (“Open…”, “Select…”). Steps ${notVerb.map((s) => steps.indexOf(s) + 1).join(', ')} don’t.` })
  const multi = steps.filter((s) => (s.match(/[.;]\s+\S|, then |\band then\b/gi) ?? []).length >= 2)
  if (multi.length) out.push({ level: 'info', text: `Steps ${multi.map((s) => steps.indexOf(s) + 1).join(', ')} contain several actions. One action per step is easier to follow.` })
  if (!a.cause.trim()) out.push({ level: 'info', text: 'No cause. Even a line helps IT spot patterns and stops people applying the fix to the wrong problem.' })
  if (!a.verify.trim()) out.push({ level: 'info', text: 'Say how to tell it worked, so people know whether to raise a ticket.' })
  const found = Object.keys(JARGON).filter((j) => new RegExp(`\\b${j.replace(/[-]/g, '\\-')}\\b`, 'i').test(body))
  if (found.length) out.push({ level: 'info', text: `Plainer words: ${found.map((j) => `${j} → ${JARGON[j]}`).join('; ')}.` })
  const r = readability(body)
  if (r.words > 20) {
    const target = a.audience === 'user' ? 60 : 40
    if (r.flesch < target) out.push({ level: 'warn', text: `Reading ease ${r.flesch} (aim for ${target}+ for ${a.audience === 'user' ? 'staff' : 'IT readers'}). Use shorter sentences and words.` })
    if (r.long.length) out.push({ level: 'info', text: `${r.long.length} sentence${r.long.length === 1 ? ' is' : 's are'} over 25 words: “${r.long[0].slice(0, 60)}…”.` })
    if (r.passive.length > 1) out.push({ level: 'info', text: `${r.passive.length} sentences look passive (“was changed”). Say who does what.` })
  }
  if (/\b(password|pwd)\s*[:=]\s*\S+/i.test(body)) out.push({ level: 'warn', text: 'Looks like a password is in the article. Remove it.' })
  if (/\\\\[\w.-]+\\|\b\d{1,3}(\.\d{1,3}){3}\b/.test(body) && a.audience === 'user') out.push({ level: 'info', text: 'Internal server names or IP addresses in a staff-facing article date quickly and can help attackers. Link to the resource instead.' })
  if (!lines(a.keywords.replace(/,/g, '\n')).length) out.push({ level: 'info', text: 'Add keywords: other ways people describe the problem, product nicknames and the error code.' })
  if (!a.owner.trim()) out.push({ level: 'info', text: 'No owner. Someone needs to update it when the fix changes.' })
  if (!out.some((x) => x.level === 'warn')) out.unshift({ level: 'ok', text: `Clear structure, ${steps.length} steps, reading ease ${r.flesch}.` })
  return out
}

// ---------- Output ----------

function reviewDate(months: number, now = new Date()) { const d = new Date(now); d.setMonth(d.getMonth() + months); return d.toISOString().slice(0, 10) }
const kw = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)

export function markdown(a: Article, now = new Date()): string {
  const L = [`# ${a.title || 'Untitled article'}`, '']
  if (a.service) L.push(`**Applies to:** ${a.service}`, '')
  const sec = (h: string, items: string[], numbered = false) => { if (!items.length) return; L.push(`## ${h}`, ''); items.forEach((x, i) => L.push(numbered ? `${i + 1}. ${x}` : `- ${x}`)); L.push('') }
  sec('Symptoms', lines(a.symptoms))
  if (lines(a.errors).length) { L.push('## Error message', ''); for (const e of lines(a.errors)) L.push('```', e, '```'); L.push('') }
  sec('Applies to', lines(a.environment))
  if (a.cause.trim()) L.push('## Cause', '', a.cause.trim(), '')
  sec('Resolution', lines(a.steps), true)
  if (a.verify.trim()) L.push('## Check it worked', '', a.verify.trim(), '')
  if (a.workaround.trim()) L.push('## Workaround', '', a.workaround.trim(), '')
  sec('Related', lines(a.related))
  L.push('---', '', `Keywords: ${kw(a.keywords).join(', ') || 'none'}  `, `Owner: ${a.owner || 'not set'} · Review by ${reviewDate(a.reviewMonths, now)}`, '')
  return L.join('\n')
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const link = (s: string) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')

export function html(a: Article, now = new Date()): string {
  const L = [`<h1>${esc(a.title || 'Untitled article')}</h1>`]
  if (a.service) L.push(`<p><strong>Applies to:</strong> ${esc(a.service)}</p>`)
  const list = (h: string, items: string[], tag: 'ul' | 'ol' = 'ul') => { if (items.length) L.push(`<h2>${h}</h2>`, `<${tag}>${items.map((x) => `<li>${link(x)}</li>`).join('')}</${tag}>`) }
  list('Symptoms', lines(a.symptoms))
  if (lines(a.errors).length) L.push('<h2>Error message</h2>', ...lines(a.errors).map((e) => `<pre><code>${esc(e)}</code></pre>`))
  list('Applies to', lines(a.environment))
  if (a.cause.trim()) L.push('<h2>Cause</h2>', `<p>${link(a.cause.trim())}</p>`)
  list('Resolution', lines(a.steps), 'ol')
  if (a.verify.trim()) L.push('<h2>Check it worked</h2>', `<p>${link(a.verify.trim())}</p>`)
  if (a.workaround.trim()) L.push('<h2>Workaround</h2>', `<p>${link(a.workaround.trim())}</p>`)
  list('Related', lines(a.related))
  L.push(`<p><small>Keywords: ${esc(kw(a.keywords).join(', '))}. Owner: ${esc(a.owner || 'not set')}. Review by ${reviewDate(a.reviewMonths, now)}.</small></p>`)
  return L.join('\n') + '\n'
}

export function plain(a: Article): string {
  const L = [a.title || 'Untitled article', '']
  if (lines(a.symptoms).length) L.push('If you see:', ...lines(a.symptoms).map((x) => `- ${x}`), '')
  if (lines(a.steps).length) L.push('Try this:', ...lines(a.steps).map((x, i) => `${i + 1}. ${x}`), '')
  if (a.verify.trim()) L.push(a.verify.trim(), '')
  if (a.workaround.trim()) L.push(`In the meantime: ${a.workaround.trim()}`, '')
  return L.join('\n')
}
