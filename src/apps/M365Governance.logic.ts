/** Microsoft 365 groups, Teams and SharePoint governance policy and settings. Pure functions. */

export type Creation = 'everyone' | 'group'
export type Guests = 'allow' | 'existing' | 'none'
export type Sharing = 'ExternalUserAndGuestSharing' | 'ExternalUserSharingOnly' | 'ExistingExternalUserSharingOnly' | 'Disabled'

export type Spec = {
  org: string
  tenant: string
  prefix: string
  suffix: string
  blockedWords: string
  creation: Creation
  creatorsGroup: string
  guests: Guests
  guestOwners: boolean
  expiryDays: number
  expiryContact: string
  minOwners: number
  labels: boolean
  guidelinesUrl: string
  sharing: Sharing
  defaultLink: 'Direct' | 'Internal'
  guestExpiryDays: number
}

export const SAMPLE: Spec = {
  org: 'Contoso', tenant: 'contoso', prefix: 'GRP-[Department]-', suffix: '', blockedWords: 'CEO, Payroll, HR, Legal', creation: 'group', creatorsGroup: 'Teams Creators',
  guests: 'allow', guestOwners: false, expiryDays: 365, expiryContact: 'it-team@contoso.com', minOwners: 2, labels: true, guidelinesUrl: '',
  sharing: 'ExternalUserSharingOnly', defaultLink: 'Direct', guestExpiryDays: 90,
}

export const ATTRIBUTES = ['Department', 'Company', 'Office', 'StateOrProvince', 'CountryOrRegion', 'Title']

export const SHARING_LABELS: Record<Sharing, string> = {
  ExternalUserAndGuestSharing: 'Anyone (including links that need no sign-in)',
  ExternalUserSharingOnly: 'New and existing guests',
  ExistingExternalUserSharingOnly: 'Existing guests only',
  Disabled: 'Only people in your organisation',
}

/** The Entra naming policy string, e.g. GRP-[Department]-[GroupName]. */
export const namingRequirement = (s: Spec) => (s.prefix || s.suffix ? `${s.prefix}[GroupName]${s.suffix}` : '')

/** Fixed text (without attributes) counts towards the 53-character limit. */
export function fixedLength(s: Spec) {
  return (s.prefix + s.suffix).replace(new RegExp(`\\[(${ATTRIBUTES.join('|')})\\]`, 'g'), '').length
}

export function example(s: Spec, name = 'Finance Reporting') {
  const sample: Record<string, string> = { Department: 'Finance', Company: 'Contoso', Office: 'Leeds', StateOrProvince: 'West Yorkshire', CountryOrRegion: 'UK', Title: 'Analyst' }
  return namingRequirement(s).replace('[GroupName]', name).replace(/\[(\w+)\]/g, (_, a: string) => sample[a] ?? a)
}

export const blocked = (s: Spec) => s.blockedWords.split(/[,\n]/).map((w) => w.trim()).filter(Boolean)

