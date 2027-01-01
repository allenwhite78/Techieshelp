/** Joiner, mover and leaver checklists for Microsoft 365 / Entra ID environments, with PowerShell. Pure functions. */

export type Stage = 'joiner' | 'mover' | 'leaver'
export type Inputs = {
  stage: Stage
  upn: string
  manager: string
  role: 'standard' | 'manager' | 'admin' | 'contractor'
  immediate: boolean // hostile or urgent leaver
  systems: string[] // keys from SYSTEMS
  laptop: boolean
  phone: boolean
  licenceSku: string
  groups: string // one per line
  oldGroups: string // mover: groups to remove
}

export const SYSTEMS: { key: string; label: string }[] = [
  { key: 'm365', label: 'Microsoft 365 (mail, Teams, OneDrive)' },
  { key: 'shared', label: 'Shared mailboxes' },
  { key: 'sharepoint', label: 'SharePoint sites' },
  { key: 'vpn', label: 'VPN / remote access' },
  { key: 'erp', label: 'Finance or ERP system' },
  { key: 'crm', label: 'CRM' },
  { key: 'saas', label: 'Other SaaS apps (via SSO)' },
  { key: 'building', label: 'Building access card' },
  { key: 'phone', label: 'Phone number / Teams Phone' },
]

export const DEFAULTS: Inputs = {
  stage: 'leaver', upn: 'alex.taylor@contoso.com', manager: 'sam.jones@contoso.com', role: 'standard', immediate: false,
  systems: ['m365', 'shared', 'sharepoint', 'vpn', 'crm', 'saas', 'building'], laptop: true, phone: true, licenceSku: 'SPE_E3', groups: 'Sales Team\nSales - UK', oldGroups: 'Marketing Team',
}

export type Item = { step: string; owner: 'IT' | 'Manager' | 'HR' | 'Security' | 'Facilities'; when: string }

const has = (i: Inputs, k: string) => i.systems.includes(k)

export function checklist(i: Inputs): Item[] {
  const out: Item[] = []
  const add = (step: string, owner: Item['owner'], when: string) => out.push({ step, owner, when })
  if (i.stage === 'joiner') {
    add('HR confirms start date, job title, department, manager and contract end date (for contractors)', 'HR', '2 weeks before')
    add('Create the account from the HR record (or let HR-driven provisioning create it)', 'IT', '1 week before')
    add(`Assign the licence${i.licenceSku ? ` (${i.licenceSku})` : ''} and add to role groups so access follows the role, not a copy of a colleague`, 'IT', '1 week before')
    if (i.role === 'admin') add('Create a separate admin account; make admin roles eligible in PIM, not permanent', 'Security', '1 week before')
    if (i.role === 'contractor') add('Set an account expiry date matching the contract, and a sponsor', 'IT', '1 week before')
    if (i.laptop) add('Register the laptop in Autopilot and assign it to the user', 'IT', '1 week before')
    if (i.phone) add('Enrol the phone in Intune or set up app protection for a personal device', 'IT', 'Day 1')
    if (has(i, 'shared')) add('Grant shared mailbox access through a group', 'IT', '1 week before')
    if (has(i, 'vpn')) add('Add to the VPN or ZTNA access group', 'IT', '1 week before')
    for (const s of ['erp', 'crm', 'saas']) if (has(i, s)) add(`Request access to ${SYSTEMS.find((x) => x.key === s)!.label} from the system owner`, 'Manager', '1 week before')
    if (has(i, 'building')) add('Issue a building access card', 'Facilities', 'Day 1')
    if (has(i, 'phone')) add('Assign a phone number and calling policy', 'IT', 'Day 1')
    add('Issue a Temporary Access Pass and walk through MFA / passkey registration on day 1', 'IT', 'Day 1')
    add('Security awareness training and acceptable use policy sign-off', 'Manager', 'Week 1')
  }
  if (i.stage === 'mover') {
    add('HR records the new role, department and manager', 'HR', 'Before the move')
    add('Add to the new role groups', 'IT', 'Move date')
    add('Remove old role groups, app roles and shared mailbox access after a short overlap (agree the end date)', 'IT', 'Move date + handover')
    add('New manager reviews and approves all remaining access', 'Manager', 'Move date + 2 weeks')
    if (i.role === 'admin') add('Re-check admin role eligibility; remove roles no longer needed', 'Security', 'Move date')
    if (has(i, 'erp') || has(i, 'crm')) add('System owners remove old permissions in finance, ERP or CRM (these often aren’t group-driven)', 'Manager', 'Move date')
    add('Update licences if the new role needs a different plan', 'IT', 'Move date')
  }
  if (i.stage === 'leaver') {
    if (i.immediate) add('Agree the exact time with HR; disable access while the person is told, not before or long after', 'HR', 'Leaving time')
    add('Block sign-in and revoke all sessions and refresh tokens', 'IT', i.immediate ? 'Immediately' : 'End of last day')
    add('Reset the password and remove MFA methods and registered devices', 'IT', i.immediate ? 'Immediately' : 'End of last day')
    if (i.role === 'admin') add('Remove admin roles and PIM eligibility; rotate any shared or service account credentials they knew', 'Security', 'Immediately')
    if (has(i, 'vpn')) add('Remove VPN access and check for active remote sessions', 'IT', i.immediate ? 'Immediately' : 'End of last day')
    if (i.laptop) add(i.immediate ? 'Remote lock and retire the laptop; collect it' : 'Collect the laptop, then wipe or retire it in Intune', 'IT', 'Last day')
    if (i.phone) add('Retire the phone in Intune (selective wipe of company data if it’s personal)', 'IT', 'Last day')
    if (has(i, 'm365')) add('Convert the mailbox to a shared mailbox, give the manager access and set an automatic reply', 'IT', 'Last day')
    if (has(i, 'm365')) add('Give the manager access to OneDrive files (retained for 30 days by default after deletion)', 'IT', 'Last day')
    if (has(i, 'shared') || has(i, 'sharepoint')) add('Transfer ownership of Teams, groups and sites they own', 'Manager', 'Before last day')
    for (const s of ['erp', 'crm', 'saas']) if (has(i, s)) add(`Remove access in ${SYSTEMS.find((x) => x.key === s)!.label} (check apps not behind SSO)`, 'Manager', 'Last day')
    if (has(i, 'building')) add('Deactivate the building access card', 'Facilities', i.immediate ? 'Immediately' : 'Last day')
    if (has(i, 'phone')) add('Reassign or release the phone number', 'IT', 'Last day')
    add('Remove from all groups and remove licences (after mailbox conversion)', 'IT', 'Last day + 1')
    add('Review the audit log for unusual downloads, forwarding rules or sharing links in the last 30 days', 'Security', i.immediate ? 'Immediately' : 'Last week')
    add('Delete the account after the retention period agreed with HR (e.g. 30–90 days)', 'IT', 'Later')
  }
  return out
}

