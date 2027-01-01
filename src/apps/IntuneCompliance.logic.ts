/** Intune device compliance policies (Microsoft Graph v1.0 deviceCompliancePolicy types). Pure functions. */

export type Level = 'basic' | 'standard' | 'strict'
export type Platform = 'windows' | 'macos' | 'ios' | 'android'

export type Spec = {
  level: Level
  windows: boolean
  macos: boolean
  ios: boolean
  android: boolean
  winOs: string
  macOs: string
  iosOs: string
  androidOs: string
  graceHours: number
  mde: boolean
  prefix: string
}

/** Oldest versions still getting security updates in January 2027. Windows 11 24H2 (26100) is for Enterprise and Education; Home and Pro need 25H2 (26200). */
export const DEFAULTS: Spec = {
  level: 'standard', windows: true, macos: true, ios: true, android: true,
  winOs: '10.0.26100', macOs: '15.0', iosOs: '26.0', androidOs: '14.0', graceHours: 24, mde: false, prefix: 'CP',
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  windows: 'Windows 10/11',
  macos: 'macOS',
  ios: 'iOS / iPadOS',
  android: 'Android Enterprise (work profile)',
}

export const ODATA: Record<Platform, string> = {
  windows: '#microsoft.graph.windows10CompliancePolicy',
  macos: '#microsoft.graph.macOSCompliancePolicy',
  ios: '#microsoft.graph.iosCompliancePolicy',
  android: '#microsoft.graph.androidWorkProfileCompliancePolicy',
}

export const LEVELS: Record<Level, { label: string; help: string }> = {
  basic: { label: 'Basic', help: 'Encryption, a screen lock and no jailbroken or rooted devices. A starting point for BYOD.' },
  standard: { label: 'Standard', help: 'Adds minimum OS versions, Secure Boot, antivirus, firewall and stronger passcodes. Suits most corporate devices.' },
  strict: { label: 'Strict', help: 'Adds TPM, longer passcodes, shorter lock times and Defender risk scores. For admins and sensitive data.' },
}

type Row = { key: string; value: unknown; label: string }
const rank: Record<Level, number> = { basic: 0, standard: 1, strict: 2 }
const at = (l: Level, min: Level) => rank[l] >= rank[min]

