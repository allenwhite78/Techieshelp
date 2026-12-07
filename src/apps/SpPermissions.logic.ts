/** SharePoint Online permission planning: sites, libraries, folders, inheritance, checks and PnP PowerShell. */

export type SiteType = 'team' | 'communication' | 'team-nogroup'
export type Class = 'public' | 'internal' | 'confidential' | 'highly'
export type Sharing = 'anyone' | 'new-existing' | 'existing' | 'internal'
export type Level = 'Full Control' | 'Design' | 'Edit' | 'Contribute' | 'Read' | 'Restricted View'

export type Grant = { who: string; level: Level }
export type Folder = { path: string; inherit: boolean; grants: Grant[] }
export type Library = { name: string; inherit: boolean; grants: Grant[]; folders: Folder[] }
export type Site = { title: string; url: string; type: SiteType; cls: Class; sharing: Sharing; owners: string; members: string; visitors: string; libraries: Library[] }
export type Plan = { tenant: string; domain: string; sites: Site[] }

export const LEVELS: Level[] = ['Full Control', 'Design', 'Edit', 'Contribute', 'Read', 'Restricted View']
export const LEVEL_HELP: Record<Level, string> = {
  'Full Control': 'Everything, including managing permissions and the site. Owners only.',
  Design: 'Edit plus changing pages, lists and the site’s look. Rarely needed.',
  Edit: 'Add, edit and delete items and documents, and create and delete lists and libraries.',
  Contribute: 'Add, edit and delete items and documents, but not create or delete libraries. Safer than Edit for most users.',
  Read: 'View and download.',
  'Restricted View': 'View in the browser only; no download (for Office files and PDFs).',
}
const RANK: Record<Level, number> = { 'Full Control': 6, Design: 5, Edit: 4, Contribute: 3, Read: 2, 'Restricted View': 1 }
export const TYPE_LABEL: Record<SiteType, string> = { team: 'Team site (Microsoft 365 group)', communication: 'Communication site', 'team-nogroup': 'Team site without a group' }
export const CLASS_LABEL: Record<Class, string> = { public: 'Public', internal: 'Internal', confidential: 'Confidential', highly: 'Highly confidential' }
export const SHARING_LABEL: Record<Sharing, string> = { anyone: 'Anyone (links without sign-in)', 'new-existing': 'New and existing guests', existing: 'Existing guests only', internal: 'Only people in your organisation' }
export const SHARING_PNP: Record<Sharing, string> = { anyone: 'ExternalUserAndGuestSharing', 'new-existing': 'ExternalUserSharingOnly', existing: 'ExistingExternalUserSharingOnly', internal: 'Disabled' }
/** The most permissive sharing each classification should allow. */
const MAX_SHARING: Record<Class, Sharing> = { public: 'anyone', internal: 'new-existing', confidential: 'existing', highly: 'internal' }
const SHARE_RANK: Record<Sharing, number> = { internal: 0, existing: 1, 'new-existing': 2, anyone: 3 }

export type Kind = 'owners' | 'members' | 'visitors' | 'eeeu' | 'everyone' | 'user' | 'guest' | 'group'
export const EEEU = 'Everyone except external users'
export function kindOf(who: string, domain: string): Kind {
  const w = who.trim().toLowerCase()
  if (w === 'owners') return 'owners'
  if (w === 'members') return 'members'
  if (w === 'visitors') return 'visitors'
  if (w === EEEU.toLowerCase()) return 'eeeu'
  if (w === 'everyone') return 'everyone'
  if (w.includes('@')) return w.includes('#ext#') || (domain && !w.endsWith(`@${domain.toLowerCase()}`) && !w.endsWith(`.${domain.toLowerCase()}`)) ? 'guest' : 'user'
  return 'group'
}
export const list = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)

/** Site-level grants from the default site groups. */
export function siteGrants(site: Site): Grant[] {
  const g: Grant[] = [{ who: 'Owners', level: 'Full Control' }, { who: 'Members', level: 'Edit' }]
  if (site.type !== 'team' || list(site.visitors).length) g.push({ who: 'Visitors', level: 'Read' })
  return g
}

