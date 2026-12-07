/**
 * Root cause worksheet: problem statement, 5 Whys, an Ishikawa (fishbone)
 * diagram with IT categories, and actions, checked for blame and gaps.
 */
export const CATEGORIES = ['People', 'Process', 'Technology', 'Change', 'Suppliers', 'Environment'] as const
export type Cat = (typeof CATEGORIES)[number]
export const CAT_HELP: Record<Cat, string> = {
  People: 'Skills, workload, handovers, communication',
  Process: 'Runbooks, approvals, monitoring, testing',
  Technology: 'Software, hardware, configuration, capacity',
  Change: 'Recent releases, config changes, migrations',
  Suppliers: 'Vendors, cloud providers, third-party APIs',
  Environment: 'Data centre, network, power, time of day',
}
export type ActionType = 'correct' | 'prevent' | 'detect'
export type Action = { what: string; type: ActionType; owner: string; due: string }
export type Sheet = {
  title: string; statement: string; impact: string; detected: string; ref: string
  whys: string[]; causes: Record<Cat, string>; rootCause: string; actions: Action[]
}

const noCauses = Object.fromEntries(CATEGORIES.map((c) => [c, ''])) as Record<Cat, string>
export const EMPTY: Sheet = { title: '', statement: '', impact: '', detected: '', ref: '', whys: ['', '', '', '', ''], causes: noCauses, rootCause: '', actions: [] }

export const SAMPLE: Sheet = {
  title: 'Customer portal outage after certificate expiry',
  statement: 'The customer portal returned TLS errors for all users from 07:02 to 08:41 on 3 March 2027.',
  impact: 'About 4,000 customers could not sign in for 1 hour 39 minutes; 230 calls to the contact centre.',
  detected: '2027-03-03', ref: 'PRB0004521',
  whys: [
    'The portal’s TLS certificate expired at 07:00.',
    'It wasn’t renewed because the renewal job had been failing silently for 6 weeks.',
    'The job failed because the DNS API token it used was revoked in a security clean-up.',
    'Nobody knew the job depended on that token: it wasn’t in the service inventory.',
    'Certificate renewal has no monitoring of its own, and dependencies of automation aren’t recorded.',
  ],
  causes: {
    People: 'On-call engineer unfamiliar with the certificate process\n? Renewal knowledge held by one person',
    Process: '! No alert on certificate expiry or renewal job failure\nToken clean-up didn’t check what used each token',
    Technology: 'Renewal job logged errors but exited with code 0\nCertificate lifetime 90 days',
    Change: 'Security clean-up revoked 40 unused-looking API tokens on 20 January',
    Suppliers: '',
    Environment: 'Expiry at 07:00, before the service desk opened',
  },
  rootCause: 'Certificate renewal depended on an undocumented API token, and nothing monitored renewal or expiry, so the failure went unnoticed until the certificate expired.',
  actions: [
    { what: 'Alert 21 days before any public certificate expires (synthetic TLS check)', type: 'detect', owner: 'Platform team', due: '2027-03-17' },
    { what: 'Make the renewal job fail loudly: non-zero exit and an alert on failure', type: 'prevent', owner: 'Platform team', due: '2027-03-24' },
    { what: 'Record automation dependencies (tokens, accounts) in the service inventory', type: 'prevent', owner: 'Service owner', due: '2027-04-30' },
    { what: 'Check token usage logs before revoking tokens', type: 'prevent', owner: 'Security team', due: '2027-04-14' },
  ],
}

