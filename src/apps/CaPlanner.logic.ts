/**
 * Conditional Access planner: a library of policy templates plus a builder for any policy,
 * compiled to Microsoft Graph JSON and a PowerShell script that creates named locations and policies.
 *
 * Policies are edited as a friendly Spec and compiled to the Graph schema. Names of users, groups,
 * named locations, terms of use and service principals become {{kind:name}} placeholders that the
 * script resolves to IDs in your tenant. GUIDs are kept as they are, so exported policies import cleanly.
 */
import {
  ADMIN_ROLE_IDS, APP_KEYWORDS, CLIENT_APPS, COUNTRY_RE, GRANTS, GUEST_TYPES, MFA_STRENGTH, PHISHING_RESISTANT, PLATFORMS, STRENGTHS, USER_ACTIONS,
  appName, roleName,
} from './CaPlanner.data'
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'

/** Official sources for the figures (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Microsoft Entra built-in roles (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/permissions-reference' },
]

// ---------------------------------------------------------------- types

export type Licence = 'none' | 'p1' | 'p2'
export type PolicyState = 'enabledForReportingButNotEnforced' | 'enabled' | 'disabled'
export type Need = 'P1' | 'P2' | 'WID' | 'MDCA' | 'IRM' | 'Intune' | 'Beta'
export const NEED_LABEL: Record<Need, string> = {
  P1: 'Entra ID P1', P2: 'Entra ID P2', WID: 'Workload Identities Premium', MDCA: 'Defender for Cloud Apps',
  IRM: 'Purview Insider Risk Management', Intune: 'Intune', Beta: 'Graph beta API',
}

export type Spec = {
  name: string
  state: '' | PolicyState // '' = use the default for the set
  users: {
    include: 'all' | 'none' | 'select'
    includeUsers: string // UPNs or object IDs, one per line
    includeGroups: string // group names or IDs
    includeRoles: string[]
    includeGuests: string[] // guest types
    includeGuestTenants: string // tenant IDs; empty = all external tenants
    excludeUsers: string
    excludeGroups: string
    excludeRoles: string[]
    excludeGuests: string[]
    excludeGuestTenants: string
    excludeBreakGlass: boolean
  }
  workload: { on: boolean; include: 'all' | 'select'; includeSps: string; excludeSps: string }
  target: {
    kind: 'apps' | 'actions' | 'context'
    apps: 'all' | 'Office365' | 'MicrosoftAdminPortals' | 'none' | 'select'
    includeApps: string[] // app IDs
    otherApps: string // more app IDs, one per line
    excludeApps: string[]
    otherExcludeApps: string
    action: string
    contexts: string // c1, c2…
  }
  userRisk: string[]
  signInRisk: string[]
  spRisk: string[]
  insiderRisk: string[]
  platforms: { include: string[]; exclude: string[] }
  locations: { include: 'any' | 'All' | 'AllTrusted' | 'select'; includeNames: string; excludeTrusted: boolean; excludeNames: string }
  clientApps: string[] // empty = all
  deviceFilter: { mode: '' | 'include' | 'exclude'; rule: string }
  authFlows: string[]
  grant: { mode: 'none' | 'block' | 'grant'; operator: 'OR' | 'AND'; controls: string[]; strength: string; terms: string }
  session: {
    appRestrictions: boolean
    mdca: '' | 'monitorOnly' | 'blockDownloads' | 'mcasConfigured'
    sif: '' | 'hours' | 'days' | 'everyTime'
    sifValue: string
    sifAuth: 'primaryAndSecondaryAuthentication' | 'secondaryAuthentication'
    persistent: '' | 'always' | 'never'
    cae: '' | 'strictLocation' | 'disabled'
    disableResilience: boolean
    tokenProtection: boolean
  }
}

export const emptySpec = (name = 'New-Policy'): Spec => ({
  name, state: '',
  users: { include: 'all', includeUsers: '', includeGroups: '', includeRoles: [], includeGuests: [], includeGuestTenants: '', excludeUsers: '', excludeGroups: '', excludeRoles: [], excludeGuests: [], excludeGuestTenants: '', excludeBreakGlass: true },
  workload: { on: false, include: 'all', includeSps: '', excludeSps: '' },
  target: { kind: 'apps', apps: 'all', includeApps: [], otherApps: '', excludeApps: [], otherExcludeApps: '', action: 'urn:user:registersecurityinfo', contexts: '' },
  userRisk: [], signInRisk: [], spRisk: [], insiderRisk: [],
  platforms: { include: [], exclude: [] },
  locations: { include: 'any', includeNames: '', excludeTrusted: false, excludeNames: '' },
  clientApps: [],
  deviceFilter: { mode: '', rule: '' },
  authFlows: [],
  grant: { mode: 'grant', operator: 'OR', controls: ['mfa'], strength: '', terms: '' },
  session: { appRestrictions: false, mdca: '', sif: '', sifValue: '', sifAuth: 'primaryAndSecondaryAuthentication', persistent: '', cae: '', disableResilience: false, tokenProtection: false },
})

/** Merge a partial spec into the defaults (nested one level). */
export function spec(name: string, p: DeepPartial<Spec>): Spec {
  const b = emptySpec(name)
  const out = { ...b } as Record<string, unknown>
  for (const [k, v] of Object.entries(p)) {
    const base = (b as Record<string, unknown>)[k]
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base && typeof base === 'object' && !Array.isArray(base) ? { ...(base as object), ...(v as object) } : v
  }
  return out as Spec
}
type DeepPartial<T> = { [K in keyof T]?: T[K] extends (infer _U)[] ? T[K] : T[K] extends object ? Partial<T[K]> : T[K] }

export type NamedLocation = {
  name: string
  kind: 'ip' | 'country'
  trusted: boolean
  ranges: string // CIDRs, one per line
  countries: string // two-letter codes
  unknown: boolean // include unknown countries / regions
  gps: boolean // look up country by Authenticator GPS instead of IP
}
export const emptyLocation = (): NamedLocation => ({ name: 'Head office', kind: 'ip', trusted: true, ranges: '', countries: '', unknown: false, gps: false })

export type Settings = { licence: Licence; wid: boolean; mdca: boolean; irm: boolean; intune: boolean; prefix: string; breakGlass: string; state: PolicyState; blockCountries: string; allowCountries: string }

// ---------------------------------------------------------------- helpers

export const lines = (s: string) => (s ?? '').split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean)
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const UPN_RE = /^[^\s@{}]+@[^\s@{}]+\.[a-z0-9-]{2,}$/i
export const isGuid = (s: string) => GUID_RE.test(s)
const tok = (kind: string, name: string) => `{{${kind}:${name}}}`
const TOKEN_RE = /^\{\{(user|group|location|terms|sp):([^{}]+)\}\}$/
export const untok = (s: string) => { const m = TOKEN_RE.exec(s); return m ? m[2] : s }

/** A user, group etc. reference: GUIDs and keywords pass through, names become placeholders. */
const ref = (kind: string, keywords: string[] = []) => (s: string) => (isGuid(s) || keywords.includes(s) ? s : tok(kind, s))
const userRef = ref('user', ['All', 'None', 'GuestsOrExternalUsers'])
const groupRef = ref('group')
const locRef = ref('location', ['All', 'AllTrusted'])
const spRef = ref('sp', ['ServicePrincipalsInMyTenant'])
const termsRef = ref('terms')

export const parseCountries = (s: string) => {
  const parts = (s ?? '').split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean)
  return { codes: [...new Set(parts.filter((p) => COUNTRY_RE.test(p)))], invalid: parts.filter((p) => !COUNTRY_RE.test(p)) }
}
const CIDR4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}\/(\d|[12]\d|3[0-2])$/
const CIDR6 = /^[0-9a-f:]+:[0-9a-f:]*\/(\d|[1-9]\d|1[01]\d|12[0-8])$/i
export const cidrKind = (s: string): 'v4' | 'v6' | null => (CIDR4.test(s) ? 'v4' : CIDR6.test(s) ? 'v6' : null)

// ---------------------------------------------------------------- compile

export type Body = Record<string, unknown>
type Ctx = { breakGlass: string; state: PolicyState }

const guestsBlock = (types: string[], tenants: string) => {
  if (!types.length) return undefined
  const ids = lines(tenants)
  return {
    guestOrExternalUserTypes: types.join(','),
    externalTenants: ids.length
      ? { '@odata.type': '#microsoft.graph.conditionalAccessEnumeratedExternalTenants', membershipKind: 'enumerated', members: ids }
      : { '@odata.type': '#microsoft.graph.conditionalAccessAllExternalTenants', membershipKind: 'all' },
  }
}
const nonEmpty = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0)))