/** Settings for one platform, as Graph property name, value and a plain-English label. */
export function settings(p: Platform, s: Spec): Row[] {
  const l = s.level
  const len = l === 'strict' ? 8 : 6
  const lock = l === 'strict' ? 5 : 15
  const rows: Row[] = []
  const add = (key: string, value: unknown, label: string) => rows.push({ key, value, label })
  const mde = s.mde && at(l, 'standard')
  const risk = l === 'strict' ? 'secured' : 'low'
  if (p === 'windows') {
    add('bitLockerEnabled', true, 'Require BitLocker')
    add('storageRequireEncryption', true, 'Require encryption of data storage')
    if (at(l, 'standard')) {
      add('secureBootEnabled', true, 'Require Secure Boot')
      add('codeIntegrityEnabled', true, 'Require code integrity')
      add('osMinimumVersion', s.winOs, `Minimum OS version ${s.winOs}`)
      add('activeFirewallRequired', true, 'Require a firewall')
      add('antivirusRequired', true, 'Require antivirus')
      add('antiSpywareRequired', true, 'Require antispyware')
      add('defenderEnabled', true, 'Require Microsoft Defender Antimalware')
      add('rtpEnabled', true, 'Require real-time protection')
    }
    if (at(l, 'strict')) {
      add('tpmRequired', true, 'Require a TPM')
      add('signatureOutOfDate', true, 'Antimalware signatures must be up to date')
    }
    if (mde) {
      add('deviceThreatProtectionEnabled', true, 'Require the device to be at or under the machine risk score')
      add('deviceThreatProtectionRequiredSecurityLevel', risk, `Machine risk score: ${risk === 'secured' ? 'clear' : 'low'} (Microsoft Defender for Endpoint)`)
    }
  }
  if (p === 'macos') {
    add('storageRequireEncryption', true, 'Require FileVault encryption')
    add('passwordRequired', true, 'Require a password')
    add('passwordMinimumLength', len, `Minimum password length ${len}`)
    add('passwordBlockSimple', true, 'Block simple passwords')
    add('passwordMinutesOfInactivityBeforeLock', lock, `Lock after ${lock} minutes`)
    if (at(l, 'standard')) {
      add('osMinimumVersion', s.macOs, `Minimum macOS ${s.macOs}`)
      add('systemIntegrityProtectionEnabled', true, 'Require System Integrity Protection')
      add('firewallEnabled', true, 'Require the firewall')
      add('gatekeeperAllowedAppSource', 'macAppStoreAndIdentifiedDevelopers', 'Gatekeeper: App Store and identified developers')
    }
    if (at(l, 'strict')) add('firewallEnableStealthMode', true, 'Firewall stealth mode')
    if (mde) {
      add('deviceThreatProtectionEnabled', true, 'Require the device to be at or under the threat level')
      add('deviceThreatProtectionRequiredSecurityLevel', risk, `Threat level: ${risk === 'secured' ? 'secured' : 'low'}`)
    }
  }
  if (p === 'ios') {
    add('securityBlockJailbrokenDevices', true, 'Block jailbroken devices')
    add('passcodeRequired', true, 'Require a passcode')
    add('passcodeBlockSimple', true, 'Block simple passcodes')
    add('passcodeMinimumLength', len, `Minimum passcode length ${len}`)
    add('passcodeMinutesOfInactivityBeforeLock', at(l, 'standard') ? lock : 15, `Lock after ${at(l, 'standard') ? lock : 15} minutes`)
    if (at(l, 'standard')) add('osMinimumVersion', s.iosOs, `Minimum iOS ${s.iosOs}`)
    if (mde) {
      add('deviceThreatProtectionEnabled', true, 'Require the device to be at or under the threat level')
      add('deviceThreatProtectionRequiredSecurityLevel', risk, `Threat level: ${risk}`)
    }
  }
  if (p === 'android') {
    add('securityBlockJailbrokenDevices', true, 'Block rooted devices')
    add('storageRequireEncryption', true, 'Require encryption')
    add('passwordRequired', true, 'Require a password')
    add('passwordRequiredType', at(l, 'standard') ? 'numericComplex' : 'numeric', at(l, 'standard') ? 'Numeric complex or stronger' : 'Numeric or stronger')
    add('passwordMinimumLength', len, `Minimum password length ${len}`)
    add('passwordMinutesOfInactivityBeforeLock', lock, `Lock after ${lock} minutes`)
    add('securityRequireSafetyNetAttestationBasicIntegrity', true, 'Play Integrity: basic integrity')
    add('securityRequireGooglePlayServices', true, 'Require Google Play Services')
    if (at(l, 'standard')) {
      add('osMinimumVersion', s.androidOs, `Minimum Android ${s.androidOs}`)
      add('securityRequireSafetyNetAttestationCertifiedDevice', true, 'Play Integrity: certified device')
      add('securityRequireUpToDateSecurityProviders', true, 'Require an up-to-date security provider')
    }
    if (at(l, 'strict')) add('securityPreventInstallAppsFromUnknownSources', true, 'Block apps from unknown sources')
    if (mde) {
      add('deviceThreatProtectionEnabled', true, 'Require the device to be at or under the threat level')
      add('deviceThreatProtectionRequiredSecurityLevel', risk, `Threat level: ${risk}`)
    }
  }
  return rows
}

export const platforms = (s: Spec): Platform[] => (['windows', 'macos', 'ios', 'android'] as Platform[]).filter((p) => s[p])

export function policyName(p: Platform, s: Spec) {
  const pre = s.prefix.trim() || 'CP'
  return `${pre} - ${PLATFORM_LABELS[p].split(' ')[0]} - ${LEVELS[s.level].label}`
}