export const items = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => ({ text: l.replace(/^[!?]\s*/, ''), mark: l.startsWith('!') ? 'root' as const : l.startsWith('?') ? 'unverified' as const : 'factor' as const }))

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }
const BLAME = /\b(human error|user error|operator error|careless|didn’t follow|didn't follow|failed to follow|should have known|mistake by|fault of|negligen)/i
const WEAK = /\b(be more careful|remind (staff|everyone|the team)|retrain|re-train|more training|pay more attention|double[- ]check|take care)\b/i

export function checks(s: Sheet): Advice[] {
  const out: Advice[] = []
  const whys = s.whys.map((w) => w.trim()).filter(Boolean)
  const all = CATEGORIES.flatMap((c) => items(s.causes[c]).map((i) => ({ ...i, cat: c })))
  if (!s.statement.trim() && !whys.length) return [{ level: 'info', text: 'Start with a factual problem statement: what happened, where, when and how big.' }]
  if (!s.statement.trim()) out.push({ level: 'warn', text: 'No problem statement. Write what happened, where, when and the impact, without causes or solutions.' })
  else {
    if (/\b(because|due to|caused by)\b/i.test(s.statement)) out.push({ level: 'info', text: 'The problem statement already names a cause. Keep it to what happened; causes come from the analysis.' })
    if (!/\d/.test(s.statement)) out.push({ level: 'info', text: 'Add facts to the statement: times, counts, systems. “Slow” or “broken” isn’t measurable.' })
  }
  if (whys.length < 3) out.push({ level: 'warn', text: `${whys.length} why${whys.length === 1 ? '' : 's'}. Stopping early usually lands on a symptom; keep asking until you reach something you can change in a system or process.` })
  const last = whys[whys.length - 1] ?? ''
  if (BLAME.test(last) || BLAME.test(s.rootCause)) out.push({ level: 'warn', text: '“Human error” is where the analysis should start, not end. Ask why the system made the mistake easy and why it wasn’t caught.' })
  const blamed = [...whys, ...all.map((x) => x.text)].filter((t) => BLAME.test(t))
  if (blamed.length && !BLAME.test(last)) out.push({ level: 'info', text: `Blame language found (“${blamed[0].slice(0, 50)}”). Describe what happened and what made it likely, not who got it wrong.` })
  const filled = CATEGORIES.filter((c) => items(s.causes[c]).length)
  if (filled.length < 3) out.push({ level: 'info', text: `Only ${filled.length} fishbone categor${filled.length === 1 ? 'y' : 'ies'} used. Incidents rarely have a single cause; check Process, Change and Technology at least.` })
  const unverified = all.filter((x) => x.mark === 'unverified')
  if (unverified.length) out.push({ level: 'info', text: `${unverified.length} cause${unverified.length === 1 ? ' is' : 's are'} still unverified (marked ?). Confirm with logs or data before acting on ${unverified.length === 1 ? 'it' : 'them'}.` })
  if (!s.rootCause.trim()) out.push({ level: 'warn', text: 'No root cause statement. Summarise the cause the actions will address.' })
  if (!s.actions.length) out.push({ level: 'warn', text: 'No actions. A problem record without actions changes nothing.' })
  const noOwner = s.actions.filter((a) => a.what.trim() && (!a.owner.trim() || !a.due))
  if (noOwner.length) out.push({ level: 'warn', text: `${noOwner.length} action${noOwner.length === 1 ? ' has' : 's have'} no owner or due date.` })
  const weak = s.actions.filter((a) => WEAK.test(a.what))
  if (weak.length) out.push({ level: 'warn', text: `Weak action: “${weak[0].what}”. Reminders and retraining fade; prefer changes to systems: automation, guardrails, alerts, checklists.` })
  if (s.actions.length && !s.actions.some((a) => a.type === 'detect')) out.push({ level: 'info', text: 'No detection action. If it happens again, how will you find out before customers do?' })
  if (s.actions.length && !s.actions.some((a) => a.type === 'prevent')) out.push({ level: 'warn', text: 'No preventive action. Corrective fixes restore service but don’t stop a repeat.' })
  const roots = all.filter((x) => x.mark === 'root')
  if (!roots.length && all.length) out.push({ level: 'info', text: 'Mark the confirmed root cause in the fishbone with ! so it stands out on the diagram.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `${whys.length} whys, ${all.length} factors across ${filled.length} categories, and ${s.actions.length} owned actions.` })
  return out
}

// ---------- Output ----------

const TYPE: Record<ActionType, string> = { correct: 'Corrective', prevent: 'Preventive', detect: 'Detective' }

export function markdown(s: Sheet): string {
  const whys = s.whys.map((w) => w.trim()).filter(Boolean)
  const L = [`# Problem record: ${s.title || 'Untitled'}`, '']
  if (s.ref || s.detected) L.push(`${s.ref ? `Reference: ${s.ref}` : ''}${s.ref && s.detected ? ' · ' : ''}${s.detected ? `Detected: ${s.detected}` : ''}`, '')
  L.push('## Problem statement', '', s.statement || '_Not written yet_', '')
  if (s.impact) L.push('## Impact', '', s.impact, '')
  if (whys.length) { L.push('## 5 Whys', ''); whys.forEach((w, i) => L.push(`${i + 1}. **Why?** ${w}`)); L.push('') }
  const cats = CATEGORIES.filter((c) => items(s.causes[c]).length)
  if (cats.length) {
    L.push('## Contributing factors', '')
    for (const c of cats) { L.push(`**${c}**`, ''); for (const i of items(s.causes[c])) L.push(`- ${i.text}${i.mark === 'root' ? ' **(root cause)**' : i.mark === 'unverified' ? ' _(unverified)_' : ''}`); L.push('') }
  }
  L.push('## Root cause', '', s.rootCause || '_Not agreed yet_', '')
  if (s.actions.length) {
    L.push('## Actions', '', '| Action | Type | Owner | Due |', '|---|---|---|---|')
    for (const a of s.actions) L.push(`| ${a.what} | ${TYPE[a.type]} | ${a.owner || '—'} | ${a.due || '—'} |`)
    L.push('')
  }
  L.push('_Written blamelessly: the aim is to fix systems, not people._', '')
  return L.join('\n')
}

export function csv(s: Sheet): string {
  const q = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)
  return ['Action,Type,Owner,Due,Problem', ...s.actions.map((a) => [a.what, TYPE[a.type], a.owner, a.due, s.ref || s.title].map(q).join(','))].join('\n') + '\n'
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const clip = (t: string, n = 30) => (t.length > n ? `${t.slice(0, n - 1)}…` : t)

/** Fishbone as standalone SVG. Top bones: first three categories, bottom: the rest. */
export function fishbone(s: Sheet, colors = { line: '#5b6577', text: '#1d2330', root: '#c0392b', head: '#1d2330', headText: '#ffffff', muted: '#7d8899' }): string {
  const W = 1040, H = 520, spineY = H / 2, headX = 860
  const P: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="12">`]
  P.push(`<line x1="200" y1="${spineY}" x2="${headX}" y2="${spineY}" stroke="${colors.line}" stroke-width="3"/>`)
  P.push(`<polygon points="${headX},${spineY - 40} ${W - 10},${spineY} ${headX},${spineY + 40}" fill="${colors.head}"/>`)
  const head = clip(s.title || 'Problem', 26)
  P.push(`<text x="${headX + 12}" y="${spineY + 4}" fill="${colors.headText}" font-weight="600" font-size="11">${esc(head)}</text>`)
  CATEGORIES.forEach((c, i) => {
    const top = i < 3
    const col = i % 3
    const x2 = 350 + col * 220, y2 = spineY
    const x1 = x2 - 110, y1 = top ? 40 : H - 40
    P.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${colors.line}" stroke-width="2"/>`)
    P.push(`<text x="${x1 - 4}" y="${top ? y1 - 10 : y1 + 20}" fill="${colors.text}" font-weight="700" font-size="13">${c}</text>`)
    const its = items(s.causes[c]).slice(0, 6)
    its.forEach((it, k) => {
      const t = (k + 1) / (its.length + 1)
      const bx = x1 + (x2 - x1) * t, by = y1 + (y2 - y1) * t
      const fill = it.mark === 'root' ? colors.root : it.mark === 'unverified' ? colors.muted : colors.text
      P.push(`<line x1="${bx - 8}" y1="${by}" x2="${bx}" y2="${by}" stroke="${colors.line}"/>`)
      P.push(`<text x="${bx - 10}" y="${by + 4}" text-anchor="end" fill="${fill}"${it.mark === 'root' ? ' font-weight="700"' : ''}${it.mark === 'unverified' ? ' font-style="italic"' : ''}>${esc(clip(it.text))}</text>`)
    })
  })
  P.push('</svg>')
  return P.join('\n') + '\n'
}
