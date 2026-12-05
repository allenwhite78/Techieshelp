/** RACI matrices: checks for the classic mistakes, and exports. */

export type Code = '' | 'R' | 'A' | 'C' | 'I' | 'A/R'
export const CODES: Code[] = ['', 'R', 'A', 'A/R', 'C', 'I']
export const CODE_HELP: Record<Exclude<Code, ''>, string> = {
  R: 'Responsible: does the work',
  A: 'Accountable: owns the outcome and signs it off (exactly one per task)',
  'A/R': 'Accountable and Responsible: owns it and does it',
  C: 'Consulted: asked for input before (two-way)',
  I: 'Informed: told afterwards (one-way)',
}

export type Matrix = { title: string; roles: string[]; tasks: { name: string; cells: Code[] }[] }

export const TEMPLATES: Record<string, { label: string; matrix: Matrix }> = {
  change: { label: 'IT change / release', matrix: {
    title: 'Change and release', roles: ['Change Manager', 'Service Owner', 'Engineer', 'Security', 'Service Desk', 'Business Owner'],
    tasks: [
      { name: 'Raise change request', cells: ['I', 'C', 'A/R', '', '', ''] },
      { name: 'Assess risk and impact', cells: ['A', 'R', 'R', 'C', '', 'C'] },
      { name: 'Approve change (CAB)', cells: ['A/R', 'C', 'I', 'C', 'I', 'C'] },
      { name: 'Implement change', cells: ['I', 'A', 'R', '', 'I', ''] },
      { name: 'Post-implementation review', cells: ['A', 'R', 'C', 'C', 'C', 'I'] },
    ] } },
  incident: { label: 'Major incident', matrix: {
    title: 'Major incident', roles: ['Incident Manager', 'Resolver Team', 'Service Desk', 'Comms Lead', 'Service Owner', 'CIO'],
    tasks: [
      { name: 'Declare major incident', cells: ['A/R', 'C', 'C', 'I', 'I', 'I'] },
      { name: 'Diagnose and restore service', cells: ['A', 'R', 'I', '', 'C', ''] },
      { name: 'User and stakeholder updates', cells: ['A', '', 'R', 'R', 'C', 'I'] },
      { name: 'Root cause analysis', cells: ['A', 'R', '', '', 'C', 'I'] },
      { name: 'Problem record and actions', cells: ['C', 'R', '', '', 'A', 'I'] },
    ] } },
  cloud: { label: 'Cloud landing zone', matrix: {
    title: 'Cloud platform', roles: ['Platform Team', 'Security', 'Network', 'App Team', 'FinOps', 'Architecture'],
    tasks: [
      { name: 'Landing zone design', cells: ['R', 'C', 'C', 'I', 'C', 'A'] },
      { name: 'Identity and access policies', cells: ['R', 'A', '', 'I', '', 'C'] },
      { name: 'Network and connectivity', cells: ['C', 'C', 'A/R', 'I', '', 'C'] },
      { name: 'Application deployment', cells: ['C', 'I', '', 'A/R', '', ''] },
      { name: 'Cost budgets and tagging', cells: ['R', '', '', 'C', 'A', 'I'] },
      { name: 'Backup and DR testing', cells: ['A', 'I', 'C', 'R', '', 'C'] },
    ] } },
  joiner: { label: 'Joiners, movers, leavers', matrix: {
    title: 'Joiners, movers and leavers', roles: ['Hiring Manager', 'HR', 'Service Desk', 'Identity Team', 'Facilities'],
    tasks: [
      { name: 'Request new starter', cells: ['A/R', 'C', 'I', '', 'I'] },
      { name: 'Create accounts and licences', cells: ['I', 'C', 'R', 'A', ''] },
      { name: 'Provide device and desk', cells: ['C', '', 'R', '', 'A'] },
      { name: 'Access review on role change', cells: ['A', 'I', '', 'R', ''] },
      { name: 'Leaver: disable and recover kit', cells: ['C', 'A', 'R', 'R', 'R'] },
    ] } },
}

export type Issue = { level: 'error' | 'warn'; task?: number; role?: number; msg: string }