export function compile(s: Spec, ctx: Ctx): Body {
  const conditions: Body = {}

  if (s.workload.on) {
    conditions.users = { includeUsers: ['None'] }
    conditions.clientApplications = nonEmpty({
      includeServicePrincipals: s.workload.include === 'all' ? ['ServicePrincipalsInMyTenant'] : lines(s.workload.includeSps).map(spRef),
      excludeServicePrincipals: lines(s.workload.excludeSps).map(spRef),
    })
  } else {
    const u = s.users
    const selectGuests = u.include === 'select' ? guestsBlock(u.includeGuests, u.includeGuestTenants) : undefined
    conditions.users = nonEmpty({
      includeUsers: u.include === 'all' ? ['All'] : u.include === 'none' ? ['None'] : lines(u.includeUsers).map(userRef),
      includeGroups: u.include === 'select' ? lines(u.includeGroups).map(groupRef) : [],
      includeRoles: u.include === 'select' ? u.includeRoles : [],
      includeGuestsOrExternalUsers: selectGuests,
      excludeUsers: lines(u.excludeUsers).map(userRef),
      excludeGroups: [...(u.excludeBreakGlass && ctx.breakGlass ? [tok('group', ctx.breakGlass)] : []), ...lines(u.excludeGroups).map(groupRef)],
      excludeRoles: u.excludeRoles,
      excludeGuestsOrExternalUsers: guestsBlock(u.excludeGuests, u.excludeGuestTenants),
    })
  }

  const t = s.target
  if (t.kind === 'actions') conditions.applications = { includeUserActions: [t.action] }
  else if (t.kind === 'context') conditions.applications = { includeAuthenticationContextClassReferences: lines(t.contexts) }
  else conditions.applications = nonEmpty({
    includeApplications: t.apps === 'select' ? [...t.includeApps, ...lines(t.otherApps)] : t.apps === 'all' ? ['All'] : t.apps === 'none' ? ['None'] : [t.apps],
    excludeApplications: [...t.excludeApps, ...lines(t.otherExcludeApps)],
  })

  conditions.clientAppTypes = s.clientApps.length ? s.clientApps : ['all']
  if (s.userRisk.length) conditions.userRiskLevels = s.userRisk
  if (s.signInRisk.length) conditions.signInRiskLevels = s.signInRisk
  if (s.spRisk.length) conditions.servicePrincipalRiskLevels = s.spRisk
  if (s.insiderRisk.length) conditions.insiderRiskLevels = s.insiderRisk.join(',')
  if (s.platforms.include.length) conditions.platforms = nonEmpty({ includePlatforms: s.platforms.include, excludePlatforms: s.platforms.exclude })

  const loc = s.locations
  const exLoc = [...(loc.excludeTrusted ? ['AllTrusted'] : []), ...lines(loc.excludeNames).map(locRef)]
  if (loc.include !== 'any' || exLoc.length) {
    conditions.locations = nonEmpty({
      includeLocations: loc.include === 'select' ? lines(loc.includeNames).map(locRef) : [loc.include === 'any' ? 'All' : loc.include],
      excludeLocations: exLoc,
    })
  }
  if (s.deviceFilter.mode && s.deviceFilter.rule.trim()) conditions.devices = { deviceFilter: { mode: s.deviceFilter.mode, rule: s.deviceFilter.rule.trim() } }
  if (s.authFlows.length) conditions.authenticationFlows = { transferMethods: s.authFlows.join(',') }

  const body: Body = { displayName: s.name, state: s.state || ctx.state, conditions }

  const g = s.grant
  if (g.mode === 'block') body.grantControls = { operator: 'OR', builtInControls: ['block'] }
  else if (g.mode === 'grant') {
    const controls = g.controls.filter((c) => c !== 'block')
    body.grantControls = nonEmpty({
      operator: g.operator,
      builtInControls: controls,
      ...(g.strength ? { authenticationStrength: { id: g.strength } } : {}),
      termsOfUse: lines(g.terms).map(termsRef),
    })
  }

  const ss = s.session
  const session: Body = {}
  if (ss.appRestrictions) session.applicationEnforcedRestrictions = { isEnabled: true }
  if (ss.mdca) session.cloudAppSecurity = { isEnabled: true, cloudAppSecurityType: ss.mdca }
  if (ss.sif === 'everyTime') session.signInFrequency = { isEnabled: true, frequencyInterval: 'everyTime', authenticationType: ss.sifAuth }
  else if (ss.sif) session.signInFrequency = { isEnabled: true, type: ss.sif, value: Math.max(1, Number.parseInt(ss.sifValue, 10) || 1), frequencyInterval: 'timeBased', authenticationType: ss.sifAuth }
  if (ss.persistent) session.persistentBrowser = { isEnabled: true, mode: ss.persistent }
  if (ss.cae) session.continuousAccessEvaluation = { mode: ss.cae }
  if (ss.disableResilience) session.disableResilienceDefaults = true
  if (ss.tokenProtection) session.secureSignInSession = { isEnabled: true }
  if (Object.keys(session).length) body.sessionControls = session
  return body
}

/** Policies that use controls only available on the Graph beta endpoint. */
export const needsBeta = (b: Body) => {
  const sc = (b.sessionControls ?? {}) as Body
  return 'continuousAccessEvaluation' in sc || 'secureSignInSession' in sc || 'globalSecureAccessFilteringProfile' in sc
}

// ---------------------------------------------------------------- decompile (import)

const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : [])
const join = (v: string[]) => v.join('\n')

