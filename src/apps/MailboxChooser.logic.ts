/** Choose between a shared mailbox, Microsoft 365 group, distribution list, security group, dynamic DL or Team. Pure functions. */

export type Answers = {
  replyAs: boolean // members reply from the shared address
  sharedInbox: boolean // one inbox everyone works from, with read/unread state
  calendar: boolean
  files: boolean
  chat: boolean
  external: boolean // people outside the organisation email it
  permissions: boolean // also used to grant access to resources
  autoMembership: boolean // membership follows attributes such as department
  selfManaged: boolean // members join and leave themselves
  members: number
}

export type Option = 'shared' | 'm365' | 'dl' | 'mesg' | 'dynamic' | 'team'

export const OPTIONS: Record<Option, { name: string; cost: string; complexity: 'Low' | 'Med' | 'High'; pros: string[]; cons: string[]; create: string }> = {
  shared: { name: 'Shared mailbox', cost: 'No licence up to 50 GB (needs one for more storage, archiving or litigation hold)', complexity: 'Low', pros: ['One inbox with shared read/unread state', 'Send As or Send on Behalf of the shared address', 'Own calendar'], cons: ['No files or chat', 'Access managed by admins'], create: 'New-Mailbox -Shared -Name "Support" -PrimarySmtpAddress support@contoso.com\nAdd-MailboxPermission -Identity support@contoso.com -User "Support Team" -AccessRights FullAccess -AutoMapping $true\nAdd-RecipientPermission -Identity support@contoso.com -Trustee "Support Team" -AccessRights SendAs' },
  m365: { name: 'Microsoft 365 group', cost: 'Included with member licences', complexity: 'Med', pros: ['Group inbox and calendar', 'SharePoint site for files, Planner, OneNote', 'Owners manage membership; can add Teams later'], cons: ['Conversations land in a group mailbox, not members’ inboxes, unless they follow', 'Creates a site and resources you must govern'], create: 'New-UnifiedGroup -DisplayName "Project Atlas" -Alias atlas -AccessType Private -Owner owner@contoso.com' },
  dl: { name: 'Distribution list', cost: 'Free', complexity: 'Low', pros: ['Email goes straight to every member’s inbox', 'Simple, familiar, can include external contacts'], cons: ['No shared mailbox, calendar or files', 'Replies come from individuals'], create: 'New-DistributionGroup -Name "All Sales" -PrimarySmtpAddress sales-all@contoso.com -ManagedBy owner@contoso.com' },
  mesg: { name: 'Mail-enabled security group', cost: 'Free', complexity: 'Low', pros: ['Distributes email and grants permissions in one group', 'Works for SharePoint, mailbox and file permissions'], cons: ['Managed in Exchange, not the Entra admin centre', 'Membership changes need admins'], create: 'New-DistributionGroup -Name "Finance Access" -Type Security -PrimarySmtpAddress finance-access@contoso.com' },
  dynamic: { name: 'Dynamic distribution group', cost: 'Free (dynamic Entra groups need P1 instead)', complexity: 'Med', pros: ['Membership updates automatically from attributes such as department or office', 'Nobody forgets to add joiners'], cons: ['Only as good as your directory data', 'Can’t be used for permissions'], create: 'New-DynamicDistributionGroup -Name "London Staff" -RecipientFilter "(Office -eq \'London\') -and (RecipientType -eq \'UserMailbox\')"' },
  team: { name: 'Team (Microsoft Teams)', cost: 'Included with member licences', complexity: 'High', pros: ['Chat, channels, meetings, files and apps in one place', 'Built on a Microsoft 365 group, so it has an inbox and calendar too'], cons: ['Email to the group is hidden from most members by default', 'Heavier to govern: channels, guests, apps, sprawl'], create: 'New-Team -DisplayName "Project Atlas" -MailNickName atlas -Visibility Private -Owner owner@contoso.com' },
}

export function recommend(a: Answers) {
  const score: Record<Option, number> = { shared: 0, m365: 0, dl: 0, mesg: 0, dynamic: 0, team: 0 }
  const why: Record<Option, string[]> = { shared: [], m365: [], dl: [], mesg: [], dynamic: [], team: [] }
  const add = (o: Option, n: number, reason?: string) => { score[o] += n; if (reason && n > 0) why[o].push(reason) }
  if (a.replyAs) { add('shared', 4, 'members need to reply as the shared address'); add('m365', 1); add('dl', -3); add('mesg', -3); add('dynamic', -3) }
  if (a.sharedInbox) { add('shared', 4, 'the team works from one inbox'); add('m365', 2, 'there’s a group inbox'); add('dl', -2); add('dynamic', -2) }
  if (a.calendar) { add('shared', 2, 'it needs a shared calendar'); add('m365', 3, 'it needs a shared calendar'); add('team', 2) }
  if (a.files) { add('m365', 4, 'they share files'); add('team', 4, 'they share files'); add('shared', -2); add('dl', -2) }
  if (a.chat) { add('team', 6, 'they want chat and channels'); add('m365', 1) }
  if (a.external) { add('dl', 1, 'external people email it'); add('shared', 1, 'external people email it'); add('team', -1) }
  if (a.permissions) { add('mesg', 6, 'it also grants access to resources'); add('dl', -2); add('dynamic', -4) }
  if (a.autoMembership) { add('dynamic', 6, 'membership should follow directory attributes'); add('m365', 1) }
  if (a.selfManaged) { add('m365', 2, 'owners can manage membership'); add('team', 2, 'owners can manage membership'); add('dl', 1) }
  if (!a.replyAs && !a.sharedInbox && !a.calendar && !a.files && !a.chat && !a.permissions && !a.autoMembership) add('dl', 5, 'it just needs to reach everyone’s inbox')
  if (a.members > 500) { add('dynamic', 1); add('shared', -1); add('team', -1) }
  const ranked = (Object.keys(score) as Option[]).sort((x, y) => score[y] - score[x])
  return { best: ranked[0], ranked, score, why }
}

export const DEFAULTS: Answers = { replyAs: true, sharedInbox: true, calendar: false, files: false, chat: false, external: true, permissions: false, autoMembership: false, selfManaged: false, members: 8 }
