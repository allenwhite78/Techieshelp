import { AVOID, QUESTIONS, ROLES, type Kind, type Level, type Q } from './Interview.data'

export type Custom = { q: string; good: string; kind: Kind }
export type Pack = { role: string; level: Level; picked: string[]; custom: Custom[]; minutes: number; candidate: string; interviewers: string }
export const DEFAULTS: Pack = { role: 'sysadmin', level: 'mid', picked: [], custom: [], minutes: 60, candidate: '', interviewers: '' }

const LEVEL_ORDER: Level[] = ['junior', 'mid', 'senior']
export const MINUTES: Record<Kind, number> = { technical: 6, scenario: 10, behavioural: 7 }

/** Questions for the role at or below the level, closest level first. */
export function bank(role: string, level: Level): Q[] {
  const li = LEVEL_ORDER.indexOf(level)
  return QUESTIONS.filter((q) => q.roles.includes(role) && LEVEL_ORDER.indexOf(q.level) <= li)
    .sort((a, b) => Math.abs(LEVEL_ORDER.indexOf(a.level) - li) - Math.abs(LEVEL_ORDER.indexOf(b.level) - li))
}

/** A balanced default selection that fits the time. */
export function suggest(role: string, level: Level, minutes: number): string[] {
  const pool = bank(role, level)
  const want: Record<Kind, number> = { technical: 0, scenario: 0, behavioural: 0 }
  const out: string[] = []
  let used = 10 // intro and candidate questions
  const kinds: Kind[] = ['scenario', 'technical', 'behavioural']
  for (let round = 0; round < 6; round++) for (const k of kinds) {
    const next = pool.find((q) => q.kind === k && !out.includes(q.id))
    if (next && used + MINUTES[k] <= minutes) { out.push(next.id); used += MINUTES[k]; want[k]++ }
  }
  return out
}

export function selected(p: Pack): (Q | (Custom & { id: string; custom: true }))[] {
  const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))
  return [...p.picked.map((id) => byId[id]).filter(Boolean), ...p.custom.filter((c) => c.q.trim()).map((c, i) => ({ ...c, id: `custom-${i}`, custom: true as const }))]
}

export function timing(p: Pack) {
  const qs = selected(p)
  const total = 10 + qs.reduce((s, q) => s + MINUTES[q.kind], 0)
  const mix = { technical: 0, scenario: 0, behavioural: 0 } as Record<Kind, number>
  for (const q of qs) mix[q.kind]++
  return { total, mix, count: qs.length }
}

export function screen(text: string): string[] {
  return AVOID.filter(([re]) => re.test(text)).map(([, topic]) => topic)
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(p: Pack): Advice[] {
  const out: Advice[] = []
  const t = timing(p)
  if (!t.count) return [{ level: 'info', text: 'Pick questions, or press Suggest a set.' }]
  if (t.total > p.minutes) out.push({ level: 'warn', text: `About ${t.total} minutes of questions for a ${p.minutes}-minute slot. Drop ${Math.ceil((t.total - p.minutes) / 7)} or so, or you’ll rush the last ones and the candidate’s questions.` })
  if (t.total < p.minutes * 0.6) out.push({ level: 'info', text: `Only about ${t.total} minutes planned. Add a question or leave time for follow-ups.` })
  if (!t.mix.behavioural) out.push({ level: 'warn', text: 'No behavioural questions. How someone works with others predicts success as much as technical knowledge.' })
  if (!t.mix.scenario) out.push({ level: 'info', text: 'No scenario questions. “Walk me through…” shows how candidates think, not just what they’ve memorised.' })
  for (const c of p.custom) {
    const hits = screen(c.q)
    if (hits.length) out.push({ level: 'warn', text: `“${c.q.slice(0, 60)}${c.q.length > 60 ? '…' : ''}” touches on ${hits.join(' and ')}. In the UK that risks a discrimination claim under the Equality Act 2010; rephrase around the job’s requirements.` })
    if (c.q.trim() && !c.good.trim()) out.push({ level: 'info', text: `Write what a good answer covers for “${c.q.slice(0, 40)}…”, so every interviewer scores it the same way.` })
  }
  if (!p.interviewers.trim()) out.push({ level: 'info', text: 'Two interviewers who score separately before discussing gives fairer results than one.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `${t.count} questions (${t.mix.technical} technical, ${t.mix.scenario} scenario, ${t.mix.behavioural} behavioural), about ${t.total} minutes.` })
  return out
}

export function pack(p: Pack): string {
  const qs = selected(p)
  const t = timing(p)
  const L = [`# Interview pack: ${ROLES[p.role]} (${p.level})`, '', `Candidate: ${p.candidate || '________'} · Interviewers: ${p.interviewers || '________'} · Date: ________`, '',
    `About ${t.total} minutes. Start with a short welcome and outline (5 minutes) and leave 5 minutes for the candidate’s questions. Ask every candidate the same core questions; follow-ups can vary.`, '',
    'Score each answer 1 to 4: **1** misses most points · **2** some points, needs prompting · **3** covers most points clearly · **4** covers all points with real examples.', '']
  qs.forEach((q, i) => {
    L.push(`## ${i + 1}. ${q.q}`, '', `_${q.kind[0].toUpperCase()}${q.kind.slice(1)}, about ${MINUTES[q.kind]} minutes_`, '', '**A good answer covers:**', '')
    const good = 'custom' in q ? q.good.split(/\n|;/).map((x) => x.trim()).filter(Boolean) : q.good
    for (const g of good) L.push(`- [ ] ${g}`)
    if (!('custom' in q) && q.flags?.length) L.push('', `**Watch for:** ${q.flags.join('; ')}`)
    L.push('', 'Score: 1 · 2 · 3 · 4  Notes:', '', '')
  })
  L.push('## Summary', '', '| Question | Score |', '|---|---|', ...qs.map((q, i) => `| ${i + 1}. ${q.q.slice(0, 60)}${q.q.length > 60 ? '…' : ''} |  |`), '| **Total** |  |', '', 'Recommendation: Hire · Don’t hire · Second interview    Evidence for the decision:', '')
  return L.join('\n')
}

export function scoresheet(p: Pack): string {
  const qs = selected(p)
  const names = p.interviewers.split(/[,;]/).map((x) => x.trim()).filter(Boolean)
  const cols = names.length ? names : ['Interviewer 1', 'Interviewer 2']
  const q = (x: string) => `"${x.replace(/"/g, '""')}"`
  return [['#', 'Question', 'Type', ...cols, 'Agreed'].map((x) => q(String(x))).join(','), ...qs.map((x, i) => [String(i + 1), x.q, x.kind, ...cols.map(() => ''), ''].map(q).join(',')), [q(''), q('Total'), q(''), ...cols.map((_, i) => `=SUM(${String.fromCharCode(68 + i)}2:${String.fromCharCode(68 + i)}${qs.length + 1})`), `=SUM(${String.fromCharCode(68 + cols.length)}2:${String.fromCharCode(68 + cols.length)}${qs.length + 1})`].join(',')].join('\n') + '\n'
}
