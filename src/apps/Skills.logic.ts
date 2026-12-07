/**
 * Skills matrix: people × skills at five levels, giving a heat map, coverage
 * against a target, single points of failure and training priorities.
 */
export const LEVELS = ['None', 'Aware', 'Learning', 'Works alone', 'Expert'] as const
export const LEVEL_HELP = ['No knowledge', 'Knows what it is', 'Can do it with help', 'Can do it alone', 'Can teach it and handle the hard cases']
export type Skill = { name: string; area: string; critical: boolean }
export type Matrix = { team: string; people: string[]; skills: Skill[]; grid: number[][]; target: number } // grid[skill][person]

export const EMPTY: Matrix = { team: '', people: [], skills: [], grid: [], target: 2 }
export const SAMPLE: Matrix = {
  team: 'Infrastructure', target: 2,
  people: ['Asha', 'Ben', 'Chloe', 'Dev', 'Erin'],
  skills: [
    { name: 'Azure networking', area: 'Cloud', critical: true },
    { name: 'Terraform', area: 'Cloud', critical: true },
    { name: 'Entra ID and Conditional Access', area: 'Identity', critical: true },
    { name: 'Intune', area: 'Endpoint', critical: false },
    { name: 'Backup and restore (Veeam)', area: 'Resilience', critical: true },
    { name: 'Firewall (FortiGate)', area: 'Network', critical: true },
    { name: 'PowerShell', area: 'Automation', critical: false },
    { name: 'Linux', area: 'Platform', critical: false },
    { name: 'Incident management', area: 'Process', critical: true },
  ],
  grid: [
    [4, 2, 1, 0, 1],
    [3, 3, 1, 0, 0],
    [1, 4, 2, 1, 0],
    [0, 2, 3, 3, 1],
    [1, 0, 0, 4, 1],
    [0, 1, 4, 0, 0],
    [3, 3, 2, 3, 1],
    [4, 1, 0, 0, 2],
    [3, 3, 3, 2, 1],
  ],
}

export const cell = (m: Matrix, s: number, p: number) => m.grid[s]?.[p] ?? 0

export type SkillRow = { skill: Skill; index: number; capable: number; experts: number; coverage: number; spof: string | null; gap: boolean; avg: number }

export function skillRows(m: Matrix): SkillRow[] {
  return m.skills.map((skill, s) => {
    const levels = m.people.map((_, p) => cell(m, s, p))
    const capable = levels.filter((l) => l >= 3).length
    const experts = levels.filter((l) => l >= 4).length
    const capablePeople = m.people.filter((_, p) => cell(m, s, p) >= 3)
    return { skill, index: s, capable, experts, coverage: Math.min(1, capable / Math.max(1, m.target)), spof: capable === 1 ? capablePeople[0] : null, gap: capable === 0, avg: levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : 0 }
  })
}

export type PersonRow = { name: string; index: number; capable: number; expertIn: string[]; soleCover: string[]; breadth: number }

export function personRows(m: Matrix): PersonRow[] {
  const rows = skillRows(m)
  return m.people.map((name, p) => ({
    name, index: p,
    capable: m.skills.filter((_, s) => cell(m, s, p) >= 3).length,
    expertIn: m.skills.filter((_, s) => cell(m, s, p) >= 4).map((s) => s.name),
    soleCover: rows.filter((r) => r.spof === name).map((r) => r.skill.name),
    breadth: m.skills.length ? m.skills.filter((_, s) => cell(m, s, p) >= 2).length / m.skills.length : 0,
  }))
}

/** For each skill under target, the best people to train next: closest to “works alone”, then least loaded. */
export function training(m: Matrix) {
  const people = personRows(m)
  const out: { skill: string; critical: boolean; need: number; who: { name: string; from: number }[]; mentor: string | null }[] = []
  for (const r of skillRows(m)) {
    const need = Math.max(0, m.target - r.capable)
    if (!need) continue
    const candidates = m.people.map((name, p) => ({ name, from: cell(m, r.index, p), load: people[p].soleCover.length + people[p].capable / 10 }))
      .filter((c) => c.from < 3).sort((a, b) => b.from - a.from || a.load - b.load).slice(0, need)
    const mentor = m.people.filter((_, p) => cell(m, r.index, p) >= 4)[0] ?? m.people.filter((_, p) => cell(m, r.index, p) >= 3)[0] ?? null
    out.push({ skill: r.skill.name, critical: r.skill.critical, need, who: candidates.map(({ name, from }) => ({ name, from })), mentor })
  }
  return out.sort((a, b) => Number(b.critical) - Number(a.critical) || b.need - a.need)
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(m: Matrix): Advice[] {
  const out: Advice[] = []
  if (!m.people.length || !m.skills.length) return [{ level: 'info', text: 'Add people and skills, paste an existing matrix, or load the sample.' }]
  const rows = skillRows(m)
  const gaps = rows.filter((r) => r.gap)
  const critGaps = gaps.filter((r) => r.skill.critical)
  if (critGaps.length) out.push({ level: 'warn', text: `Nobody can work alone on: ${critGaps.map((r) => r.skill.name).join(', ')}. These are critical; arrange support or training now.` })
  const spof = rows.filter((r) => r.spof && r.skill.critical)
  if (spof.length) out.push({ level: 'warn', text: `Single points of failure: ${spof.map((r) => `${r.skill.name} (${r.spof})`).join(', ')}. One resignation or holiday leaves you without cover.` })
  const people = personRows(m)
  const heavy = people.filter((p) => p.soleCover.length >= 2)
  if (heavy.length) out.push({ level: 'warn', text: `${heavy.map((p) => `${p.name} is the only cover for ${p.soleCover.length} skills`).join('; ')}. That person is a key-person risk and probably overloaded.` })
  const narrow = people.filter((p) => p.breadth < 0.3 && m.skills.length >= 5)
  if (narrow.length) out.push({ level: 'info', text: `${narrow.map((p) => p.name).join(', ')} ${narrow.length === 1 ? 'has' : 'have'} working knowledge of under a third of the skills. Pairing and rotation build breadth cheaply.` })
  if (gaps.length > critGaps.length) out.push({ level: 'info', text: `Not critical but uncovered: ${gaps.filter((r) => !r.skill.critical).map((r) => r.skill.name).join(', ')}. Decide whether you need them or rely on a supplier.` })
  if (m.target > m.people.length) out.push({ level: 'warn', text: `A target of ${m.target} people per skill is more than the team size.` })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `Every critical skill has at least ${m.target} people who can work alone.` })
  return out
}

