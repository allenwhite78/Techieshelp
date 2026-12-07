/** Application migration planning: the 7 Rs, move groups and waves. Pure functions. */

export type Strategy = 'retire' | 'retain' | 'rehost' | 'relocate' | 'replatform' | 'refactor' | 'repurchase'
export type Level = 1 | 2 | 3

export type App = {
  name: string
  strategy: Strategy
  criticality: Level // 1 low, 3 business-critical
  complexity: Level // 1 simple, 3 hard
  dependsOn: string // comma-separated app names
  notes: string
}
export type Plan = { title: string; perWave: number; pilot: boolean; apps: App[] }

export const STRATEGIES: Record<Strategy, { label: string; help: string; effort: number; moves: boolean }> = {
  retire: { label: 'Retire', help: 'Switch it off. Nobody needs it, or another system already does the job.', effort: 0.5, moves: false },
  retain: { label: 'Retain', help: 'Leave it where it is for now: recently upgraded, compliance or latency constraints, or not worth moving yet.', effort: 0, moves: false },
  rehost: { label: 'Rehost', help: '“Lift and shift” the VMs as they are (Azure Migrate, AWS Application Migration Service). Fastest; least cloud benefit.', effort: 1, moves: true },
  relocate: { label: 'Relocate', help: 'Move a whole VMware estate as is (Azure VMware Solution, VMware Cloud on AWS, Google Cloud VMware Engine).', effort: 0.8, moves: true },
  replatform: { label: 'Replatform', help: '“Lift and reshape”: small changes to use managed services, such as a managed database or App Service.', effort: 2, moves: true },
  refactor: { label: 'Refactor', help: 'Re-architect for cloud-native services. Most benefit, most effort and risk.', effort: 4, moves: true },
  repurchase: { label: 'Repurchase', help: 'Replace with SaaS. Data migration and process change are the work.', effort: 2, moves: true },
}

/** Questions that suggest a strategy. */
export type Answers = { unused: boolean; saas: boolean; constraint: boolean; vmware: boolean; needsChange: boolean; managedFit: boolean }
export function suggest(a: Answers): { strategy: Strategy; why: string } {
  if (a.unused) return { strategy: 'retire', why: 'It is little used or duplicated, so the cheapest migration is none.' }
  if (a.constraint) return { strategy: 'retain', why: 'A hard constraint (licensing, latency, hardware or compliance) keeps it where it is for now.' }
  if (a.saas) return { strategy: 'repurchase', why: 'A SaaS product does the job, so you stop running it yourself.' }
  if (a.needsChange) return { strategy: 'refactor', why: 'It needs significant change anyway (scale, features or end-of-life code), so build it for the cloud.' }
  if (a.managedFit) return { strategy: 'replatform', why: 'Moving the database or web tier to a managed service cuts operations work for small changes.' }
  if (a.vmware) return { strategy: 'relocate', why: 'It runs on VMware, so a VMware-in-the-cloud service moves it with no changes.' }
  return { strategy: 'rehost', why: 'Nothing calls for change, so lift and shift it and optimise later.' }
}

export const deps = (a: App) => a.dependsOn.split(',').map((d) => d.trim()).filter(Boolean)
const key = (s: string) => s.trim().toLowerCase()

export type Group = { apps: number[]; criticality: number; complexity: number; effort: number }
export type Wave = { n: number; label: string; groups: Group[]; effort: number }

/** Apps linked by dependencies (either direction) that move together. Only apps that move are grouped. */
export function moveGroups(apps: App[]): Group[] {
  const idx = new Map(apps.map((a, i) => [key(a.name), i]))
  const parent = apps.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  apps.forEach((a, i) => {
    if (!STRATEGIES[a.strategy].moves) return
    for (const d of deps(a)) {
      const j = idx.get(key(d))
      if (j !== undefined && STRATEGIES[apps[j].strategy].moves) parent[find(i)] = find(j)
    }
  })
  const map = new Map<number, number[]>()
  apps.forEach((a, i) => {
    if (!STRATEGIES[a.strategy].moves) return
    const r = find(i)
    map.set(r, [...(map.get(r) ?? []), i])
  })
  return [...map.values()].map((ids) => ({
    apps: ids,
    criticality: Math.max(...ids.map((i) => apps[i].criticality)),
    complexity: Math.max(...ids.map((i) => apps[i].complexity)),
    effort: ids.reduce((s, i) => s + STRATEGIES[apps[i].strategy].effort * apps[i].complexity, 0),
  }))
}

/**
 * Waves: an optional pilot of the simplest low-criticality group, then groups in order of
 * criticality and complexity (easy and less critical first), packed up to the apps-per-wave limit.
 * A group bigger than the limit gets a wave of its own.
 */
export function waves(plan: Plan): Wave[] {
  const groups = moveGroups(plan.apps).sort((a, b) => a.criticality - b.criticality || a.complexity - b.complexity || a.apps.length - b.apps.length || a.apps[0] - b.apps[0])
  const out: Wave[] = []
  const limit = Math.max(1, Math.round(plan.perWave))
  if (plan.pilot && groups.length > 1) {
    const i = groups.findIndex((g) => g.criticality === 1 && g.apps.length <= limit) >= 0 ? groups.findIndex((g) => g.criticality === 1 && g.apps.length <= limit) : 0
    const [g] = groups.splice(i, 1)
    out.push({ n: 0, label: 'Pilot', groups: [g], effort: g.effort })
  }
  let cur: Group[] = []
  const flush = () => {
    if (cur.length) out.push({ n: 0, label: '', groups: cur, effort: cur.reduce((s, g) => s + g.effort, 0) })
    cur = []
  }
  for (const g of groups) {
    const size = cur.reduce((s, x) => s + x.apps.length, 0)
    if (cur.length && size + g.apps.length > limit) flush()
    cur.push(g)
  }
  flush()
  return out.map((w, i) => ({ ...w, n: i + 1, label: w.label || `Wave ${plan.pilot && out[0]?.label === 'Pilot' ? i : i + 1}` }))
}

