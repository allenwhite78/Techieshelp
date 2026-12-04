/** Types and helpers shared by every PowerShell builder task file. */

export type FieldType = 'upn' | 'text' | 'date' | 'select' | 'bool' | 'multiline' | 'number' | 'url'
export type TaskField = {
  key: string
  label: string
  type: FieldType
  placeholder?: string
  options?: { value: string; label: string }[]
  optional?: boolean
  hint?: string
  /** Extra check for text fields. */
  pattern?: { re: RegExp; message: string }
  /** Bounds for number fields. */
  min?: number
  max?: number
  /** Default for bool fields when nothing has been chosen (true if unset). */
  defaultOff?: boolean
}

/**
 * exo: Exchange Online · graph: Microsoft Graph · teams: MicrosoftTeams
 * spo: SharePoint Online Management Shell · ipps: Security & Compliance (Purview)
 */
export type Module = 'exo' | 'graph' | 'teams' | 'spo' | 'ipps'
export type Task = {
  key: string
  group: string
  label: string
  summary: string
  module: Module | Module[]
  scopes?: string[]
  fields: TaskField[]
  removable?: boolean // supports "remove instead of add"
  removeLabel?: string // e.g. "Unarchive instead of archive"
  whatIf?: boolean // change cmdlets that honour -WhatIf
  /** Licence or role needed beyond the usual admin role. */
  requires?: string
  build: (v: Values, o: BuildOptions) => string[]
  verify?: (v: Values) => string[]
  check?: (v: Values) => Record<string, string | undefined>
}

export type Values = Record<string, string>
export type BuildOptions = { remove: boolean; whatIf: boolean }

export const MODULE_NAMES: Record<Module, string> = {
  exo: 'Exchange Online',
  graph: 'Microsoft Graph',
  teams: 'Microsoft Teams',
  spo: 'SharePoint Online',
  ipps: 'Security & Compliance',
}

export const modulesOf = (t: Task): Module[] => (Array.isArray(t.module) ? t.module : [t.module])

/** Single-quoted PowerShell string: the only escape needed is doubling single quotes. */
export const q = (s: string) => `'${(s ?? '').replace(/'/g, "''")}'`
/** A value inside an OData filter that is itself inside a single-quoted PowerShell string. */
export const odata = (s: string) => (s ?? '').replace(/'/g, "''")
/** Double-quoted string for filters that PowerShell must not expand ($ and ` escaped). */
export const dq = (s: string) => `"${(s ?? '').replace(/[`"$]/g, (c) => '`' + c)}"`
export const wi = (o: BuildOptions) => (o.whatIf ? ' -WhatIf' : '')
export const on = (v: string | undefined) => v !== 'false'
export const bool = (v: string | undefined) => (on(v) ? '$true' : '$false')
export const list = (s: string) => (s ?? '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)
export const qList = (s: string) => list(s).map(q).join(', ')
export const num = (s: string, d: number, min = -Infinity, max = Infinity) => {
  const n = Number.parseInt(s, 10)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d
}
/** Lines that save a CSV and say where it went. */
export const csv = (path: string, fallback: string) => [
  `  Export-Csv -Path ${q(path || fallback)} -NoTypeInformation -Encoding UTF8`,
  `Write-Host "Saved ${(path || fallback).replace(/[`"$]/g, '')}"`,
]

/** Apostrophes are allowed in the local part (o'brien@…); every value is quoted with q(). */
export const UPN_RE = /^[^\s@"`$]+@[^\s@'"`$]+\.[a-z0-9-]{2,}$/i
export const DOMAIN_RE = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i
export const URL_RE = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i
export const E164_RE = /^\+[1-9]\d{6,14}$/

export const mailbox: TaskField = { key: 'mailbox', label: 'Mailbox', type: 'upn', placeholder: 'sales@contoso.com' }
export const user: TaskField = { key: 'user', label: 'User', type: 'upn', placeholder: 'jane.doe@contoso.com' }
export const csvPath = (fallback: string): TaskField => ({ key: 'path', label: 'CSV path', type: 'text', placeholder: fallback, optional: true })
export const days = (label = 'Days back', d = 30, max = 365): TaskField => ({ key: 'days', label, type: 'number', placeholder: String(d), optional: true, min: 1, max })
export const tenant: TaskField = {
  key: 'tenant', label: 'Tenant name', type: 'text', placeholder: 'contoso',
  hint: 'The part before .sharepoint.com, used for the admin URL',
  pattern: { re: /^[a-z0-9][a-z0-9-]{0,62}$/i, message: 'Just the name, e.g. contoso' },
}
export const siteUrl: TaskField = { key: 'site', label: 'Site URL', type: 'url', placeholder: 'https://contoso.sharepoint.com/sites/finance' }
export const groupName: TaskField = { key: 'group', label: 'Group display name', type: 'text', placeholder: 'SG-Finance-Users' }
export const teamName: TaskField = { key: 'team', label: 'Team name', type: 'text', placeholder: 'Finance' }
export const deviceName: TaskField = { key: 'device', label: 'Device name', type: 'text', placeholder: 'LAPTOP-7F3K2' }

/** Find a group by display name, failing loudly if there are none or several. */
export const findGroup = (name: string) => [
  `$group = Get-MgGroup -Filter ${q(`displayName eq '${odata(name)}'`)} -All`,
  `if (@($group).Count -ne 1) { throw "Expected one group called ${name.replace(/[`"$]/g, '')}, found $(@($group).Count)" }`,
]
/** Find an Intune device by name, failing loudly if there are none or several. */
export const findDevice = (name: string) => [
  `$device = Get-MgDeviceManagementManagedDevice -Filter ${q(`deviceName eq '${odata(name)}'`)} -All`,
  `if (@($device).Count -ne 1) { throw "Expected one device called ${name.replace(/[`"$]/g, '')}, found $(@($device).Count)" }`,
]
/** Find a team by display name. */
export const findTeam = (name: string) => [
  `$team = Get-Team -DisplayName ${q(name)} | Where-Object DisplayName -eq ${q(name)}`,
  `if (@($team).Count -ne 1) { throw "Expected one team called ${name.replace(/[`"$]/g, '')}, found $(@($team).Count)" }`,
]