export function policy(p: Platform, s: Spec) {
  const body: Record<string, unknown> = {
    '@odata.type': ODATA[p],
    displayName: policyName(p, s),
    description: `${LEVELS[s.level].label} compliance baseline generated by techieshelp.com`,
  }
  for (const r of settings(p, s)) body[r.key] = r.value
  // Graph requires one "block" action when you create a compliance policy; the grace period delays non-compliance.
  body.scheduledActionsForRule = [{
    ruleName: 'PasswordRequired',
    scheduledActionConfigurations: [{ actionType: 'block', gracePeriodHours: Math.max(0, Math.round(s.graceHours)), notificationTemplateId: '', notificationMessageCCList: [] }],
  }]
  return body
}

const VERSION_RE = /^\d+(\.\d+){0,3}$/
export function validate(s: Spec): string[] {
  const e: string[] = []
  if (platforms(s).length === 0) e.push('Choose at least one platform.')
  if (s.level !== 'basic') {
    const checks: [Platform, string, string][] = [['windows', s.winOs, 'Windows'], ['macos', s.macOs, 'macOS'], ['ios', s.iosOs, 'iOS'], ['android', s.androidOs, 'Android']]
    for (const [p, v, l] of checks) if (s[p] && !VERSION_RE.test(v.trim())) e.push(`${l} minimum version should look like ${p === 'windows' ? '10.0.26100' : '15.0'}.`)
  }
  if (s.graceHours < 0 || s.graceHours > 8760) e.push('Grace period must be between 0 and 8760 hours.')
  if (/["'`$]/.test(s.prefix)) e.push('Keep quotes and $ out of the name prefix.')
  return e
}

export function toJson(s: Spec): string {
  return JSON.stringify(platforms(s).map((p) => policy(p, s)), null, 2)
}

export function toPowerShell(s: Spec): string {
  const lines = [
    '# Creates Intune compliance policies with Microsoft Graph PowerShell.',
    '# Install-Module Microsoft.Graph.Authentication -Scope CurrentUser',
    "Connect-MgGraph -Scopes 'DeviceManagementConfiguration.ReadWrite.All' -NoWelcome",
    '',
    '# The beta endpoint, because v1.0 has no TPM, firewall, antivirus or Defender settings for Windows and refuses a policy that has them.',
    "$uri = 'https://graph.microsoft.com/beta/deviceManagement/deviceCompliancePolicies'",
    "# Optional: an Entra group ID to assign the policies to. Leave empty to assign them later in the Intune admin centre.",
    "$groupId = ''",
    '',
    '$policies = @(',
  ]
  const ps = platforms(s)
  ps.forEach((p, i) => {
    const json = JSON.stringify(policy(p, s), null, 2).replace(/'/g, "''")
    lines.push(`@'\n${json}\n'@${i < ps.length - 1 ? ',' : ''}`)
  })
  lines.push(
    ')',
    '',
    'foreach ($body in $policies) {',
    "  $created = Invoke-MgGraphRequest -Method POST -Uri $uri -Body $body -ContentType 'application/json'",
    '  Write-Host "Created $($created.displayName) ($($created.id))"',
    '  if ($groupId) {',
    '    $assign = @{ assignments = @(@{ target = @{ \'@odata.type\' = \'#microsoft.graph.groupAssignmentTarget\'; groupId = $groupId } }) } | ConvertTo-Json -Depth 5',
    "    Invoke-MgGraphRequest -Method POST -Uri \"$uri/$($created.id)/assign\" -Body $assign -ContentType 'application/json' | Out-Null",
    '    Write-Host "  assigned to $groupId"',
    '  }',
    '}',
  )
  return lines.join('\n') + '\n'
}

export function toMarkdown(s: Spec): string {
  const out = [`# Intune compliance baseline (${LEVELS[s.level].label})`, '', LEVELS[s.level].help, '']
  for (const p of platforms(s)) {
    out.push(`## ${policyName(p, s)}`, '')
    for (const r of settings(p, s)) out.push(`- ${r.label}`)
    out.push(`- Mark non-compliant after ${s.graceHours} hours`, '')
  }
  out.push('## Tenant settings', '', '- Compliance policy settings: mark devices with no compliance policy assigned as **Not compliant**.', '- Use Conditional Access to require a compliant device for access to Microsoft 365.')
  return out.join('\n') + '\n'
}