export function check(m: Matrix): Issue[] {
  const out: Issue[] = []
  m.tasks.forEach((t, ti) => {
    const accountable = t.cells.filter((c) => c === 'A' || c === 'A/R').length
    const responsible = t.cells.filter((c) => c === 'R' || c === 'A/R').length
    const consulted = t.cells.filter((c) => c === 'C').length
    if (!t.name.trim()) out.push({ level: 'error', task: ti, msg: `Task ${ti + 1} has no name.` })
    if (accountable === 0) out.push({ level: 'error', task: ti, msg: `“${t.name}” has nobody Accountable.` })
    if (accountable > 1) out.push({ level: 'error', task: ti, msg: `“${t.name}” has ${accountable} Accountable roles: there should be exactly one.` })
    if (responsible === 0) out.push({ level: 'error', task: ti, msg: `“${t.name}” has nobody Responsible for doing it.` })
    if (responsible > 3) out.push({ level: 'warn', task: ti, msg: `“${t.name}” has ${responsible} Responsible roles: split the task or the work may fall between them.` })
    if (consulted > 3) out.push({ level: 'warn', task: ti, msg: `“${t.name}” consults ${consulted} roles: that slows decisions down. Could some be Informed?` })
  })
  m.roles.forEach((r, ri) => {
    const col = m.tasks.map((t) => t.cells[ri] ?? '')
    if (!r.trim()) out.push({ level: 'error', role: ri, msg: `Role ${ri + 1} has no name.` })
    if (m.tasks.length && col.every((c) => !c)) out.push({ level: 'warn', role: ri, msg: `“${r}” isn’t involved in anything: remove the role or give it a part.` })
    const a = col.filter((c) => c === 'A' || c === 'A/R').length
    if (m.tasks.length >= 4 && a / m.tasks.length > 0.6) out.push({ level: 'warn', role: ri, msg: `“${r}” is Accountable for ${a} of ${m.tasks.length} tasks: a likely bottleneck. Can some accountability be delegated?` })
    if (m.tasks.length >= 3 && col.every((c) => c === 'I' || c === '') && col.some((c) => c === 'I')) out.push({ level: 'warn', role: ri, msg: `“${r}” is only ever Informed: a report or distribution list may be enough.` })
  })
  const names = m.roles.map((r) => r.trim().toLowerCase())
  names.forEach((n, i) => { if (n && names.indexOf(n) !== i) out.push({ level: 'error', role: i, msg: `Two roles are called “${m.roles[i]}”.` }) })
  return out
}

const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
export const toCsv = (m: Matrix) => [['Task', ...m.roles].map(esc).join(','), ...m.tasks.map((t) => [t.name, ...m.roles.map((_, i) => t.cells[i] ?? '')].map(esc).join(','))].join('\n')
export function toMarkdown(m: Matrix): string {
  const pipe = (s: string) => s.replace(/\|/g, '\\|')
  return [
    m.title ? `## ${m.title}\n` : '',
    `| Task | ${m.roles.map(pipe).join(' | ')} |`,
    `|---|${m.roles.map(() => ':---:').join('|')}|`,
    ...m.tasks.map((t) => `| ${pipe(t.name)} | ${m.roles.map((_, i) => t.cells[i] || ' ').join(' | ')} |`),
    '',
    '**R** Responsible · **A** Accountable · **C** Consulted · **I** Informed',
  ].filter((x, i) => i > 0 || x).join('\n')
}

/** Rows and columns stay aligned when roles or tasks are added or removed. */
export const addRole = (m: Matrix, name: string): Matrix => ({ ...m, roles: [...m.roles, name], tasks: m.tasks.map((t) => ({ ...t, cells: [...t.cells, ''] })) })
export const removeRole = (m: Matrix, i: number): Matrix => ({ ...m, roles: m.roles.filter((_, j) => j !== i), tasks: m.tasks.map((t) => ({ ...t, cells: t.cells.filter((_, j) => j !== i) })) })
export const addTask = (m: Matrix, name: string): Matrix => ({ ...m, tasks: [...m.tasks, { name, cells: m.roles.map(() => '' as Code) }] })
export const nextCode = (c: Code): Code => CODES[(CODES.indexOf(c) + 1) % CODES.length]
