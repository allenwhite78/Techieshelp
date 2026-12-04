/**
 * Conditional Access baseline planner: turns a few choices into Microsoft Entra Conditional Access
 * policies (Graph JSON) plus a PowerShell script that creates them in report-only mode.
 */

export const LAST_CHECKED = 'December 2026'

export type Licence = 'none' | 'p1' | 'p2'
export type DeviceScope = 'off' | 'admins' | 'all'

export type Options = {
  licence: Licence
  prefix: string // naming prefix, e.g. "CA"
  breakGlassGroup: string // display name of the exclusion group
  adminMfa: boolean
  adminPhishingResistant: boolean
  allUsersMfa: boolean
  blockLegacy: boolean
  guestsMfa: boolean
  azureMgmtMfa: boolean
  device: DeviceScope
  blockCountries: string // comma-separated ISO 3166 alpha-2 codes
  signInRisk: boolean // P2
  userRisk: boolean // P2
  adminSession: boolean
  enable: boolean // create enabled instead of report-only
}

export const DEFAULTS: Options = {
  licence: 'p1', prefix: 'CA', breakGlassGroup: 'CA-Exclude-BreakGlass',
  adminMfa: true, adminPhishingResistant: true, allUsersMfa: true, blockLegacy: true, guestsMfa: true, azureMgmtMfa: true,
  device: 'off', blockCountries: '', signInRisk: true, userRisk: true, adminSession: true, enable: false,
}

/** Built-in Entra directory role template IDs that should always be covered by admin policies. */
export const ADMIN_ROLES: { id: string; name: string }[] = [
  { id: '62e90394-69f5-4237-9190-012177145e10', name: 'Global Administrator' },
  { id: 'e8611ab8-c189-46e8-94e1-60213ab1f814', name: 'Privileged Role Administrator' },
  { id: '7be44c8a-adaf-4e2a-84d6-ab2649e08a13', name: 'Privileged Authentication Administrator' },
  { id: '194ae4cb-b126-40b2-bd5b-6091b380977d', name: 'Security Administrator' },
  { id: 'b1be1c3e-b65d-4f19-8427-f6fa0d97feb9', name: 'Conditional Access Administrator' },
  { id: '29232cdf-9323-42fd-ade2-1d097af3e4de', name: 'Exchange Administrator' },
  { id: 'f28a1f50-f6e7-4571-818b-6a12f2af6b6c', name: 'SharePoint Administrator' },
  { id: 'fe930be7-5e62-47db-91af-98c3a49a38b1', name: 'User Administrator' },
  { id: '729827e3-9c14-49f7-bb1b-9608f156bbb8', name: 'Helpdesk Administrator' },
  { id: 'c4e39bd9-1100-46d3-8c65-fb160da0071f', name: 'Authentication Administrator' },
  { id: '9b895d92-2cd3-44c7-9d02-a6ac2d5ea5c3', name: 'Application Administrator' },
  { id: '158c047a-c907-4556-b7ef-446551a6b5f7', name: 'Cloud Application Administrator' },
  { id: '3a2c62db-5318-420d-8d74-23affee5d9d5', name: 'Intune Administrator' },
  { id: 'b0f54661-2d74-4c50-afa3-1ec803f12efe', name: 'Billing Administrator' },
]

export const AZURE_MANAGEMENT_APP = '797f4846-ba00-4fd7-ba43-dac1f8f63013'
export const PHISHING_RESISTANT_STRENGTH = '00000000-0000-0000-0000-000000000004'
export const BREAK_GLASS = '{{BREAK_GLASS_GROUP_ID}}'
export const COUNTRY_LOCATION = '{{BLOCKED_COUNTRIES_LOCATION_ID}}'

export type Policy = {
  code: string
  title: string
  why: string
  needs: 'P1' | 'P2'
  body: Record<string, unknown>
}

export function parseCountries(s: string): { codes: string[]; invalid: string[] } {
  const parts = s.split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean)
  const codes = [...new Set(parts.filter((p) => /^[A-Z]{2}$/.test(p)))]
  return { codes, invalid: parts.filter((p) => !/^[A-Z]{2}$/.test(p)) }
}

const users = (include: Record<string, string[]>) => ({ ...include, excludeGroups: [BREAK_GLASS] })