// ---------- Import and export ----------

const splitRow = (l: string, d: string) => l.split(d).map((x) => x.trim().replace(/^"|"$/g, ''))

/** Paste a matrix: header row of people, then one row per skill. Levels 0–4, or words like “expert”. */
export function importMatrix(text: string): { m: Matrix | null; errors: string[] } {
  const rows = text.trim().split(/\r?\n/).filter((l) => l.trim())
  if (rows.length < 2) return { m: null, errors: ['Paste a header row of names and at least one skill row.'] }
  const d = rows[0].includes('\t') ? '\t' : ','
  const head = splitRow(rows[0], d)
  const hasArea = /area|category/i.test(head[1] ?? '')
  const hasCrit = hasArea && /critical/i.test(head[2] ?? '')
  const first = hasArea ? (hasCrit ? 3 : 2) : 1
  const people = head.slice(first).filter(Boolean)
  const errors: string[] = []
  const words: Record<string, number> = { none: 0, aware: 1, learning: 2, works: 3, alone: 3, competent: 3, proficient: 3, expert: 4 }
  const skills: Skill[] = []
  const grid: number[][] = []
  rows.slice(1).forEach((l, i) => {
    const c = splitRow(l, d)
    if (!c[0]) return
    const crit = /\*$|\(critical\)$/i.test(c[0]) || (hasCrit && /^(y|yes|true|1)$/i.test(c[2] ?? ''))
    skills.push({ name: c[0].replace(/\s*(\*|\(critical\))$/i, ''), area: hasArea ? c[1] : '', critical: crit })
    grid.push(people.map((_, p) => {
      const raw = (c[first + p] ?? '').toLowerCase()
      const n = Number(raw)
      if (raw === '') return 0
      if (Number.isInteger(n) && n >= 0 && n <= 4) return n
      const w = Object.keys(words).find((k) => raw.includes(k))
      if (w) return words[w]
      errors.push(`Row ${i + 2}: “${raw}” isn’t a level (0–4 or None/Aware/Learning/Works alone/Expert)`)
      return 0
    }))
  })
  return { m: { team: '', people, skills, grid, target: 2 }, errors: errors.slice(0, 5) }
}

export function csv(m: Matrix): string {
  const q = (x: string) => (/[",]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)
  return [['Skill', 'Area', 'Critical', ...m.people].map(q).join(','), ...m.skills.map((s, i) => [q(s.name), q(s.area), s.critical ? 'yes' : 'no', ...m.people.map((_, p) => String(cell(m, i, p)))].join(','))].join('\n') + '\n'
}

export function markdown(m: Matrix): string {
  const L = [`# Skills matrix${m.team ? `: ${m.team}` : ''}`, '', `Levels: ${LEVELS.map((l, i) => `${i} ${l}`).join(' · ')}. Target: ${m.target} people able to work alone on each skill.`, '',
    `| Skill | ${m.people.join(' | ')} | Can work alone |`, `|---|${m.people.map(() => '---').join('|')}|---|`,
    ...skillRows(m).map((r) => `| ${r.skill.name}${r.skill.critical ? ' ★' : ''} | ${m.people.map((_, p) => cell(m, r.index, p)).join(' | ')} | ${r.capable}${r.capable < m.target ? ' ⚠' : ''} |`), '']
  const t = training(m)
  if (t.length) L.push('## Training priorities', '', ...t.map((x) => `- **${x.skill}**${x.critical ? ' (critical)' : ''}: train ${x.who.map((w) => `${w.name} (from ${LEVELS[w.from]})`).join(' and ') || 'someone new'}${x.mentor ? `, mentored by ${x.mentor}` : ''}`), '')
  return L.join('\n')
}