/** Turn Graph policy JSON (from the portal, Graph or this tool) back into an editable spec. Returns the spec plus anything it couldn't map. */
export function decompile(raw: Body, breakGlass = ''): { spec: Spec; ignored: string[] } {
  const s = emptySpec(String(raw.displayName ?? 'Imported policy'))
  const ignored: string[] = []
  const st = String(raw.state ?? '')
  s.state = (['enabled', 'disabled', 'enabledForReportingButNotEnforced'].includes(st) ? st : '') as Spec['state']
  const c = (raw.conditions ?? {}) as Body
  const u = (c.users ?? {}) as Body
  const ca = c.clientApplications as Body | undefined

  if (ca && arr(ca.includeServicePrincipals).length) {
    s.workload.on = true
    const inc = arr(ca.includeServicePrincipals)
    s.workload.include = inc.includes('ServicePrincipalsInMyTenant') ? 'all' : 'select'
    s.workload.includeSps = join(inc.filter((x) => x !== 'ServicePrincipalsInMyTenant').map(untok))
    s.workload.excludeSps = join(arr(ca.excludeServicePrincipals).map(untok))
  } else {
    const iu = arr(u.includeUsers)
    s.users.include = iu.includes('All') ? 'all' : iu.includes('None') && !arr(u.includeGroups).length && !arr(u.includeRoles).length ? 'none' : 'select'
    if (s.users.include === 'select') {
      const legacyGuests = iu.includes('GuestsOrExternalUsers')
      s.users.includeUsers = join(iu.filter((x) => x !== 'None' && x !== 'GuestsOrExternalUsers').map(untok))
      s.users.includeGroups = join(arr(u.includeGroups).map(untok))
      s.users.includeRoles = arr(u.includeRoles)
      const ig = u.includeGuestsOrExternalUsers as Body | undefined
      if (ig) {
        s.users.includeGuests = String(ig.guestOrExternalUserTypes ?? '').split(',').map((x) => x.trim()).filter(Boolean)
        s.users.includeGuestTenants = join(arr(((ig.externalTenants ?? {}) as Body).members))
      } else if (legacyGuests) s.users.includeGuests = ['internalGuest', 'b2bCollaborationGuest', 'b2bCollaborationMember', 'b2bDirectConnectUser', 'otherExternalUser', 'serviceProvider']
    }
    s.users.excludeUsers = join(arr(u.excludeUsers).map(untok))
    const exG = arr(u.excludeGroups).map(untok)
    s.users.excludeBreakGlass = !!breakGlass && exG.includes(breakGlass)
    s.users.excludeGroups = join(exG.filter((x) => !(breakGlass && x === breakGlass)))
    s.users.excludeRoles = arr(u.excludeRoles)
    const eg = u.excludeGuestsOrExternalUsers as Body | undefined
    if (eg) {
      s.users.excludeGuests = String(eg.guestOrExternalUserTypes ?? '').split(',').map((x) => x.trim()).filter(Boolean)
      s.users.excludeGuestTenants = join(arr(((eg.externalTenants ?? {}) as Body).members))
    }
  }

  const a = (c.applications ?? {}) as Body
  if (arr(a.includeUserActions).length) { s.target.kind = 'actions'; s.target.action = arr(a.includeUserActions)[0] }
  else if (arr(a.includeAuthenticationContextClassReferences).length) { s.target.kind = 'context'; s.target.contexts = arr(a.includeAuthenticationContextClassReferences).join(', ') }
  else {
    const inc = arr(a.includeApplications)
    const kw = inc.length === 1 && ['All', 'Office365', 'MicrosoftAdminPortals', 'None'].includes(inc[0]) ? inc[0] : null
    s.target.apps = kw === 'All' ? 'all' : kw === 'None' ? 'none' : kw ? (kw as Spec['target']['apps']) : 'select'
    if (!kw) { s.target.includeApps = inc.filter(isGuid); s.target.otherApps = join(inc.filter((x) => !isGuid(x))) }
    s.target.excludeApps = arr(a.excludeApplications)
    if (a.applicationFilter) ignored.push('applications.applicationFilter (custom security attributes)')
  }

  const types = arr(c.clientAppTypes).filter((x) => x !== 'all')
  s.clientApps = types.map((x) => (x === 'easSupported' ? 'exchangeActiveSync' : x)).filter((x) => x in CLIENT_APPS)
  s.userRisk = arr(c.userRiskLevels)
  s.signInRisk = arr(c.signInRiskLevels)
  s.spRisk = arr(c.servicePrincipalRiskLevels)
  s.insiderRisk = String(c.insiderRiskLevels ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  const p = (c.platforms ?? {}) as Body
  s.platforms = { include: arr(p.includePlatforms), exclude: arr(p.excludePlatforms) }
  const l = c.locations as Body | undefined
  if (l) {
    const inc = arr(l.includeLocations), exc = arr(l.excludeLocations)
    s.locations.include = inc.length === 1 && inc[0] === 'All' ? (exc.length ? 'any' : 'All') : inc.length === 1 && inc[0] === 'AllTrusted' ? 'AllTrusted' : inc.length ? 'select' : 'any'
    s.locations.includeNames = s.locations.include === 'select' ? join(inc.map(untok)) : ''
    s.locations.excludeTrusted = exc.includes('AllTrusted')
    s.locations.excludeNames = join(exc.filter((x) => x !== 'AllTrusted').map(untok))
  }
  const df = ((c.devices ?? {}) as Body).deviceFilter as Body | undefined
  if (df) s.deviceFilter = { mode: (df.mode === 'exclude' ? 'exclude' : 'include'), rule: String(df.rule ?? '') }
  const af = c.authenticationFlows as Body | undefined
  if (af?.transferMethods) s.authFlows = String(af.transferMethods).split(',').map((x) => x.trim()).filter((x) => x && x !== 'none')

  const g = raw.grantControls as Body | null | undefined
  if (!g) s.grant = { ...s.grant, mode: 'none', controls: [] }
  else {
    const bic = arr(g.builtInControls)
    if (bic.includes('block')) s.grant = { ...s.grant, mode: 'block', controls: [] }
    else {
      if (bic.includes('approvedApplication')) ignored.push('approvedApplication grant (retired June 2026; replaced here by app protection policy)')
      const controls = bic.map((x) => (x === 'approvedApplication' ? 'compliantApplication' : x)).filter((x) => x in GRANTS)
      s.grant = {
        mode: 'grant', operator: g.operator === 'AND' ? 'AND' : 'OR', controls: [...new Set(controls)],
        strength: String(((g.authenticationStrength ?? {}) as Body).id ?? ''), terms: join(arr(g.termsOfUse).map(untok)),
      }
      if (arr(g.customAuthenticationFactors).length) ignored.push('customAuthenticationFactors (custom controls)')
    }
  }

  const sc = (raw.sessionControls ?? {}) as Body
  const on = (k: string) => !!((sc[k] ?? {}) as Body).isEnabled
  s.session.appRestrictions = on('applicationEnforcedRestrictions')
  if (on('cloudAppSecurity')) s.session.mdca = String((sc.cloudAppSecurity as Body).cloudAppSecurityType ?? 'monitorOnly') as Spec['session']['mdca']
  if (on('signInFrequency')) {
    const f = sc.signInFrequency as Body
    s.session.sif = f.frequencyInterval === 'everyTime' ? 'everyTime' : f.type === 'days' ? 'days' : 'hours'
    s.session.sifValue = f.value ? String(f.value) : ''
    s.session.sifAuth = f.authenticationType === 'secondaryAuthentication' ? 'secondaryAuthentication' : 'primaryAndSecondaryAuthentication'
  }
  if (on('persistentBrowser')) s.session.persistent = (sc.persistentBrowser as Body).mode === 'always' ? 'always' : 'never'
  const cae = (sc.continuousAccessEvaluation ?? {}) as Body
  if (cae.mode === 'strictLocation' || cae.mode === 'disabled') s.session.cae = cae.mode
  s.session.disableResilience = sc.disableResilienceDefaults === true
  s.session.tokenProtection = on('secureSignInSession')
  if (sc.globalSecureAccessFilteringProfile) ignored.push('sessionControls.globalSecureAccessFilteringProfile')
  return { spec: s, ignored }
}

/** Accepts one policy, an array, or a Graph list response ({ value: [...] }). */
export function parseImport(text: string): Body[] {
  const j = JSON.parse(text) as unknown
  const list = Array.isArray(j) ? j : j && typeof j === 'object' && Array.isArray((j as Body).value) ? (j as Body).value as unknown[] : [j]
  const out = list.filter((x): x is Body => !!x && typeof x === 'object' && 'conditions' in (x as Body))
  if (!out.length) throw new Error('No Conditional Access policy found: expected an object with “conditions”.')
  return out
}

// ---------------------------------------------------------------- explain

const listOf = (xs: string[], max = 4) => (xs.length <= max ? xs.join(', ') : `${xs.slice(0, max).join(', ')} and ${xs.length - max} more`)

/** Plain-English description of what a policy does. */
export function explain(s: Spec, breakGlass = ''): string[] {
  const out: string[] = []
  if (s.workload.on) {
    out.push(`Applies to ${s.workload.include === 'all' ? 'every service principal you own' : `service principals: ${listOf(lines(s.workload.includeSps))}`}${lines(s.workload.excludeSps).length ? `, except ${listOf(lines(s.workload.excludeSps))}` : ''}.`)
  } else {
    const u = s.users
    const who = u.include === 'all' ? 'everyone' : u.include === 'none' ? 'nobody (policy is inactive)' : listOf([
      ...lines(u.includeUsers), ...lines(u.includeGroups).map((g) => `group “${g}”`), ...u.includeRoles.map(roleName),
      ...(u.includeGuests.length ? [u.includeGuests.length >= 5 ? 'all guests and external users' : u.includeGuests.map((g) => GUEST_TYPES[g] ?? g).join(' / ')] : []),
    ])
    const ex = [...(u.excludeBreakGlass && breakGlass ? [`break-glass group “${breakGlass}”`] : []), ...lines(u.excludeUsers), ...lines(u.excludeGroups).map((g) => `group “${g}”`), ...u.excludeRoles.map(roleName), ...(u.excludeGuests.length ? ['guests'] : [])]
    out.push(`Applies to ${who}${ex.length ? `, except ${listOf(ex)}` : ''}.`)
  }
  const t = s.target
  if (t.kind === 'actions') out.push(`When they: ${USER_ACTIONS[t.action] ?? t.action}.`)
  else if (t.kind === 'context') out.push(`For resources tagged with authentication context ${lines(t.contexts).join(', ')}.`)
  else {
    const inc = t.apps === 'select' ? [...t.includeApps, ...lines(t.otherApps)].map(appName) : [APP_KEYWORDS[t.apps === 'all' ? 'All' : t.apps === 'none' ? 'None' : t.apps]]
    const exc = [...t.excludeApps, ...lines(t.otherExcludeApps)].map(appName)
    out.push(`Using ${listOf(inc, 3)}${exc.length ? `, except ${listOf(exc, 3)}` : ''}.`)
  }
  const when: string[] = []
  if (s.clientApps.length) when.push(`from ${s.clientApps.map((c) => (CLIENT_APPS[c]?.split(' (')[0] ?? c).replace(/^(Browser|Mobile|Other)/, (m) => m.toLowerCase())).join(' or ')}`)
  if (s.platforms.include.length) when.push(`on ${s.platforms.include.map((p) => PLATFORMS[p] ?? p).join(', ')}${s.platforms.exclude.length ? ` (not ${s.platforms.exclude.map((p) => PLATFORMS[p] ?? p).join(', ')})` : ''}`)
  const L = s.locations
  if (L.include === 'AllTrusted') when.push('from trusted locations')
  else if (L.include === 'select') when.push(`from ${listOf(lines(L.includeNames))}`)
  const exl = [...(L.excludeTrusted ? ['trusted locations'] : []), ...lines(L.excludeNames)]
  if (exl.length) when.push(`from anywhere except ${listOf(exl)}`)
  if (s.userRisk.length) when.push(`user risk is ${s.userRisk.join(' or ')}`)
  if (s.signInRisk.length) when.push(`sign-in risk is ${s.signInRisk.join(' or ')}`)
  if (s.spRisk.length) when.push(`service principal risk is ${s.spRisk.join(' or ')}`)
  if (s.insiderRisk.length) when.push(`insider risk is ${s.insiderRisk.join(' or ')}`)
  if (s.deviceFilter.mode) when.push(`the device ${s.deviceFilter.mode === 'include' ? 'matches' : 'doesn’t match'} ${s.deviceFilter.rule}`)
  if (s.authFlows.length) when.push(`using ${s.authFlows.map((f) => (f === 'deviceCodeFlow' ? 'device code flow' : 'authentication transfer')).join(' or ')}`)
  if (when.length) out.push(`When ${when.join('; ')}.`)

  const g = s.grant
  if (g.mode === 'block') out.push('Then: BLOCK access.')
  else if (g.mode === 'grant') {
    const req = [...g.controls.map((c) => GRANTS[c]?.replace(/^Require /, '') ?? c), ...(g.strength ? [`${STRENGTHS[g.strength] ?? 'custom'} authentication strength`] : []), ...lines(g.terms).map((x) => `accept terms “${x}”`)]
    if (req.length) out.push(`Then: allow, but require ${req.join(g.operator === 'AND' ? ' AND ' : ' OR ')}.`)
  }
  const ss = s.session, sess: string[] = []
  if (ss.sif === 'everyTime') sess.push('re-authenticate every time')
  else if (ss.sif) sess.push(`sign in again every ${ss.sifValue || 1} ${ss.sif}`)
  if (ss.persistent) sess.push(ss.persistent === 'never' ? 'no “stay signed in”' : 'always stay signed in')
  if (ss.appRestrictions) sess.push('limited web-only access (app-enforced restrictions)')
  if (ss.mdca) sess.push(`route through Defender for Cloud Apps (${ss.mdca === 'blockDownloads' ? 'block downloads' : ss.mdca === 'monitorOnly' ? 'monitor only' : 'custom policy'})`)
  if (ss.cae) sess.push(ss.cae === 'strictLocation' ? 'strictly enforce location with continuous access evaluation' : 'continuous access evaluation off')
  if (ss.tokenProtection) sess.push('bind the session to the device (token protection)')
  if (ss.disableResilience) sess.push('no resilience defaults during an outage')
  if (sess.length) out.push(`Session: ${sess.join('; ')}.`)
  return out
}

// ---------------------------------------------------------------- lint

export type Issue = { level: 'error' | 'warn' | 'info'; msg: string }

export function needsOf(s: Spec): Need[] {
  const n = new Set<Need>(['P1'])
  if (s.userRisk.length || s.signInRisk.length) n.add('P2')
  if (s.workload.on || s.spRisk.length) n.add('WID')
  if (s.insiderRisk.length) n.add('IRM')
  if (s.session.mdca) n.add('MDCA')
  if (s.grant.controls.some((c) => ['compliantDevice', 'compliantApplication'].includes(c))) n.add('Intune')
  if (s.session.cae || s.session.tokenProtection) n.add('Beta')
  return [...n]
}

export function lint(s: Spec, set: Settings, locationNames: string[] = []): Issue[] {
  const out: Issue[] = []
  const e = (msg: string) => out.push({ level: 'error', msg })
  const w = (msg: string) => out.push({ level: 'warn', msg })
  const i = (msg: string) => out.push({ level: 'info', msg })
  const g = s.grant, ss = s.session, u = s.users, t = s.target
  const allApps = t.kind === 'apps' && t.apps === 'all'
  const noAppExclusions = !t.excludeApps.length && !lines(t.otherExcludeApps).length
  const hasSession = ss.appRestrictions || !!ss.mdca || !!ss.sif || !!ss.persistent || !!ss.cae || ss.disableResilience || ss.tokenProtection

  if (!s.name.trim()) e('Give the policy a name.')
  if (/[{}]/.test(s.name)) e('Policy names can’t contain { or }.')
  if (g.mode === 'none' && !hasSession) e('Choose a grant (block or require something) or a session control: a policy needs at least one.')
  if (g.mode === 'grant' && !g.controls.length && !g.strength && !lines(g.terms).length) e('Pick at least one grant requirement, or choose Block.')
  if (g.controls.includes('mfa') && g.strength) e('Use either “Require MFA” or an authentication strength, not both: Graph rejects the combination.')
  if (t.kind === 'apps' && t.apps === 'select' && !t.includeApps.length && !lines(t.otherApps).length) e('Choose at least one app, or target all resources.')
  if (t.kind === 'context' && !lines(t.contexts).every((c) => /^c([1-9]|[1-9]\d)$/.test(c))) e('Authentication contexts are c1 to c99.')
  if (t.kind === 'context' && !lines(t.contexts).length) e('Give at least one authentication context, e.g. c1.')
  if (!s.workload.on && u.include === 'select' && !lines(u.includeUsers).length && !lines(u.includeGroups).length && !u.includeRoles.length && !u.includeGuests.length) e('Choose who the policy applies to.')
  for (const x of [...lines(u.includeUsers), ...lines(u.excludeUsers)]) if (!isGuid(x) && !UPN_RE.test(x) && !['All', 'None', 'GuestsOrExternalUsers'].includes(x)) e(`“${x}” isn’t a user principal name or object ID.`)
  for (const x of [...lines(t.otherApps), ...lines(t.otherExcludeApps)]) if (!isGuid(x)) e(`“${x}” isn’t an application (client) ID.`)
  for (const x of [...lines(u.includeGuestTenants), ...lines(u.excludeGuestTenants)]) if (!isGuid(x)) e(`External tenant “${x}” must be a tenant ID (GUID).`)

  // Lock-out protection
  if (!s.workload.on && !(u.excludeBreakGlass && set.breakGlass) && !lines(u.excludeGroups).length && !lines(u.excludeUsers).length)
    w('Nobody is excluded. Exclude your break-glass (emergency access) accounts from every policy so a mistake can’t lock you out.')
  if (g.mode === 'block' && u.include === 'all' && !s.workload.on && allApps && !s.clientApps.length && !s.platforms.include.length && s.locations.include === 'any'
    && !s.locations.excludeTrusted && !lines(s.locations.excludeNames).length && !s.userRisk.length && !s.signInRisk.length && !s.insiderRisk.length && !s.deviceFilter.mode && !s.authFlows.length)
    e('This blocks everyone from everything. Add a condition (location, platform, client app, risk…) before going any further.')

  // Grant rules
  if (g.controls.includes('passwordChange') || g.controls.includes('riskRemediation')) {
    const c = g.controls.includes('passwordChange') ? 'passwordChange' : 'riskRemediation'
    if (g.controls.includes('passwordChange') && g.controls.includes('riskRemediation')) e('Use “Require password change” or “Require risk remediation”, not both.')
    if (!s.userRisk.length) e(`“${GRANTS[c]}” only works with a user-risk condition.`)
    if (!allApps || !noAppExclusions) e(`“${GRANTS[c]}” policies must target all resources with no exclusions.`)
    if (g.operator !== 'AND') e(`“${GRANTS[c]}” must be combined with ${c === 'passwordChange' ? 'MFA' : 'an authentication strength'} using “require all”.`)
    if (c === 'passwordChange' && !g.controls.includes('mfa')) e('“Require password change” must be paired with “Require MFA”.')
    if (c === 'riskRemediation' && !g.strength) e('“Require risk remediation” must be paired with an authentication strength.')
    if (s.signInRisk.length || s.platforms.include.length || s.locations.include !== 'any' || s.clientApps.length || s.deviceFilter.mode) e('Password change and risk remediation policies can only use users, apps and user risk as conditions.')
    if (c === 'passwordChange') i('Microsoft now recommends “Require risk remediation” with an authentication strength, which also works for passwordless users.')
  }
  if (g.controls.includes('compliantApplication') && !(s.platforms.include.length && s.platforms.include.every((p) => p === 'android' || p === 'iOS')))
    w('App protection policies only exist on iOS and Android: limit the platforms to those, or users on other devices are blocked.')
  if (s.clientApps.length && s.clientApps.every((c) => c === 'exchangeActiveSync' || c === 'other') && g.mode === 'grant')
    w('Legacy clients can’t do MFA or report device state, so any grant other than Block effectively blocks them. Use Block to be explicit.')
  if (g.controls.length > 1 && g.operator === 'AND' && g.controls.includes('compliantDevice') && g.controls.includes('domainJoinedDevice'))
    w('Requiring both compliant AND hybrid joined is rarely intended. Use “require one of” to accept either.')

  // Session rules
  if (ss.persistent && (!allApps || !noAppExclusions)) e('Persistent browser session only works when the policy targets all resources.')
  if (ss.persistent === 'always' && !g.controls.length && g.mode !== 'block') i('“Always persistent” is meant for managed devices: pair it with a device condition or filter.')
  if (ss.appRestrictions && !(t.kind === 'apps' && (t.apps === 'Office365' || t.apps === 'select' && t.includeApps.some((a) => a.startsWith('00000002-0000-0ff1') || a.startsWith('00000003-0000-0ff1')))))
    w('App-enforced restrictions only work for Exchange Online and SharePoint Online: target Office 365 or those apps.')
  if (ss.sif === 'everyTime' && !s.userRisk.length && !s.signInRisk.length && !(t.apps === 'select' && t.includeApps.includes('d4ebce55-015a-49b5-a083-c84d1797ae8c')) && t.kind !== 'context')
    w('“Every time” sign-in frequency is meant for risky sign-ins, Intune enrolment or sensitive actions. On everyday apps it causes constant prompts.')
  if (ss.sif && ss.sif !== 'everyTime') {
    const n = Number.parseInt(ss.sifValue, 10)
    if (!n || n < 1 || (ss.sif === 'hours' && n > 23) || (ss.sif === 'days' && n > 365)) e('Sign-in frequency is 1–23 hours or 1–365 days.')
  }
  if (ss.tokenProtection) {
    i('Token protection is created through the Graph beta API. It applies to Windows desktop apps for Exchange, SharePoint and Teams.')
    if (!(s.platforms.include.length === 1 && s.platforms.include[0] === 'windows')) w('Token protection supports Windows only: set the platform to Windows.')
    if (!(s.clientApps.length === 1 && s.clientApps[0] === 'mobileAppsAndDesktopClients')) w('Token protection applies to desktop apps: set client apps to “Mobile apps and desktop clients”.')
  }
  if (ss.cae) i('Continuous access evaluation settings are created through the Graph beta API.')
  if (ss.mdca && !set.mdca) w('Session control through Defender for Cloud Apps needs a Defender for Cloud Apps licence.')

  // Targets and conditions
  if (t.kind === 'actions' && (g.mode === 'block' || g.controls.some((c) => c !== 'mfa'))) {
    if (g.mode === 'grant') w('User actions only support “Require MFA” or an authentication strength as grants.')
  }
  if (t.kind === 'actions' && t.action === 'urn:user:registerdevice') i('Turn off “Require MFA to register or join devices” in Entra device settings, or the two settings conflict.')
  if (t.kind === 'actions' && hasSession) e('Policies on user actions can’t use session controls.')
  if (s.workload.on) {
    if (g.mode !== 'block') e('Workload identity policies can only block.')
    if (s.clientApps.length || s.platforms.include.length || s.deviceFilter.mode) e('Workload identity policies can only use locations and service principal risk as conditions.')
    if (!set.wid) w('Policies for service principals need Workload Identities Premium.')
  }
  if ((s.userRisk.length || s.signInRisk.length) && set.licence !== 'p2') w('Risk conditions need Entra ID P2 (included in E5).')
  if (s.insiderRisk.length && !set.irm) w('Insider risk conditions need Purview Insider Risk Management with Adaptive Protection.')
  if (s.platforms.exclude.length && !s.platforms.include.includes('all')) w('Excluded platforms only make sense when you include “Any device”.')
  if (s.platforms.include.includes('all') && s.platforms.include.length > 1) w('“Any device” already includes every platform.')
  if (s.locations.include !== 'any' || s.locations.excludeTrusted || lines(s.locations.excludeNames).length) {
    const named = [...(s.locations.include === 'select' ? lines(s.locations.includeNames) : []), ...lines(s.locations.excludeNames)].filter((n) => !isGuid(n))
    for (const n of named) if (!locationNames.includes(n)) i(`Named location “${n}” isn’t defined here, so the script looks it up in your tenant by name.`)
    if (s.locations.include === 'select' && !lines(s.locations.includeNames).length) e('Choose at least one named location.')
  }
  if (s.deviceFilter.mode && !/device\.\w+\s+-(eq|ne|startsWith|notStartsWith|endsWith|notEndsWith|contains|notContains|in|notIn)\s/i.test(s.deviceFilter.rule))
    w('Device filter rules look like: device.trustType -eq "AzureAD" -and device.isCompliant -eq True')
  if (s.deviceFilter.mode === 'include' && /isCompliant\s+-ne|trustType\s+-ne/i.test(s.deviceFilter.rule))
    i('Filters on unregistered devices: properties like isCompliant are empty for them, so “-ne True” matches them (usually what you want).')
  return out
}

// ---------------------------------------------------------------- templates

export type Template = { key: string; group: string; title: string; why: string; needs: Need[]; defaultOn?: boolean; build: (set: Settings) => Spec }

const admins = { include: 'select' as const, includeRoles: ADMIN_ROLE_IDS }
const exclGuests = ['internalGuest', 'b2bCollaborationGuest', 'b2bCollaborationMember', 'b2bDirectConnectUser', 'otherExternalUser', 'serviceProvider']

export const TEMPLATES: Template[] = [
  // Secure foundation
  { key: 'admin-pr-mfa', group: 'Protect admins', title: 'Admins: require phishing-resistant MFA', needs: ['P1'], defaultOn: true,
    why: 'Admin accounts are the prize. FIDO2 keys, passkeys and Windows Hello stop the token-phishing kits that beat app prompts.',
    build: () => spec('Admins-AllApps-RequirePhishingResistantMFA', { users: admins, grant: { mode: 'grant', operator: 'OR', controls: [], strength: PHISHING_RESISTANT, terms: '' } }) },
  { key: 'admin-mfa', group: 'Protect admins', title: 'Admins: require MFA (any method)', needs: ['P1'],
    why: 'Microsoft’s original template for the 14 most privileged roles. Use the phishing-resistant version once keys or passkeys are rolled out.',
    build: () => spec('Admins-AllApps-RequireMFA', { users: admins }) },
  { key: 'admin-portals', group: 'Protect admins', title: 'Microsoft admin portals: require MFA for everyone', needs: ['P1'], defaultOn: true,
    why: 'Covers the Entra, Microsoft 365, Exchange, Intune, Defender and Azure portals, whatever role the user has.',
    build: () => spec('AllUsers-AdminPortals-RequireMFA', { target: { apps: 'MicrosoftAdminPortals' } }) },
  { key: 'azure-mgmt', group: 'Protect admins', title: 'Azure management: require MFA', needs: ['P1'], defaultOn: true,
    why: 'Azure portal, CLI, PowerShell and Bicep/Terraform deployments: anyone with an Azure role can change resources.',
    build: () => spec('AllUsers-AzureManagement-RequireMFA', { target: { apps: 'select', includeApps: ['797f4846-ba00-4fd7-ba43-dac1f8f63013'] } }) },
  { key: 'admin-session', group: 'Protect admins', title: 'Admins: sign in every 4 hours, no persistent browser', needs: ['P1'], defaultOn: true,
    why: 'Limits how long a stolen admin session cookie is useful.',
    build: () => spec('Admins-AllApps-SignInEvery4Hours', { users: admins, grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { sif: 'hours', sifValue: '4', persistent: 'never' } }) },
  { key: 'admin-device', group: 'Protect admins', title: 'Admins: require a compliant or hybrid joined device', needs: ['P1', 'Intune'],
    why: 'Admin work only from managed machines (ideally privileged access workstations), so stolen credentials are useless elsewhere.',
    build: () => spec('Admins-AllApps-RequireManagedDevice', { users: admins, grant: { mode: 'grant', operator: 'OR', controls: ['compliantDevice', 'domainJoinedDevice'], strength: '', terms: '' } }) },
  { key: 'admin-high-user-risk-block', group: 'Protect admins', title: 'Admins: block when user risk is high', needs: ['P2'],
    why: 'A compromised admin should be stopped outright rather than allowed to self-remediate.',
    build: () => spec('Admins-AllApps-HighUserRisk-Block', { users: admins, userRisk: ['high'], grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },

  { key: 'all-mfa', group: 'Secure foundation', title: 'All users: require MFA', needs: ['P1'], defaultOn: true,
    why: 'MFA stops the vast majority of password-spray and credential-stuffing attacks.',
    build: () => spec('AllUsers-AllApps-RequireMFA', {}) },
  { key: 'legacy-block', group: 'Secure foundation', title: 'Block legacy authentication', needs: ['P1'], defaultOn: true,
    why: 'IMAP, POP, SMTP AUTH and old Office clients can’t do MFA, so attackers use them to bypass it.',
    build: () => spec('AllUsers-LegacyAuth-Block', { clientApps: ['exchangeActiveSync', 'other'], grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'guests-mfa', group: 'Secure foundation', title: 'Guests: require MFA', needs: ['P1'], defaultOn: true,
    why: 'Guests sign in with accounts you don’t manage, so don’t rely on their home tenant.',
    build: () => spec('Guests-AllApps-RequireMFA', { users: { include: 'select', includeGuests: exclGuests } }) },
  { key: 'security-info', group: 'Secure foundation', title: 'Secure MFA registration (trusted locations or MFA)', needs: ['P1'], defaultOn: true,
    why: 'Stops an attacker with a password registering their own MFA method. Add your office IPs as trusted named locations.',
    build: () => spec('AllUsers-RegisterSecurityInfo-TrustedOrMFA', { users: { excludeGuests: exclGuests }, target: { kind: 'actions', action: 'urn:user:registersecurityinfo' }, locations: { include: 'All', includeNames: '', excludeTrusted: true, excludeNames: '' } }) },
  { key: 'device-registration', group: 'Secure foundation', title: 'Require MFA to register or join devices', needs: ['P1'],
    why: 'Stops attackers registering their own device to get a primary refresh token. Turn off the equivalent Entra device setting.',
    build: () => spec('AllUsers-RegisterDevice-RequireMFA', { target: { kind: 'actions', action: 'urn:user:registerdevice' } }) },
  { key: 'unknown-platforms', group: 'Secure foundation', title: 'Block unknown or unsupported device platforms', needs: ['P1'],
    why: 'Blocks sign-ins whose platform isn’t Windows, macOS, iOS, Android or Linux: often scripts or spoofed user agents.',
    build: () => spec('AllUsers-AllApps-BlockUnknownPlatforms', { platforms: { include: ['all'], exclude: ['android', 'iOS', 'windows', 'macOS', 'linux'] }, grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'block-countries', group: 'Secure foundation', title: 'Block sign-ins from chosen countries', needs: ['P1'],
    why: 'A cheap filter for countries you never work from. VPNs get round it, so it complements MFA rather than replacing it.',
    build: () => spec('AllUsers-AllApps-BlockCountries', { locations: { include: 'select', includeNames: 'Blocked countries', excludeTrusted: false, excludeNames: '' }, grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'allow-countries', group: 'Secure foundation', title: 'Block everywhere except allowed countries', needs: ['P1'],
    why: 'Stricter than a block list: only countries you trade in (plus trusted IPs) can sign in. Think about travel first.',
    build: () => spec('AllUsers-AllApps-BlockOutsideAllowedCountries', { locations: { include: 'All', includeNames: '', excludeTrusted: true, excludeNames: 'Allowed countries' }, grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },

  // Zero Trust / devices
  { key: 'device-or-mfa', group: 'Devices', title: 'All users: compliant device, hybrid joined device or MFA', needs: ['P1', 'Intune'],
    why: 'Managed devices sign in without extra prompts; everything else needs MFA. A good bridge to device-based access.',
    build: () => spec('AllUsers-AllApps-RequireManagedDeviceOrMFA', { grant: { mode: 'grant', operator: 'OR', controls: ['compliantDevice', 'domainJoinedDevice', 'mfa'], strength: '', terms: '' } }) },
  { key: 'device-required', group: 'Devices', title: 'All users: require a managed device on Windows and macOS', needs: ['P1', 'Intune'],
    why: 'Only Intune-compliant or hybrid joined computers reach company data. Stolen passwords and tokens are useless from an attacker’s machine.',
    build: () => spec('AllUsers-AllApps-Desktop-RequireManagedDevice', { platforms: { include: ['windows', 'macOS'], exclude: [] }, grant: { mode: 'grant', operator: 'OR', controls: ['compliantDevice', 'domainJoinedDevice'], strength: '', terms: '' } }) },
  { key: 'mobile-app-protection', group: 'Devices', title: 'Phones and tablets: require app protection policy', needs: ['P1', 'Intune'],
    why: 'Company data on iOS and Android only in apps with an Intune app protection policy (copy/paste, save-as and PIN controls).',
    build: () => spec('AllUsers-AllApps-Mobile-RequireAppProtection', { platforms: { include: ['android', 'iOS'], exclude: [] }, grant: { mode: 'grant', operator: 'OR', controls: ['compliantApplication', 'compliantDevice'], strength: '', terms: '' } }) },
  { key: 'unmanaged-no-persistence', group: 'Devices', title: 'Unmanaged devices: no persistent browser, sign in hourly', needs: ['P1'],
    why: 'On shared or personal computers, browser sessions don’t stay signed in.',
    build: () => spec('AllUsers-AllApps-Unmanaged-NoPersistentBrowser', { clientApps: ['browser'], deviceFilter: { mode: 'include', rule: 'device.trustType -ne "ServerAD" -and device.isCompliant -ne True' }, grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { sif: 'hours', sifValue: '1', persistent: 'never' } }) },
  { key: 'unmanaged-web-only', group: 'Devices', title: 'Unmanaged devices: web-only Exchange and SharePoint', needs: ['P1'],
    why: 'App-enforced restrictions let people read mail and files in the browser but not download or sync them from personal devices.',
    build: () => spec('AllUsers-Office365-Unmanaged-WebOnly', { target: { apps: 'Office365' }, clientApps: ['browser'], grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { appRestrictions: true } }) },
  { key: 'mdca-unmanaged', group: 'Devices', title: 'Unmanaged devices: block downloads via Defender for Cloud Apps', needs: ['P1', 'MDCA'],
    why: 'Session proxy that allows browsing but blocks downloads of sensitive files on devices you don’t manage.',
    build: () => spec('AllUsers-AllApps-Unmanaged-MDCA-BlockDownloads', { clientApps: ['browser'], deviceFilter: { mode: 'include', rule: 'device.isCompliant -ne True -and device.trustType -ne "ServerAD"' }, grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { mdca: 'blockDownloads' } }) },
  { key: 'intune-enrol-mfa', group: 'Devices', title: 'Intune enrolment: require MFA every time', needs: ['P1', 'Intune'],
    why: 'Device enrolment is a high-value action: always prompt for MFA when someone enrols a device.',
    build: () => spec('AllUsers-IntuneEnrollment-RequireMFA', { target: { apps: 'select', includeApps: ['d4ebce55-015a-49b5-a083-c84d1797ae8c'] }, session: { sif: 'everyTime' } }) },
  { key: 'avd-w365', group: 'Devices', title: 'Azure Virtual Desktop and Windows 365: MFA, sign in every 16 hours', needs: ['P1'],
    why: 'Cloud PCs are a gateway to the network: MFA plus a daily re-authentication.',
    build: () => spec('AllUsers-CloudPC-RequireMFA', { target: { apps: 'select', includeApps: ['9cdead84-a844-4324-93f2-b2e6bb768d07', '0af06dc6-e4b5-4f28-818e-e78e62d137a5'] }, session: { sif: 'hours', sifValue: '16' } }) },

  // Risk
  { key: 'signin-risk', group: 'Identity Protection (risk)', title: 'Medium or high sign-in risk: require MFA every time', needs: ['P2'], defaultOn: true,
    why: 'Unfamiliar locations, anonymous IPs or token anomalies trigger a fresh MFA prompt.',
    build: () => spec('AllUsers-AllApps-SignInRisk-RequireMFA', { signInRisk: ['high', 'medium'], grant: { mode: 'grant', operator: 'OR', controls: [], strength: MFA_STRENGTH, terms: '' }, session: { sif: 'everyTime' } }) },
  { key: 'user-risk', group: 'Identity Protection (risk)', title: 'High user risk: require risk remediation', needs: ['P2'], defaultOn: true,
    why: 'When an account looks compromised (leaked credentials, attacker activity), the user must prove it’s them and remediate. Works for passwordless users too.',
    build: () => spec('AllUsers-AllApps-UserRisk-RequireRemediation', { userRisk: ['high'], grant: { mode: 'grant', operator: 'AND', controls: ['riskRemediation'], strength: MFA_STRENGTH, terms: '' }, session: { sif: 'everyTime' } }) },
  { key: 'user-risk-password', group: 'Identity Protection (risk)', title: 'High user risk: require password change (classic)', needs: ['P2'],
    why: 'The original template: MFA and a secure password change. Use risk remediation instead for passwordless users.',
    build: () => spec('AllUsers-AllApps-UserRisk-RequirePasswordChange', { userRisk: ['high'], grant: { mode: 'grant', operator: 'AND', controls: ['mfa', 'passwordChange'], strength: '', terms: '' }, session: { sif: 'everyTime' } }) },
  { key: 'high-signin-block', group: 'Identity Protection (risk)', title: 'High sign-in risk: block', needs: ['P2'],
    why: 'Stricter option for sensitive organisations: high-risk sign-ins are refused rather than challenged.',
    build: () => spec('AllUsers-AllApps-HighSignInRisk-Block', { signInRisk: ['high'], grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'insider-risk', group: 'Identity Protection (risk)', title: 'Elevated insider risk: block', needs: ['P1', 'IRM'],
    why: 'With Purview Adaptive Protection, users flagged as elevated insider risk lose access until reviewed.',
    build: () => spec('AllUsers-AllApps-ElevatedInsiderRisk-Block', { insiderRisk: ['elevated'], grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },

  // Emerging threats
  { key: 'device-code', group: 'Emerging threats', title: 'Block device code flow', needs: ['P1'], defaultOn: true,
    why: 'Device code phishing tricks users into approving an attacker’s session. Few organisations need it (Teams Rooms and some CLIs do).',
    build: () => spec('AllUsers-AllApps-BlockDeviceCodeFlow', { authFlows: ['deviceCodeFlow'], grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'auth-transfer', group: 'Emerging threats', title: 'Block authentication transfer', needs: ['P1'],
    why: 'Stops a session being handed from a computer to a phone (e.g. Outlook QR code sign-in), a path for token theft.',
    build: () => spec('AllUsers-AllApps-BlockAuthTransfer', { authFlows: ['authenticationTransfer'], grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'token-protection', group: 'Emerging threats', title: 'Token protection for Windows desktop apps', needs: ['P1', 'Beta'],
    why: 'Binds Exchange, SharePoint and Teams sign-in sessions to the device, so a stolen token can’t be replayed elsewhere.',
    build: () => spec('AllUsers-M365-Windows-RequireTokenProtection', { target: { apps: 'select', includeApps: ['00000002-0000-0ff1-ce00-000000000000', '00000003-0000-0ff1-ce00-000000000000', 'cc15fd57-2c6c-4117-a88c-83b1d56b4bbe'] }, platforms: { include: ['windows'], exclude: [] }, clientApps: ['mobileAppsAndDesktopClients'], grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { tokenProtection: true } }) },
  { key: 'cae-strict', group: 'Emerging threats', title: 'Strict location enforcement with continuous access evaluation', needs: ['P1', 'Beta'],
    why: 'Access is revoked almost immediately if a token is used from an IP outside your allowed locations. Test carefully with split-tunnel VPNs.',
    build: () => spec('AllUsers-AllApps-CAE-StrictLocation', { grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { cae: 'strictLocation' } }) },
  { key: 'sensitive-context', group: 'Emerging threats', title: 'Sensitive content (auth context c1): phishing-resistant MFA', needs: ['P1'],
    why: 'Tag sensitive SharePoint sites, labels or PIM roles with authentication context c1 and require stronger sign-in only there.',
    build: () => spec('AllUsers-AuthContext-c1-RequirePhishingResistantMFA', { target: { kind: 'context', contexts: 'c1' }, grant: { mode: 'grant', operator: 'OR', controls: [], strength: PHISHING_RESISTANT, terms: '' } }) },

  // Guests
  { key: 'guests-apps', group: 'Guests and partners', title: 'Guests: block everything except Office 365', needs: ['P1'],
    why: 'Guests can collaborate in Teams, SharePoint and Outlook but can’t reach other apps you’ve published.',
    build: () => spec('Guests-AllButOffice365-Block', { users: { include: 'select', includeGuests: exclGuests }, target: { apps: 'all', excludeApps: ['Office365'] }, grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'guests-session', group: 'Guests and partners', title: 'Guests: sign in daily, no persistent browser', needs: ['P1'],
    why: 'Guest sessions on unmanaged devices expire every day.',
    build: () => spec('Guests-AllApps-SignInDaily', { users: { include: 'select', includeGuests: exclGuests }, grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { sif: 'days', sifValue: '1', persistent: 'never' } }) },
  { key: 'guests-terms', group: 'Guests and partners', title: 'Guests: accept terms of use', needs: ['P1'],
    why: 'Guests must accept your terms of use before access. Create the terms in Entra ID → Conditional Access → Terms of use first.',
    build: () => spec('Guests-AllApps-RequireTermsOfUse', { users: { include: 'select', includeGuests: exclGuests }, grant: { mode: 'grant', operator: 'AND', controls: ['mfa'], strength: '', terms: 'Guest terms of use' } }) },

  // Workload identities
  { key: 'sp-locations', group: 'Workload identities', title: 'Service principals: block outside trusted locations', needs: ['WID'],
    why: 'App registrations with secrets can only be used from your own networks, so a leaked secret is useless elsewhere.',
    build: () => spec('ServicePrincipals-AllApps-BlockOutsideTrusted', { workload: { on: true, include: 'all', includeSps: '', excludeSps: '' }, locations: { include: 'All', includeNames: '', excludeTrusted: true, excludeNames: '' }, grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
  { key: 'sp-risk', group: 'Workload identities', title: 'Service principals: block high risk', needs: ['WID'],
    why: 'Blocks workload identities that Identity Protection flags as compromised.',
    build: () => spec('ServicePrincipals-AllApps-HighRisk-Block', { workload: { on: true, include: 'all', includeSps: '', excludeSps: '' }, spRisk: ['high'], grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' } }) },
]

export const TEMPLATE_GROUPS = [...new Set(TEMPLATES.map((t) => t.group))]
export const DEFAULT_TEMPLATES = TEMPLATES.filter((t) => t.defaultOn).map((t) => t.key)

export const licenceAllows = (needs: Need[], set: Settings) => set.licence !== 'none' && needs.every((n) =>
  n === 'P1' ? true : n === 'P2' ? set.licence === 'p2' : n === 'WID' ? set.wid : n === 'MDCA' ? set.mdca : n === 'IRM' ? set.irm : n === 'Intune' ? set.intune : true)

// ---------------------------------------------------------------- the set

export const DEFAULT_SETTINGS: Settings = { licence: 'p1', wid: false, mdca: false, irm: false, intune: true, prefix: 'CA', breakGlass: 'CA-Exclude-BreakGlass', state: 'enabledForReportingButNotEnforced', blockCountries: '', allowCountries: '' }

export type Built = { code: string; spec: Spec; body: Body; source: string; needs: Need[]; issues: Issue[]; explain: string[]; beta: boolean }

/** Named locations the templates need, derived from the country settings. */
export function autoLocations(set: Settings, selected: string[]): NamedLocation[] {
  const out: NamedLocation[] = []
  const b = parseCountries(set.blockCountries).codes, a = parseCountries(set.allowCountries).codes
  if (selected.includes('block-countries') && b.length) out.push({ name: 'Blocked countries', kind: 'country', trusted: false, ranges: '', countries: b.join(', '), unknown: false, gps: false })
  if (selected.includes('allow-countries') && a.length) out.push({ name: 'Allowed countries', kind: 'country', trusted: false, ranges: '', countries: a.join(', '), unknown: false, gps: false })
  return out
}

export function buildSet(set: Settings, selected: string[], custom: Spec[], locations: NamedLocation[]): Built[] {
  if (set.licence === 'none') return []
  const prefix = (set.prefix || 'CA').replace(/[^\w-]/g, '').slice(0, 10)
  const specs: { spec: Spec; source: string }[] = [
    ...TEMPLATES.filter((t) => selected.includes(t.key) && licenceAllows(t.needs, set)).map((t) => ({ spec: t.build(set), source: t.title })),
    ...custom.map((s) => ({ spec: s, source: 'Custom' })),
  ]
  const locNames = [...locations, ...autoLocations(set, selected)].map((l) => l.name)
  return specs.map(({ spec: s, source }, i) => {
    const code = prefix ? `${prefix}${String(i + 1).padStart(3, '0')}` : ''
    const named = { ...s, name: code ? `${code}-${s.name}` : s.name }
    const body = compile(named, { breakGlass: set.breakGlass.trim(), state: set.state })
    return { code, spec: named, body, source, needs: needsOf(s), issues: lint(s, set, locNames), explain: explain(s, set.breakGlass.trim()), beta: needsBeta(body) }
  })
}

export function locationIssues(l: NamedLocation): string[] {
  const out: string[] = []
  if (!l.name.trim()) out.push('Give the location a name.')
  if (/[{}]/.test(l.name)) out.push('Names can’t contain { or }.')
  if (l.kind === 'ip') {
    const r = lines(l.ranges)
    if (!r.length) out.push('Add at least one IP range, e.g. 203.0.113.0/24.')
    for (const x of r) if (!cidrKind(x)) out.push(`“${x}” isn’t a CIDR range (e.g. 203.0.113.10/32).`)
    for (const x of r) if (cidrKind(x) === 'v4' && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x)) out.push(`${x} is a private range: Entra sees your public IP, so this will never match.`)
  } else {
    const { codes, invalid } = parseCountries(l.countries)
    if (!codes.length) out.push('Add at least one two-letter country code.')
    if (invalid.length) out.push(`Not country codes: ${invalid.join(', ')}`)
  }
  return out
}

export function locationBody(l: NamedLocation): Body {
  if (l.kind === 'ip') return {
    '@odata.type': '#microsoft.graph.ipNamedLocation', displayName: l.name, isTrusted: l.trusted,
    ipRanges: lines(l.ranges).filter(cidrKind).map((c) => ({ '@odata.type': cidrKind(c) === 'v4' ? '#microsoft.graph.iPv4CidrRange' : '#microsoft.graph.iPv6CidrRange', cidrAddress: c })),
  }
  return {
    '@odata.type': '#microsoft.graph.countryNamedLocation', displayName: l.name, countriesAndRegions: parseCountries(l.countries).codes,
    includeUnknownCountriesAndRegions: l.unknown, countryLookupMethod: l.gps ? 'authenticatorAppGps' : 'clientIpAddress',
  }
}

// ---------------------------------------------------------------- PowerShell

const psq = (s: string) => `'${s.replace(/'/g, "''")}'`

/** `locations` should include autoLocations(set, selected). Invalid ones are skipped. */
export function buildScript(set: Settings, built: Built[], locations: NamedLocation[]): string {
  const locs = locations.filter((l) => !locationIssues(l).length)
  const allJson = built.map((b) => JSON.stringify(b.body))
  const usesTerms = allJson.some((j) => j.includes('{{terms:'))
  const scopes = ['Policy.ReadWrite.ConditionalAccess', 'Policy.Read.All', 'Group.ReadWrite.All', 'User.Read.All', 'Application.Read.All', ...(usesTerms ? ['Agreement.Read.All'] : [])]
  const state = set.state === 'enabled' ? 'ENABLED' : set.state === 'disabled' ? 'OFF' : 'in report-only mode'
  const L: string[] = [
    '# Conditional Access policies: generated by techieshelp.com. Review before running.',
    `# Policies are created ${state}. Check Entra sign-in logs (Conditional Access / Report-only tabs) before enforcing.`,
    '# Needs PowerShell 7 and: Install-Module Microsoft.Graph -Scope CurrentUser   # once',
    `Connect-MgGraph -Scopes ${scopes.map(psq).join(', ')} -NoWelcome`,
    "$ErrorActionPreference = 'Stop'",
    '',
  ]
  if (set.breakGlass.trim()) L.push(
    '# 1. Break-glass exclusion group: put your two emergency access accounts in it (cloud-only, FIDO2 keys)',
    `$bgName = ${psq(set.breakGlass.trim())}`,
    "$bg = Get-MgGroup -Filter \"displayName eq '$($bgName -replace \"'\", \"''\")'\" -All | Select-Object -First 1",
    'if (-not $bg) {',
    "  $bg = New-MgGroup -DisplayName $bgName -MailEnabled:$false -MailNickname ($bgName -replace '[^a-zA-Z0-9]', '') -SecurityEnabled:$true -Description 'Excluded from all Conditional Access policies. Emergency access accounts only.'",
    '  Write-Warning "Created $bgName. Add your break-glass accounts to it BEFORE enforcing any policy."',
    '}',
    '',
  )
  L.push('# 2. Named locations (created if missing, looked up by name otherwise)', '$locations = @{}',
    "foreach ($l in (Invoke-MgGraphRequest -Method GET -Uri 'v1.0/identity/conditionalAccess/namedLocations?$top=999').value) { $locations[$l.displayName] = $l.id }")
  for (const l of locs) {
    L.push(`if (-not $locations.ContainsKey(${psq(l.name)})) {`,
      `  $new = Invoke-MgGraphRequest -Method POST -Uri 'v1.0/identity/conditionalAccess/namedLocations' -ContentType 'application/json' -Body @'\n${JSON.stringify(locationBody(l), null, 2)}\n'@`,
      `  $locations[${psq(l.name)}] = $new.id; Write-Host "Created named location: ${l.name.replace(/[`"$]/g, '')}"`,
      '}')
  }
  L.push('',
    '# 3. Turn {{kind:name}} placeholders into IDs from your tenant',
    'function Resolve-Refs([string]$json) {',
    "  [regex]::Replace($json, '\\{\\{(user|group|location|terms|sp):([^{}]+)\\}\\}', {",
    '    param($m)',
    '    $kind = $m.Groups[1].Value; $name = $m.Groups[2].Value',
    '    switch ($kind) {',
    "      'user'     { (Get-MgUser -UserId $name).Id }",
    "      'group'    { if ($name -eq $bgName) { return $bg.Id }",
    "                   $g = @(Get-MgGroup -Filter \"displayName eq '$($name -replace \"'\", \"''\")'\" -All)",
    '                   if ($g.Count -ne 1) { throw "Expected one group called $name, found $($g.Count)" }; $g[0].Id }',
    "      'location' { if (-not $locations.ContainsKey($name)) { throw \"Named location not found: $name\" }; $locations[$name] }",
    "      'sp'       { $sp = @(Get-MgServicePrincipal -Filter \"appId eq '$name' or displayName eq '$($name -replace \"'\", \"''\")'\" -All)",
    '                   if ($sp.Count -ne 1) { throw "Expected one service principal for $name, found $($sp.Count)" }; $sp[0].Id }',
    "      'terms'    { $t = @((Invoke-MgGraphRequest -Method GET -Uri 'v1.0/identityGovernance/termsOfUse/agreements').value | Where-Object displayName -eq $name)",
    '                   if ($t.Count -ne 1) { throw "Terms of use not found: $name" }; $t[0].id }',
    '    }',
    '  })',
    '}',
    '',
    '# 4. Policies (any that already exist with the same name are skipped)',
    "$existing = (Invoke-MgGraphRequest -Method GET -Uri 'v1.0/identity/conditionalAccess/policies').value.displayName",
    '$policies = @(',
  )
  built.forEach((b, i) => {
    L.push(`  @{ beta = $${b.beta}; json = @'\n${JSON.stringify(b.body, null, 2)}\n'@ }${i < built.length - 1 ? ',' : ''}`)
  })
  L.push(')',
    'foreach ($p in $policies) {',
    '  $json = Resolve-Refs $p.json',
    '  $name = ($json | ConvertFrom-Json).displayName',
    '  if ($existing -contains $name) { Write-Host "Exists, skipped: $name"; continue }',
    "  $uri = if ($p.beta) { 'beta/identity/conditionalAccess/policies' } else { 'v1.0/identity/conditionalAccess/policies' }",
    "  Invoke-MgGraphRequest -Method POST -Uri $uri -Body $json -ContentType 'application/json' | Out-Null",
    '  Write-Host "Created: $name"',
    '}',
    '',
    'Disconnect-MgGraph | Out-Null',
  )
  return L.join('\n')
}

/** Export of the current tenant's policies, to import into this tool or keep as a backup. */
export const EXPORT_SCRIPT = [
  '# Export your Conditional Access policies to JSON (read-only)',
  "Connect-MgGraph -Scopes 'Policy.Read.All' -NoWelcome",
  "$all = (Invoke-MgGraphRequest -Method GET -Uri 'beta/identity/conditionalAccess/policies' -OutputType Json)",
  "$all | Out-File -FilePath '.\\conditional-access-export.json' -Encoding utf8",
  "Write-Host 'Saved .\\conditional-access-export.json: open it and paste the contents into Import.'",
  'Disconnect-MgGraph | Out-Null',
].join('\n')

export function rolloutPlan(set: Settings): string[] {
  return [
    `Create two cloud-only break-glass accounts with FIDO2 keys and add them to “${set.breakGlass || 'your exclusion group'}”. Alert on any sign-in by them.`,
    set.state === 'enabled' ? 'You chose to create policies switched on: make sure the break-glass group is populated first.' : 'Run the script: policies are created in report-only mode (or off), so nothing changes for users yet.',
    'Leave it a week, then review Entra sign-in logs → Report-only, and the Conditional Access insights and reporting workbook.',
    'Check users have registered MFA (Authentication methods → User registration details) before enforcing MFA policies.',
    'Switch policies on one at a time: admin policies first, then legacy-auth and device-code blocks, then all-users MFA, then device and risk policies.',
    'Turn off Security defaults once your Conditional Access policies are enforced (they can’t run together).',
  ]
}