export type Scope = { key: string; label: string; depth: number; unique: boolean; grants: Grant[] }
/** Every securable in a site with its effective grants (inherited or unique). */
export function scopes(site: Site): Scope[] {
  const base = siteGrants(site)
  const out: Scope[] = [{ key: 'site', label: site.title || 'Site', depth: 0, unique: true, grants: base }]
  site.libraries.forEach((lib, li) => {
    const lg = lib.inherit ? base : lib.grants
    out.push({ key: `l${li}`, label: lib.name || `Library ${li + 1}`, depth: 1, unique: !lib.inherit, grants: lg })
    const sorted = lib.folders.map((f, fi) => ({ f, fi })).sort((a, b) => a.f.path.localeCompare(b.f.path))
    for (const { f, fi } of sorted) {
      // A folder inherits from its nearest parent folder with unique permissions, else the library.
      const parent = sorted.filter(({ f: p }) => p !== f && f.path.toLowerCase().startsWith(`${p.path.toLowerCase().replace(/\/$/, '')}/`) && !p.inherit).pop()
      const fg = f.inherit ? (parent ? parent.f.grants : lg) : f.grants
      out.push({ key: `l${li}f${fi}`, label: `${lib.name}/${f.path}`, depth: 2 + (f.path.split('/').length - 1), unique: !f.inherit, grants: fg })
    }
  })
  return out
}

/** Principals × scopes → highest level. */
export function matrix(site: Site, domain: string) {
  const sc = scopes(site)
  const people = [...new Set(sc.flatMap((s) => s.grants.map((g) => g.who)))]
  const order: Kind[] = ['owners', 'members', 'visitors', 'group', 'user', 'guest', 'eeeu', 'everyone']
  people.sort((a, b) => order.indexOf(kindOf(a, domain)) - order.indexOf(kindOf(b, domain)) || a.localeCompare(b))
  return { scopes: sc, people, cell: (who: string, s: Scope) => s.grants.filter((g) => g.who === who).sort((a, b) => RANK[b.level] - RANK[a.level])[0]?.level ?? '' }
}