/** A PowerShell double-quoted string: backtick, $ and " would otherwise be read as code. */
const q = (s: string) => `"${s.replace(/[`$"]/g, '`$&')}"`
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)

export function powershell(i: Inputs): string {
  const u = i.upn.trim() || 'user@contoso.com'
  const m = i.manager.trim() || 'manager@contoso.com'
  const contractor = i.stage === 'joiner' && i.role === 'contractor'
  const devices = i.stage === 'leaver' && (i.laptop || i.phone)
  const scopes = ['User.ReadWrite.All', 'Group.ReadWrite.All', 'Directory.AccessAsUser.All', 'UserAuthenticationMethod.ReadWrite.All', ...(contractor ? ['User-LifeCycleInfo.ReadWrite.All'] : []), ...(devices ? ['DeviceManagementManagedDevices.Read.All', 'DeviceManagementManagedDevices.PrivilegedOperations.All'] : [])]
  const out = ['# Microsoft Graph and Exchange Online PowerShell', `Connect-MgGraph -Scopes ${scopes.map((x) => `"${x}"`).join(',')}`, 'Connect-ExchangeOnline', `$user = Get-MgUser -UserId ${q(u)}`, '']
  if (i.stage === 'joiner') {
    out.push('# Licence and groups')
    if (i.licenceSku) out.push(`$sku = Get-MgSubscribedSku | Where-Object SkuPartNumber -eq ${q(i.licenceSku)}`, 'Set-MgUserLicense -UserId $user.Id -AddLicenses @{SkuId = $sku.SkuId} -RemoveLicenses @()')
    for (const g of lines(i.groups)) out.push(`New-MgGroupMember -GroupId (Get-MgGroup -Filter "displayName eq '${g.replace(/'/g, "''")}'").Id -DirectoryObjectId $user.Id`)
    out.push(`Set-MgUserManagerByRef -UserId $user.Id -BodyParameter @{ "@odata.id" = "https://graph.microsoft.com/v1.0/users/${m}" }`)
    if (contractor) out.push('# Contract end, for Lifecycle Workflows. Setting it needs a Global Administrator.', '$contractEnd = Get-Date "2027-06-30"   # CHANGE THIS to the contract’s end date', 'Update-MgUser -UserId $user.Id -EmployeeLeaveDateTime $contractEnd')
    out.push('', '# Day 1: Temporary Access Pass for passwordless / MFA setup (valid 8 hours, one use)', 'New-MgUserAuthenticationTemporaryAccessPassMethod -UserId $user.Id -BodyParameter @{ lifetimeInMinutes = 480; isUsableOnce = $true }')
  }
  if (i.stage === 'mover') {
    for (const g of lines(i.groups)) out.push(`New-MgGroupMember -GroupId (Get-MgGroup -Filter "displayName eq '${g.replace(/'/g, "''")}'").Id -DirectoryObjectId $user.Id`)
    for (const g of lines(i.oldGroups)) out.push(`Remove-MgGroupMemberByRef -GroupId (Get-MgGroup -Filter "displayName eq '${g.replace(/'/g, "''")}'").Id -DirectoryObjectId $user.Id`)
    out.push(`Set-MgUserManagerByRef -UserId $user.Id -BodyParameter @{ "@odata.id" = "https://graph.microsoft.com/v1.0/users/${m}" }`, '', '# Review what remains', 'Get-MgUserMemberOf -UserId $user.Id -All | ForEach-Object { $_.AdditionalProperties.displayName }')
  }
  if (i.stage === 'leaver') {
    out.push('# 1. Stop access now', 'Update-MgUser -UserId $user.Id -AccountEnabled:$false', 'Revoke-MgUserSignInSession -UserId $user.Id', '', '# 2. Remove MFA methods (keeps attackers from re-registering)', 'Get-MgUserAuthenticationMethod -UserId $user.Id | Where-Object { $_.AdditionalProperties."@odata.type" -ne "#microsoft.graph.passwordAuthenticationMethod" } | ForEach-Object { Write-Host "Remove method $($_.Id) in the Entra admin centre or with the type-specific Remove-MgUserAuthentication* cmdlet" }', '')
    if (has(i, 'm365')) out.push('# 3. Mailbox: convert to shared, give the manager access, set an auto-reply', `Set-Mailbox -Identity ${q(u)} -Type Shared`, `Add-MailboxPermission -Identity ${q(u)} -User ${q(m)} -AccessRights FullAccess -AutoMapping $true`, `Set-MailboxAutoReplyConfiguration -Identity ${q(u)} -AutoReplyState Enabled -ExternalAudience All -ExternalMessage ${q(`I have left the organisation. Please contact ${m}.`)} -InternalMessage ${q(`I have left. Please contact ${m}.`)}`, `Get-InboxRule -Mailbox ${q(u)} | Where-Object { $_.ForwardTo -or $_.RedirectTo -or $_.ForwardAsAttachmentTo } | Format-List Name, ForwardTo, RedirectTo   # check for forwarding`, '')
    out.push('# 4. Remove from groups, then licences', 'Get-MgUserMemberOf -UserId $user.Id -All | Where-Object { $_.AdditionalProperties."@odata.type" -eq "#microsoft.graph.group" } | ForEach-Object { Remove-MgGroupMemberByRef -GroupId $_.Id -DirectoryObjectId $user.Id -ErrorAction SilentlyContinue }', '$skus = (Get-MgUserLicenseDetail -UserId $user.Id).SkuId', 'if ($skus) { Set-MgUserLicense -UserId $user.Id -AddLicenses @() -RemoveLicenses $skus }')
    if (devices) out.push('', '# 5. Devices (Intune): retire or wipe', `Get-MgDeviceManagementManagedDevice -Filter "userPrincipalName eq '${u.replace(/'/g, "''")}'" | Select-Object Id, DeviceName, OperatingSystem`, '# Invoke-MgRetireDeviceManagementManagedDevice -ManagedDeviceId <id>   # company data only', '# Clear-MgDeviceManagementManagedDevice -ManagedDeviceId <id>          # full wipe of a company device')
  }
  return out.join('\n')
}

export function markdown(i: Inputs): string {
  const items = checklist(i)
  const title = { joiner: 'Joiner', mover: 'Mover', leaver: 'Leaver' }[i.stage]
  return [`# ${title} checklist: ${i.upn || 'user'}`, '', `Manager: ${i.manager || '—'} · Role type: ${i.role}${i.stage === 'leaver' && i.immediate ? ' · Immediate leaver' : ''}`, '', '| ✓ | Step | Owner | When |', '|---|---|---|---|', ...items.map((x) => `| ☐ | ${x.step} | ${x.owner} | ${x.when} |`)].join('\n')
}