export function checks(apps: App[]): string[] {
  const out: string[] = []
  const names = new Map<string, number>()
  apps.forEach((a) => names.set(key(a.name), (names.get(key(a.name)) ?? 0) + 1))
  for (const [n, c] of names) if (n && c > 1) out.push(`“${n}” is listed ${c} times.`)
  apps.forEach((a, i) => {
    if (!a.name.trim()) out.push(`Application ${i + 1} has no name.`)
    for (const d of deps(a)) {
      const j = apps.findIndex((x) => key(x.name) === key(d))
      if (j < 0) out.push(`${a.name || `Application ${i + 1}`} depends on “${d}”, which isn’t in the list.`)
      else if (a.strategy !== 'retire' && apps[j].strategy === 'retire') out.push(`${a.name} depends on ${apps[j].name}, which is being retired.`)
      else if (STRATEGIES[a.strategy].moves && apps[j].strategy === 'retain') out.push(`${a.name} moves but depends on ${apps[j].name}, which stays: check latency and connectivity between them.`)
    }
  })
  return out
}

export function summary(apps: App[]) {
  const by = Object.fromEntries(Object.keys(STRATEGIES).map((k) => [k, 0])) as Record<Strategy, number>
  for (const a of apps) by[a.strategy]++
  return by
}

const csvCell = (v: string | number) => {
  const s = String(v)
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s
}
export function toCsv(plan: Plan): string {
  const ws = waves(plan)
  const waveOf = new Map<number, string>()
  ws.forEach((w) => w.groups.forEach((g, gi) => g.apps.forEach((i) => waveOf.set(i, `${w.label}|${gi + 1}`))))
  const rows = [['Application', 'Strategy', 'Criticality', 'Complexity', 'Depends on', 'Wave', 'Move group', 'Notes']]
  plan.apps.forEach((a, i) => {
    const [w, g] = (waveOf.get(i) ?? (a.strategy === 'retire' ? 'Retire|' : 'Not moving|')).split('|')
    rows.push([a.name, STRATEGIES[a.strategy].label, String(a.criticality), String(a.complexity), deps(a).join('; '), w, g, a.notes])
  })
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function toMarkdown(plan: Plan): string {
  const ws = waves(plan)
  const s = summary(plan.apps)
  const out = [`# ${plan.title.trim() || 'Migration plan'}`, '', `${plan.apps.length} applications: ${(Object.keys(s) as Strategy[]).filter((k) => s[k]).map((k) => `${s[k]} ${STRATEGIES[k].label.toLowerCase()}`).join(', ')}.`, '']
  for (const w of ws) {
    out.push(`## ${w.label}`, '')
    w.groups.forEach((g) => out.push(`- ${g.apps.map((i) => `${plan.apps[i].name} (${STRATEGIES[plan.apps[i].strategy].label.toLowerCase()})`).join(' + ')}`))
    out.push('')
  }
  const retire = plan.apps.filter((a) => a.strategy === 'retire')
  const retain = plan.apps.filter((a) => a.strategy === 'retain')
  if (retire.length) out.push('## Retire', '', ...retire.map((a) => `- ${a.name}`), '')
  if (retain.length) out.push('## Retain (not moving)', '', ...retain.map((a) => `- ${a.name}`), '')
  return out.join('\n')
}

export const SAMPLE: Plan = {
  title: 'Contoso data centre exit',
  perWave: 4,
  pilot: true,
  apps: [
    { name: 'Intranet', strategy: 'repurchase', criticality: 1, complexity: 1, dependsOn: '', notes: 'Move to SharePoint Online' },
    { name: 'Timesheets', strategy: 'rehost', criticality: 1, complexity: 1, dependsOn: '', notes: '' },
    { name: 'Web shop', strategy: 'replatform', criticality: 3, complexity: 2, dependsOn: 'Orders API', notes: 'App Service + managed SQL' },
    { name: 'Orders API', strategy: 'replatform', criticality: 3, complexity: 2, dependsOn: 'Orders DB', notes: '' },
    { name: 'Orders DB', strategy: 'replatform', criticality: 3, complexity: 3, dependsOn: '', notes: 'SQL Server 2016' },
    { name: 'Warehouse system', strategy: 'retain', criticality: 3, complexity: 3, dependsOn: '', notes: 'Scanner hardware on site' },
    { name: 'Reporting', strategy: 'rehost', criticality: 2, complexity: 2, dependsOn: 'Orders DB, Finance', notes: '' },
    { name: 'Finance', strategy: 'rehost', criticality: 3, complexity: 2, dependsOn: '', notes: 'Month-end freeze' },
    { name: 'Old CRM', strategy: 'retire', criticality: 1, complexity: 1, dependsOn: '', notes: 'Replaced last year' },
    { name: 'File shares', strategy: 'relocate', criticality: 2, complexity: 1, dependsOn: '', notes: 'VMware' },
    { name: 'Print server', strategy: 'rehost', criticality: 2, complexity: 1, dependsOn: '', notes: '' },
    { name: 'HR portal', strategy: 'refactor', criticality: 2, complexity: 3, dependsOn: '', notes: '' },
  ],
}

export const blank = (): App => ({ name: '', strategy: 'rehost', criticality: 2, complexity: 2, dependsOn: '', notes: '' })