export type Finding = { level: 'risk' | 'warn' | 'info'; site: string; where: string; msg: string }
export function checks(plan: Plan): Finding[] {
  const f: Finding[] = []
  const urls = new Map<string, number>()
  for (const s of plan.sites) urls.set(s.url.toLowerCase(), (urls.get(s.url.toLowerCase()) ?? 0) + 1)
  for (const s of plan.sites) {
    const site = s.title || s.url || 'Site'
    const add = (level: Finding['level'], where: string, msg: string) => f.push({ level, site, where, msg })
    if (!/^[a-z0-9-]{1,}$/i.test(s.url)) add('risk', 'Site', `The URL name “${s.url}” should contain only letters, digits and hyphens.`)
    if ((urls.get(s.url.toLowerCase()) ?? 0) > 1) add('risk', 'Site', `Another site already uses /sites/${s.url}.`)
    const owners = list(s.owners)
    if (owners.length < 2) add('warn', 'Owners', 'Fewer than two owners: if the owner leaves, nobody can manage access.')
    if (owners.length > 5) add('info', 'Owners', `${owners.length} owners: more than a handful makes it hard to know who manages access.`)
    for (const [field, label] of [['owners', 'Owners'], ['members', 'Members'], ['visitors', 'Visitors']] as const) {
      for (const who of list(s[field])) {
        const k = kindOf(who, plan.domain)
        if ((k === 'eeeu' || k === 'everyone') && field !== 'visitors') add('risk', label, `“${who}” is in ${label.toLowerCase()}: everyone in the organisation can ${field === 'owners' ? 'manage' : 'edit'} this site.`)
        if (k === 'guest' && field === 'owners') add('risk', label, `Guest ${who} is an owner and can manage access to the site.`)
        if (k === 'guest' && SHARE_RANK[s.sharing] < 1) add('warn', label, `${who} looks external, but external sharing is off for this site.`)
      }
    }
    if (SHARE_RANK[s.sharing] > SHARE_RANK[MAX_SHARING[s.cls]]) add('risk', 'Sharing', `${CLASS_LABEL[s.cls]} sites shouldn’t allow “${SHARING_LABEL[s.sharing]}”. Use “${SHARING_LABEL[MAX_SHARING[s.cls]]}” or stricter.`)
    if (s.type === 'team' && list(s.visitors).length) add('info', 'Visitors', 'Visitors on a group-connected team site are SharePoint-only: they don’t appear in Teams or the group.')
    const sc = scopes(s)
    const unique = sc.filter((x) => x.depth > 0 && x.unique)
    if (unique.length > 5) add('warn', 'Inheritance', `${unique.length} libraries and folders have unique permissions; that gets hard to manage. Consider separate sites.`)
    for (const x of sc) {
      if (x.depth === 0) continue
      const where = x.label
      if (x.unique && !x.grants.some((g) => g.who === 'Owners' && RANK[g.level] >= RANK['Full Control'])) add('warn', where, 'Unique permissions without Owners: Full Control. Owners won’t be able to manage it.')
      if (x.unique && x.depth >= 2) add('warn', where, 'Folder-level permissions are easy to lose track of and break when files are moved. Prefer a separate library or site.')
      if (x.unique && x.depth >= 3) add('risk', where, 'Unique permissions on a nested folder: very hard to audit.')
      if (x.unique && x.depth === 1 && s.type === 'team') add('info', where, 'Unique permissions in a Teams-connected site: a private or shared channel may suit better, as it keeps access visible in Teams.')
      if (x.unique) {
        const inherited = x.depth === 1 ? siteGrants(s) : sc.find((p) => p.depth === x.depth - 1)?.grants ?? []
        const same = inherited.length === x.grants.length && inherited.every((g) => x.grants.some((h) => h.who === g.who && h.level === g.level))
        if (same) add('info', where, 'Unique permissions identical to the parent: inheritance can be restored.')
      }
      if (!x.unique) continue
      for (const g of x.grants) {
        const k = kindOf(g.who, plan.domain)
        if (!g.who.trim()) add('warn', where, 'A grant has no person or group.')
        if (k === 'eeeu' || k === 'everyone') add(s.cls === 'confidential' || s.cls === 'highly' ? 'risk' : 'warn', where, `“${g.who}” has ${g.level}: everyone in the organisation can reach it${s.cls === 'confidential' || s.cls === 'highly' ? ' on a ' + CLASS_LABEL[s.cls].toLowerCase() + ' site' : ''}, including through search and Copilot.`)
        if (k === 'user') add('warn', where, `${g.who} is granted directly. Use a group, so access survives role changes and can be reviewed.`)
        if (k === 'guest' && (s.cls === 'highly' || SHARE_RANK[s.sharing] === 0)) add('risk', where, `Guest ${g.who} has access, but ${s.cls === 'highly' ? 'the site is highly confidential' : 'external sharing is off'}.`)
        if (g.level === 'Full Control' && k !== 'owners') add('warn', where, `${g.who} has Full Control: they can change permissions. Give Edit or Contribute instead.`)
        if (g.level === 'Design') add('info', where, `${g.who} has Design, which also allows changing the site structure.`)
        if (k === 'visitors' && RANK[g.level] > RANK.Read) add('warn', where, `Visitors have ${g.level}; visitors are meant to read.`)
      }
    }
  }
  const order = { risk: 0, warn: 1, info: 2 }
  return f.sort((a, b) => order[a.level] - order[b.level])
}

const ps = (s: string) => `'${s.replace(/'/g, "''")}'`
/** Library URL: the default Documents library lives at Shared Documents; others use the name without spaces. */
export const libUrl = (name: string) => (name.trim().toLowerCase() === 'documents' ? 'Shared Documents' : name.replace(/[^A-Za-z0-9-]/g, '') || 'Library')
const GROUP_VAR: Record<string, string> = { owners: '$owners.Title', members: '$members.Title', visitors: '$visitors.Title' }