export function validate(s: Spec): string[] {
  const e: string[] = []
  const tokens = (s.prefix + s.suffix).match(/\[[^\]]*\]/g) ?? []
  for (const t of tokens) if (!/^\[GroupName\]$/i.test(t) && !ATTRIBUTES.includes(t.slice(1, -1))) e.push(`${t} isn’t a supported attribute. Use ${ATTRIBUTES.map((a) => `[${a}]`).join(', ')}.`)
  if (/\[GroupName\]/i.test(s.prefix + s.suffix)) e.push('Leave [GroupName] out: the prefix and suffix go either side of it.')
  if (fixedLength(s) > 53) e.push('Fixed prefix and suffix text can be at most 53 characters.')
  if (blocked(s).length > 5000) e.push('The blocked words list can hold at most 5,000 words.')
  if (blocked(s).some((w) => /\s/.test(w))) e.push('Blocked words are single words; put phrases in as separate words.')
  if (s.expiryDays !== 0 && s.expiryDays < 30) e.push('Group expiry must be at least 30 days (or 0 for never).')
  if (s.creation === 'group' && !s.creatorsGroup.trim()) e.push('Name the security group that is allowed to create groups.')
  if (s.guidelinesUrl && !/^https:\/\//.test(s.guidelinesUrl)) e.push('The guidelines link should start with https://.')
  if (s.tenant && !/^[a-z0-9-]+$/i.test(s.tenant)) e.push('Tenant name is the part before .onmicrosoft.com, letters, digits and hyphens.')
  if (/['`$"]/.test(s.prefix + s.suffix + s.creatorsGroup + s.expiryContact + s.blockedWords + s.guidelinesUrl)) e.push('Keep quotes and $ out of the values.')
  return e
}

export function groupSettings(s: Spec): [string, string][] {
  const v: [string, string][] = [
    ['EnableGroupCreation', s.creation === 'everyone' ? 'true' : 'false'],
    ['AllowToAddGuests', s.guests === 'allow' ? 'true' : 'false'],
    ['AllowGuestsToAccessGroups', s.guests === 'none' ? 'false' : 'true'],
    ['AllowGuestsToBeGroupOwner', s.guestOwners ? 'true' : 'false'],
    ['EnableMIPLabels', s.labels ? 'true' : 'false'],
  ]
  if (namingRequirement(s)) v.push(['PrefixSuffixNamingRequirement', namingRequirement(s)])
  if (blocked(s).length) v.push(['CustomBlockedWordsList', blocked(s).join(',')])
  if (s.guidelinesUrl) v.push(['UsageGuidelinesUrl', s.guidelinesUrl])
  return v
}

export function toPowerShell(s: Spec): string {
  const tenant = s.tenant.trim() || 'contoso'
  const lines: string[] = [
    '# Microsoft 365 groups and Teams governance settings.',
    '# Needs Microsoft.Graph.Authentication, and for SharePoint the Microsoft.Online.SharePoint.PowerShell module.',
    "Connect-MgGraph -Scopes 'Directory.ReadWrite.All', 'Group.Read.All' -NoWelcome",
    '',
    '# 1. Group creation, guests, naming policy and labels (the Group.Unified directory setting)',
    "$template = (Invoke-MgGraphRequest -Uri 'https://graph.microsoft.com/v1.0/groupSettingTemplates').value | Where-Object displayName -eq 'Group.Unified'",
    '$values = @(',
    ...groupSettings(s).map(([k, v], i, arr) => `  @{ name = '${k}'; value = '${v}' }${i < arr.length - 1 ? ',' : ''}`),
    ')',
  ]
  if (s.creation === 'group') lines.push(
    `$creators = (Invoke-MgGraphRequest -Uri "https://graph.microsoft.com/v1.0/groups?\`$filter=displayName eq '${s.creatorsGroup.trim()}'").value | Select-Object -First 1`,
    `if (-not $creators) { throw 'Group not found: ${s.creatorsGroup.trim()}' }`,
    "$values += @{ name = 'GroupCreationAllowedGroupId'; value = $creators.id }",
  )
  lines.push(
    "$existing = (Invoke-MgGraphRequest -Uri 'https://graph.microsoft.com/v1.0/groupSettings').value | Where-Object templateId -eq $template.id",
    'if ($existing) {',
    "  Invoke-MgGraphRequest -Method PATCH -Uri \"https://graph.microsoft.com/v1.0/groupSettings/$($existing.id)\" -Body (@{ values = $values } | ConvertTo-Json -Depth 4) -ContentType 'application/json'",
    '} else {',
    "  Invoke-MgGraphRequest -Method POST -Uri 'https://graph.microsoft.com/v1.0/groupSettings' -Body (@{ templateId = $template.id; values = $values } | ConvertTo-Json -Depth 4) -ContentType 'application/json'",
    '}',
    '',
  )
  if (s.expiryDays > 0) lines.push(
    `# 2. Expire unused groups after ${s.expiryDays} days. Owners are asked to renew; groups with activity renew automatically.`,
    `$lifecycle = @{ groupLifetimeInDays = ${s.expiryDays}; managedGroupTypes = 'All'; alternateNotificationEmails = '${s.expiryContact.trim()}' } | ConvertTo-Json`,
    "Invoke-MgGraphRequest -Method POST -Uri 'https://graph.microsoft.com/v1.0/groupLifecyclePolicies' -Body $lifecycle -ContentType 'application/json'",
    '',
  )
  else lines.push('# 2. No group expiry policy.', '')
  lines.push(
    '# 3. SharePoint and OneDrive sharing',
    `Connect-SPOService -Url 'https://${tenant}-admin.sharepoint.com'`,
    `Set-SPOTenant -SharingCapability ${s.sharing} -DefaultSharingLinkType ${s.defaultLink} -DefaultLinkPermission View`,
  )
  if (s.sharing !== 'Disabled' && s.guestExpiryDays > 0) lines.push(`Set-SPOTenant -ExternalUserExpirationRequired $true -ExternalUserExpireInDays ${s.guestExpiryDays}`)
  if (s.sharing === 'ExternalUserAndGuestSharing') lines.push('Set-SPOTenant -RequireAnonymousLinksExpireInDays 30 -FileAnonymousLinkType View -FolderAnonymousLinkType View')
  return lines.join('\n') + '\n'
}

export function toMarkdown(s: Spec): string {
  const org = s.org.trim() || 'Our organisation'
  const guests = { allow: 'Owners can invite guests to Teams and groups.', existing: 'Guests already added keep access, but owners can’t add new ones; IT adds guests on request.', none: 'Guests can’t be added to or access Teams and groups.' }[s.guests]
  const out = [
    `# ${org}: Microsoft 365 collaboration governance`, '',
    'This policy covers Microsoft Teams, Microsoft 365 groups and SharePoint sites.', '',
    '## Creating Teams and groups', '',
    s.creation === 'everyone' ? '- Anyone can create a Team or group. Check whether one already exists first.' : `- Only members of **${s.creatorsGroup.trim() || 'the approved creators group'}** can create Teams and groups. Others request one from IT.`,
    `- Every Team and group must have at least **${s.minOwners}** owners from ${org}.`,
    s.labels ? '- Choose a sensitivity label when you create it; the label sets privacy and guest access.' : '',
    s.guidelinesUrl ? `- Read the usage guidelines: ${s.guidelinesUrl}` : '',
    '', '## Naming', '',
    namingRequirement(s) ? `- Names follow the pattern \`${namingRequirement(s)}\`, for example **${example(s)}**. The prefix and suffix are added automatically.` : '- No automatic prefix or suffix. Use clear names that say what the Team is for.',
    blocked(s).length ? `- These words are blocked in names: ${blocked(s).join(', ')}.` : '',
    '', '## Guests and sharing', '',
    `- ${guests}`,
    s.guestOwners ? '- Guests can be owners.' : '- Guests can’t be owners.',
    `- SharePoint and OneDrive external sharing: **${SHARING_LABELS[s.sharing]}**.`,
    `- New sharing links default to **${s.defaultLink === 'Direct' ? 'specific people' : 'people in the organisation'}**.`,
    s.sharing !== 'Disabled' && s.guestExpiryDays > 0 ? `- Guest access to sites expires after ${s.guestExpiryDays} days unless renewed.` : '',
    '', '## Lifecycle', '',
    s.expiryDays > 0 ? `- Groups and Teams expire after **${s.expiryDays} days** without activity. Owners get a renewal email 30, 15 and 1 days before; active groups renew automatically. Deleted groups can be restored for 30 days.` : '- Groups do not expire automatically. Owners review their Teams each year.',
    '- Owners archive Teams when a project ends.',
    '', '## Responsibilities', '',
    '- **Owners** manage membership, guests and content, and respond to access reviews.',
    '- **IT** manages these settings, ownerless groups and requests.',
  ]
  return out.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n').replace(/\n{3,}/g, '\n\n') + '\n'
}