export function buildPolicies(o: Options): Policy[] {
  if (o.licence === 'none') return []
  const state = o.enable ? 'enabled' : 'enabledForReportingButNotEnforced'
  const prefix = (o.prefix || 'CA').replace(/[^\w-]/g, '').slice(0, 10) || 'CA'
  const out: Omit<Policy, 'code'>[] = []
  const roles = ADMIN_ROLES.map((r) => r.id)
  const allApps = { includeApplications: ['All'] }

  if (o.adminMfa) out.push({
    title: `Admins-AllApps-Require${o.adminPhishingResistant ? 'PhishingResistantMFA' : 'MFA'}`,
    why: 'Admin accounts are the most valuable target. Phishing-resistant MFA (FIDO2 keys, Windows Hello, passkeys) stops token-phishing kits that defeat app prompts.',
    needs: 'P1',
    body: {
      conditions: { users: users({ includeRoles: roles }), applications: allApps, clientAppTypes: ['all'] },
      grantControls: o.adminPhishingResistant
        ? { operator: 'OR', authenticationStrength: { id: PHISHING_RESISTANT_STRENGTH } }
        : { operator: 'OR', builtInControls: ['mfa'] },
    },
  })
  if (o.allUsersMfa) out.push({
    title: 'AllUsers-AllApps-RequireMFA',
    why: 'MFA blocks the vast majority of password-spray and credential-stuffing attacks.',
    needs: 'P1',
    body: {
      conditions: { users: users({ includeUsers: ['All'] }), applications: allApps, clientAppTypes: ['all'] },
      grantControls: { operator: 'OR', builtInControls: ['mfa'] },
    },
  })
  if (o.blockLegacy) out.push({
    title: 'AllUsers-LegacyAuth-Block',
    why: 'Legacy protocols (IMAP, POP, SMTP AUTH, older Office clients) can’t do MFA, so attackers use them to bypass it.',
    needs: 'P1',
    body: {
      conditions: { users: users({ includeUsers: ['All'] }), applications: allApps, clientAppTypes: ['exchangeActiveSync', 'other'] },
      grantControls: { operator: 'OR', builtInControls: ['block'] },
    },
  })
  if (o.guestsMfa) out.push({
    title: 'Guests-AllApps-RequireMFA',
    why: 'Guests sign in with accounts you don’t manage, so you can’t rely on their home tenant’s security.',
    needs: 'P1',
    body: {
      conditions: { users: users({ includeUsers: ['GuestsOrExternalUsers'] }), applications: allApps, clientAppTypes: ['all'] },
      grantControls: { operator: 'OR', builtInControls: ['mfa'] },
    },
  })
  if (o.azureMgmtMfa) out.push({
    title: 'AllUsers-AzureManagement-RequireMFA',
    why: 'Covers the Azure portal, Azure CLI and PowerShell, where anyone with an Azure role can change resources.',
    needs: 'P1',
    body: {
      conditions: { users: users({ includeUsers: ['All'] }), applications: { includeApplications: [AZURE_MANAGEMENT_APP] }, clientAppTypes: ['all'] },
      grantControls: { operator: 'OR', builtInControls: ['mfa'] },
    },
  })
  if (o.device !== 'off') out.push({
    title: `${o.device === 'admins' ? 'Admins' : 'AllUsers'}-AllApps-RequireCompliantOrHybridDevice`,
    why: 'Only managed, healthy devices (Intune compliant or hybrid Entra joined) can reach company data. Stolen passwords and tokens are useless from an attacker’s machine.',
    needs: 'P1',
    body: {
      conditions: {
        users: users(o.device === 'admins' ? { includeRoles: roles } : { includeUsers: ['All'] }),
        applications: allApps,
        clientAppTypes: ['all'],
        platforms: { includePlatforms: ['windows', 'macOS'] },
      },
      grantControls: { operator: 'OR', builtInControls: ['compliantDevice', 'domainJoinedDevice'] },
    },
  })
  const { codes } = parseCountries(o.blockCountries)
  if (codes.length) out.push({
    title: 'AllUsers-AllApps-BlockCountries',
    why: `Blocks sign-ins from ${codes.join(', ')}. A cheap filter, though VPNs get round it, so it complements MFA rather than replacing it.`,
    needs: 'P1',
    body: {
      conditions: { users: users({ includeUsers: ['All'] }), applications: allApps, clientAppTypes: ['all'], locations: { includeLocations: [COUNTRY_LOCATION] } },
      grantControls: { operator: 'OR', builtInControls: ['block'] },
    },
  })
  if (o.licence === 'p2' && o.signInRisk) out.push({
    title: 'AllUsers-AllApps-SignInRisk-RequireMFA',
    why: 'When Entra ID Protection rates a sign-in as medium or high risk (unfamiliar location, anonymous IP, token anomalies), ask for MFA again every time.',
    needs: 'P2',
    body: {
      conditions: { users: users({ includeUsers: ['All'] }), applications: allApps, clientAppTypes: ['all'], signInRiskLevels: ['high', 'medium'] },
      grantControls: { operator: 'OR', builtInControls: ['mfa'] },
      sessionControls: { signInFrequency: { isEnabled: true, frequencyInterval: 'everyTime', authenticationType: 'primaryAndSecondaryAuthentication' } },
    },
  })
  if (o.licence === 'p2' && o.userRisk) out.push({
    title: 'AllUsers-AllApps-UserRisk-RequirePasswordChange',
    why: 'When an account looks compromised (e.g. leaked credentials), force MFA plus a secure password change before it’s used again.',
    needs: 'P2',
    body: {
      conditions: { users: users({ includeUsers: ['All'] }), applications: allApps, clientAppTypes: ['all'], userRiskLevels: ['high'] },
      grantControls: { operator: 'AND', builtInControls: ['mfa', 'passwordChange'] },
      sessionControls: { signInFrequency: { isEnabled: true, frequencyInterval: 'everyTime', authenticationType: 'primaryAndSecondaryAuthentication' } },
    },
  })
  if (o.adminSession) out.push({
    title: 'Admins-AllApps-SignInEvery4Hours',
    why: 'Shorter admin sessions and no “stay signed in” limit how long a stolen admin session cookie is useful.',
    needs: 'P1',
    body: {
      conditions: { users: users({ includeRoles: roles }), applications: allApps, clientAppTypes: ['all'] },
      sessionControls: { signInFrequency: { isEnabled: true, value: 4, type: 'hours', frequencyInterval: 'timeBased' }, persistentBrowser: { isEnabled: true, mode: 'never' } },
    },
  })

  return out.map((p, i) => {
    const code = `${prefix}${String(i + 1).padStart(3, '0')}`
    return { ...p, code, body: { displayName: `${code}-${p.title}`, state, ...p.body } }
  })
}