function grantLine(cmd: string, target: string, g: Grant, domain: string): string {
  const k = kindOf(g.who, domain)
  if (k === 'owners' || k === 'members' || k === 'visitors') return `${cmd} ${target} -Group ${GROUP_VAR[k]} -AddRole ${ps(g.level)}`
  if (k === 'eeeu') return `${cmd} ${target} -User "c:0-.f|rolemanager|spo-grid-all-users/$tenantId" -AddRole ${ps(g.level)}  # Everyone except external users: think twice`
  if (k === 'everyone') return `${cmd} ${target} -User 'c:0(.s|true' -AddRole ${ps(g.level)}  # Everyone, including guests: think twice`
  if (k === 'group') return `${cmd} ${target} -User "c:0t.c|tenant|$((Get-PnPEntraIDGroup -Identity ${ps(g.who)}).Id)" -AddRole ${ps(g.level)}`
  return `${cmd} ${target} -User ${ps(g.who)} -AddRole ${ps(g.level)}`
}

/** PnP PowerShell that creates the sites, sets sharing, adds people and applies the library and folder permissions. */
export function pnpScript(plan: Plan, create: boolean): string {
  const t = plan.tenant.trim() || 'contoso'
  const L = [
    '# SharePoint permission plan, applied with PnP PowerShell (PnP.PowerShell 2.x or later).',
    '# Since September 2024 PnP needs your own Entra app registration: Register-PnPEntraIDAppForInteractiveLogin.',
    '$clientId = "<your PnP app registration client ID>"',
    `$admin = "https://${t}-admin.sharepoint.com"`,
    `$root = "https://${t}.sharepoint.com"`,
  ]
  if (plan.sites.some((s) => s.libraries.some((l) => [...l.grants, ...l.folders.flatMap((f) => f.grants)].some((g) => kindOf(g.who, plan.domain) === 'eeeu')))) L.push('$tenantId = "<your tenant ID>"')
  L.push('')
  for (const s of plan.sites) {
    const url = `"$root/sites/${s.url}"`
    L.push(`# ── ${s.title} (${TYPE_LABEL[s.type]}, ${CLASS_LABEL[s.cls]}) ──`, 'Connect-PnPOnline -Url $admin -ClientId $clientId -Interactive')
    if (create) {
      if (s.type === 'team') L.push(`$site = New-PnPSite -Type TeamSite -Title ${ps(s.title)} -Alias ${ps(s.url)} -IsPublic:$false -Wait`)
      else if (s.type === 'communication') L.push(`$site = New-PnPSite -Type CommunicationSite -Title ${ps(s.title)} -Url ${url} -Wait`)
      else L.push(`$site = New-PnPSite -Type TeamSiteWithoutMicrosoft365Group -Title ${ps(s.title)} -Url ${url} -Wait`)
    }
    L.push(`Set-PnPTenantSite -Identity ${url} -SharingCapability ${SHARING_PNP[s.sharing]}${s.sharing !== 'internal' ? ' -DefaultSharingLinkType Direct' : ''}`)
    L.push(`Connect-PnPOnline -Url ${url} -ClientId $clientId -Interactive`)
    L.push('$owners = Get-PnPGroup -AssociatedOwnerGroup', '$members = Get-PnPGroup -AssociatedMemberGroup', '$visitors = Get-PnPGroup -AssociatedVisitorGroup')
    if (s.type === 'team') {
      L.push('$group = (Get-PnPSite -Includes GroupId).GroupId')
      if (list(s.owners).length) L.push(`Add-PnPMicrosoft365GroupOwner -Identity $group -Users ${list(s.owners).filter((x) => x.includes('@')).map(ps).join(', ') || "'owner@contoso.com'"}`)
      if (list(s.members).filter((x) => x.includes('@')).length) L.push(`Add-PnPMicrosoft365GroupMember -Identity $group -Users ${list(s.members).filter((x) => x.includes('@')).map(ps).join(', ')}`)
      const nonUsers = [...list(s.owners), ...list(s.members)].filter((x) => !x.includes('@'))
      if (nonUsers.length) L.push(`# Microsoft 365 group membership takes people, not groups: add members of ${nonUsers.join(', ')} individually or with dynamic membership.`)
    } else {
      for (const [field, v] of [['owners', '$owners'], ['members', '$members']] as const) for (const who of list(s[field])) L.push(memberLine(v, who, plan.domain))
    }
    for (const who of list(s.visitors)) L.push(memberLine('$visitors', who, plan.domain))
    for (const lib of s.libraries) {
      const id = ps(lib.name)
      L.push('', `# Library: ${lib.name}`)
      L.push(`if (-not (Get-PnPList -Identity ${id} -ErrorAction SilentlyContinue)) { New-PnPList -Title ${id} -Url ${ps(libUrl(lib.name))} -Template DocumentLibrary -OnQuickLaunch | Out-Null }`)
      if (!lib.inherit) {
        L.push(`Set-PnPList -Identity ${id} -BreakRoleInheritance -CopyRoleAssignments:$false -ClearSubscopes`)
        for (const g of lib.grants) if (g.who.trim()) L.push(grantLine('Set-PnPListPermission -Identity', id, g, plan.domain))
      }
      for (const fo of lib.folders) {
        const path = ps(`${libUrl(lib.name)}/${fo.path}`)
        L.push(`Resolve-PnPFolder -SiteRelativePath ${path} | Out-Null`)
        if (fo.inherit) continue
        fo.grants.filter((g) => g.who.trim()).forEach((g, i) => L.push(grantLine('Set-PnPFolderPermission -List ' + id + ' -Identity', path, g, plan.domain) + (i === 0 ? ' -ClearExisting' : '')))
      }
    }
    L.push('')
  }
  L.push('# Review afterwards: Get-PnPListPermissions, or the site’s Site permissions page and the SharePoint Advanced Management data access governance reports.')
  return L.join('\n') + '\n'
}

function memberLine(groupVar: string, who: string, domain: string): string {
  const k = kindOf(who, domain)
  if (k === 'eeeu') return `Add-PnPGroupMember -Group ${groupVar}.Title -LoginName "c:0-.f|rolemanager|spo-grid-all-users/$tenantId"  # Everyone except external users`
  if (k === 'group') return `Add-PnPGroupMember -Group ${groupVar}.Title -LoginName "c:0t.c|tenant|$((Get-PnPEntraIDGroup -Identity ${ps(who)}).Id)"`
  return `Add-PnPGroupMember -Group ${groupVar}.Title -LoginName ${ps(who)}`
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) || /^[=+\-@]/.test(v) ? `"${(/^[=+\-@]/.test(v) ? "'" : '') + v.replace(/"/g, '""')}"` : v)
export function matrixCsv(plan: Plan): string {
  const rows = [['Site', 'Location', 'Inheritance', 'Person or group', 'Type', 'Permission']]
  for (const s of plan.sites) for (const sc of scopes(s)) for (const g of sc.grants) rows.push([s.title, sc.label, sc.depth === 0 ? 'Site' : sc.unique ? 'Unique' : 'Inherited', g.who, kindOf(g.who, plan.domain), g.level])
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function planMarkdown(plan: Plan): string {
  const out = ['# SharePoint permissions plan', '']
  for (const s of plan.sites) {
    out.push(`## ${s.title}`, '', `- URL: /sites/${s.url}`, `- Type: ${TYPE_LABEL[s.type]}`, `- Classification: ${CLASS_LABEL[s.cls]}`, `- External sharing: ${SHARING_LABEL[s.sharing]}`, `- Owners: ${list(s.owners).join(', ') || '(none)'}`, `- Members: ${list(s.members).join(', ') || '(none)'}`, `- Visitors: ${list(s.visitors).join(', ') || '(none)'}`, '')
    const m = matrix(s, plan.domain)
    out.push(`| Person or group | ${m.scopes.map((x) => `${x.label}${x.depth > 0 && x.unique ? ' 🔒' : ''}`).join(' | ')} |`, `| --- | ${m.scopes.map(() => '---').join(' | ')} |`)
    for (const p of m.people) out.push(`| ${p} | ${m.scopes.map((x) => m.cell(p, x) || '–').join(' | ')} |`)
    out.push('', '🔒 = unique permissions (inheritance broken)', '')
  }
  const fs = checks(plan)
  if (fs.length) out.push('## Findings', '', ...fs.map((x) => `- **${x.level === 'risk' ? 'Risk' : x.level === 'warn' ? 'Check' : 'Note'}** · ${x.site} · ${x.where}: ${x.msg}`))
  return out.join('\n') + '\n'
}

export const TEMPLATES: Record<string, { label: string; site: Site }> = {
  department: { label: 'Department site', site: { title: 'Finance', url: 'finance', type: 'team', cls: 'confidential', sharing: 'internal', owners: 'finance.lead@contoso.com, finance.deputy@contoso.com', members: 'Finance Team', visitors: '', libraries: [
    { name: 'Documents', inherit: true, grants: [], folders: [] },
    { name: 'Management', inherit: false, grants: [{ who: 'Owners', level: 'Full Control' }, { who: 'Finance Managers', level: 'Edit' }], folders: [] },
    { name: 'Templates', inherit: false, grants: [{ who: 'Owners', level: 'Full Control' }, { who: 'Members', level: 'Read' }, { who: EEEU, level: 'Read' }], folders: [] },
  ] } },
  project: { label: 'Project with an external partner', site: { title: 'Project Phoenix', url: 'project-phoenix', type: 'team', cls: 'internal', sharing: 'existing', owners: 'pm@contoso.com, sponsor@contoso.com', members: 'dev1@contoso.com, dev2@contoso.com', visitors: '', libraries: [
    { name: 'Documents', inherit: true, grants: [], folders: [] },
    { name: 'Partner exchange', inherit: false, grants: [{ who: 'Owners', level: 'Full Control' }, { who: 'Members', level: 'Edit' }, { who: 'alex@fabrikam.example', level: 'Contribute' }], folders: [] },
  ] } },
  intranet: { label: 'Intranet (communication site)', site: { title: 'Contoso Intranet', url: 'intranet', type: 'communication', cls: 'internal', sharing: 'internal', owners: 'comms.lead@contoso.com, it.admin@contoso.com', members: 'Intranet Authors', visitors: EEEU, libraries: [
    { name: 'Documents', inherit: true, grants: [], folders: [] },
    { name: 'Policies', inherit: false, grants: [{ who: 'Owners', level: 'Full Control' }, { who: 'Policy Owners', level: 'Contribute' }, { who: 'Visitors', level: 'Read' }], folders: [] },
  ] } },
  hr: { label: 'HR confidential', site: { title: 'HR Confidential', url: 'hr-confidential', type: 'team-nogroup', cls: 'highly', sharing: 'internal', owners: 'hr.director@contoso.com, hr.ops@contoso.com', members: 'HR Team', visitors: '', libraries: [
    { name: 'Policies and templates', inherit: true, grants: [], folders: [] },
    { name: 'Employee relations', inherit: false, grants: [{ who: 'Owners', level: 'Full Control' }, { who: 'HR Business Partners', level: 'Edit' }], folders: [
      { path: 'Cases 2027', inherit: true, grants: [] },
      { path: 'Cases 2027/Board level', inherit: false, grants: [{ who: 'Owners', level: 'Full Control' }, { who: 'hr.director@contoso.com', level: 'Edit' }] },
    ] },
  ] } },
}

export const SAMPLE: Plan = { tenant: 'contoso', domain: 'contoso.com', sites: [TEMPLATES.department.site, TEMPLATES.project.site, TEMPLATES.hr.site] }
export const blankSite = (n: number): Site => ({ title: `New site ${n}`, url: `new-site-${n}`, type: 'team', cls: 'internal', sharing: 'existing', owners: '', members: '', visitors: '', libraries: [{ name: 'Documents', inherit: true, grants: [], folders: [] }] })