/** PowerShell that creates the break-glass group, the named location and every policy. */
export function buildScript(o: Options, policies: Policy[]): string {
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`
  const { codes } = parseCountries(o.blockCountries)
  const lines = [
    '# Conditional Access baseline: generated by techieshelp.com. Review before running.',
    `# Policies are created ${o.enable ? 'ENABLED' : 'in report-only mode'}. Check sign-in logs (Conditional Access tab) before switching them on.`,
    '# Install-Module Microsoft.Graph -Scope CurrentUser   # once',
    "Connect-MgGraph -Scopes 'Policy.ReadWrite.ConditionalAccess', 'Policy.Read.All', 'Group.ReadWrite.All', 'Application.Read.All' -NoWelcome",
    '',
    '# 1. Break-glass exclusion group (put your 2 emergency access accounts in it, cloud-only, with FIDO2 keys)',
    `$bgName = ${q(o.breakGlassGroup || 'CA-Exclude-BreakGlass')}`,
    '$bg = Get-MgGroup -All | Where-Object DisplayName -eq $bgName | Select-Object -First 1',
    'if (-not $bg) {',
    "  $bg = New-MgGroup -DisplayName $bgName -MailEnabled:$false -MailNickname ($bgName -replace '[^a-zA-Z0-9]', '') -SecurityEnabled:$true -Description 'Excluded from all Conditional Access policies. Emergency access accounts only.'",
    '  Write-Warning "Created $bgName. Add your break-glass accounts to it BEFORE enabling any policy."',
    '}',
    '',
  ]
  if (codes.length) lines.push(
    '# 2. Named location for blocked countries',
    "$loc = Get-MgIdentityConditionalAccessNamedLocation -All | Where-Object DisplayName -eq 'Blocked countries' | Select-Object -First 1",
    'if (-not $loc) {',
    '  $loc = New-MgIdentityConditionalAccessNamedLocation -BodyParameter @{',
    "    '@odata.type' = '#microsoft.graph.countryNamedLocation'",
    "    displayName = 'Blocked countries'",
    `    countriesAndRegions = @(${codes.map((c) => q(c)).join(', ')})`,
    '    includeUnknownCountriesAndRegions = $false',
    '  }',
    '}',
    '',
  )
  lines.push('# 3. Policies (skips any that already exist by name)', '$policies = @(')
  policies.forEach((p, i) => {
    const json = JSON.stringify(p.body, null, 2) // single-quoted here-string: no escaping needed
    lines.push(`@'\n${json}\n'@${i < policies.length - 1 ? ',' : ''}`)
  })
  lines.push(
    ')',
    'foreach ($json in $policies) {',
    `  $json = $json.Replace('${BREAK_GLASS}', $bg.Id)`,
    ...(codes.length ? [`  $json = $json.Replace('${COUNTRY_LOCATION}', $loc.Id)`] : []),
    '  $body = $json | ConvertFrom-Json -AsHashtable',
    '  $exists = Get-MgIdentityConditionalAccessPolicy -All | Where-Object DisplayName -eq $body.displayName',
    '  if ($exists) { Write-Host "Exists: $($body.displayName)"; continue }',
    '  New-MgIdentityConditionalAccessPolicy -BodyParameter $body | Out-Null',
    '  Write-Host "Created: $($body.displayName)"',
    '}',
    '',
    'Disconnect-MgGraph | Out-Null',
  )
  return lines.join('\n')
}

export function rolloutPlan(o: Options): string[] {
  return [
    `Create two cloud-only break-glass accounts with FIDO2 keys and add them to “${o.breakGlassGroup || 'CA-Exclude-BreakGlass'}”. Alert on any sign-in by them.`,
    o.enable ? 'You chose to create policies switched on: make sure the break-glass group is populated first.' : 'Run the script: every policy is created in report-only mode, so nothing changes for users yet.',
    'Leave it a week, then review Entra sign-in logs → Conditional Access → Report-only results, and the Conditional Access insights workbook.',
    'Make sure users have registered MFA (Authentication methods → User registration details) before you enforce the all-users MFA policy.',
    'Switch policies on one at a time, admin policies first, legacy-auth block next, then all-users MFA.',
    'Turn off Security defaults once your Conditional Access policies are enforced (the two can’t run together).',
  ]
}
