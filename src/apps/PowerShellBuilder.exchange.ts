/** Exchange Online tasks: mailboxes, resources, groups, contacts, mail flow and reports. */
import { DOMAIN_RE, UPN_RE, bool, csv, csvPath, days, dq, list, mailbox, num, on, q, user, wi, type Task } from './PowerShellBuilder.core'

const name = (placeholder: string, label = 'Display name') => ({ key: 'name', label, type: 'text' as const, placeholder })
const address = (placeholder: string, label = 'Email address') => ({ key: 'address', label, type: 'upn' as const, placeholder })
const dl = { key: 'dl', label: 'Group email address', type: 'upn' as const, placeholder: 'sales-team@contoso.com' }

export const EXCHANGE_TASKS: Task[] = [
  // ---------- Mailboxes ----------
  {
    key: 'create-shared', group: 'Exchange: mailboxes', label: 'Create a shared mailbox', module: 'exo', whatIf: true,
    summary: 'A new shared mailbox, optionally giving people Full Access and Send As straight away.',
    fields: [name('Sales Enquiries'), address('sales@contoso.com'),
      { key: 'members', label: 'Give access to', type: 'multiline', placeholder: 'jane@contoso.com, sam@contoso.com', optional: true, hint: 'Comma or one per line. Gets Full Access and Send As' }],
    check: (v) => (list(v.members).some((m) => !UPN_RE.test(m)) ? { members: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => [
      `New-Mailbox -Shared -Name ${q(v.name)} -DisplayName ${q(v.name)} -PrimarySmtpAddress ${q(v.address)}${wi(o)}`,
      ...list(v.members).flatMap((m) => [
        `Add-MailboxPermission -Identity ${q(v.address)} -User ${q(m)} -AccessRights FullAccess -InheritanceType All${wi(o)}`,
        `Add-RecipientPermission -Identity ${q(v.address)} -Trustee ${q(m)} -AccessRights SendAs -Confirm:$false${wi(o)}`,
      ]),
    ],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.address)} | Select-Object DisplayName, PrimarySmtpAddress, RecipientTypeDetails`],
  },
  {
    key: 'add-alias', group: 'Exchange: mailboxes', label: 'Add or remove an email alias', module: 'exo', removable: true, whatIf: true,
    summary: 'Extra addresses a mailbox receives mail on.',
    fields: [mailbox, { key: 'alias', label: 'Alias', type: 'upn', placeholder: 'enquiries@contoso.com', hint: 'The domain must be an accepted domain' }],
    build: (v, o) => [`Set-Mailbox -Identity ${q(v.mailbox)} -EmailAddresses @{${o.remove ? 'Remove' : 'Add'}=${q('smtp:' + v.alias)}}${wi(o)}`,
      '# For users synced from on-premises AD, change proxyAddresses there instead.'],
    verify: (v) => [`(Get-Mailbox -Identity ${q(v.mailbox)}).EmailAddresses`],
  },
  {
    key: 'primary-smtp', group: 'Exchange: mailboxes', label: 'Change the primary email address', module: 'exo', whatIf: true,
    summary: 'Change the reply address after a name change or rebrand. The old address stays as an alias.',
    fields: [mailbox, { key: 'address', label: 'New primary address', type: 'upn', placeholder: 'jane.smith@contoso.com' }],
    build: (v, o) => [`Set-Mailbox -Identity ${q(v.mailbox)} -WindowsEmailAddress ${q(v.address)}${wi(o)}`,
      '# The sign-in name (UPN) is separate: change it in Entra ID if needed. Synced users must be changed on-premises.'],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.address)} | Select-Object PrimarySmtpAddress, EmailAddresses`],
  },
  {
    key: 'hide-gal', group: 'Exchange: mailboxes', label: 'Hide from the address book', module: 'exo', removable: true, removeLabel: 'Show in the address book again', whatIf: true,
    summary: 'Hide a mailbox or leaver from the global address list.',
    fields: [mailbox],
    build: (v, o) => [`Set-Mailbox -Identity ${q(v.mailbox)} -HiddenFromAddressListsEnabled ${o.remove ? '$false' : '$true'}${wi(o)}`],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object DisplayName, HiddenFromAddressListsEnabled`],
  },
  {
    key: 'archive', group: 'Exchange: mailboxes', label: 'Enable the online archive', module: 'exo', removable: true, removeLabel: 'Disable the archive', whatIf: true,
    summary: 'Turn on the archive mailbox, with optional auto-expanding archiving up to 1.5 TB.',
    fields: [mailbox, { key: 'expand', label: 'Auto-expanding archive', type: 'bool', defaultOff: true, hint: 'Needs Exchange Online Plan 2 or an archiving add-on. Can’t be turned off once on' }],
    build: (v, o) => o.remove
      ? ['# Disabling the archive disconnects it; after 30 days its contents are gone for good.', `Disable-Mailbox -Identity ${q(v.mailbox)} -Archive -Confirm:$false${wi(o)}`]
      : [`Enable-Mailbox -Identity ${q(v.mailbox)} -Archive${wi(o)}`, ...(on(v.expand) ? [`Enable-Mailbox -Identity ${q(v.mailbox)} -AutoExpandingArchive${wi(o)}`] : [])],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object ArchiveStatus, ArchiveGuid, AutoExpandingArchiveEnabled`],
  },
  {
    key: 'litigation-hold', group: 'Exchange: mailboxes', label: 'Litigation hold', module: 'exo', removable: true, removeLabel: 'Take off hold', whatIf: true,
    requires: 'Exchange Online Plan 2, or Plan 1 with Exchange Online Archiving',
    summary: 'Keep everything in a mailbox, including deleted items, indefinitely or for a set time.',
    fields: [mailbox, { key: 'days', label: 'Keep for (days)', type: 'number', placeholder: 'Leave empty for indefinitely', optional: true, min: 1, max: 36500 },
      { key: 'note', label: 'Note shown to the user', type: 'text', optional: true, placeholder: 'Your mailbox is on hold for a legal matter.' }],
    build: (v, o) => o.remove
      ? [`Set-Mailbox -Identity ${q(v.mailbox)} -LitigationHoldEnabled $false${wi(o)}`]
      : [`Set-Mailbox -Identity ${q(v.mailbox)} -LitigationHoldEnabled $true${v.days ? ` -LitigationHoldDuration ${num(v.days, 365, 1)}` : ''}${v.note ? ` -RetentionComment ${q(v.note)}` : ''}${wi(o)}`,
        '# Takes up to 60 minutes to apply.'],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object LitigationHoldEnabled, LitigationHoldDuration, LitigationHoldDate`],
  },
  {
    key: 'retention-policy', group: 'Exchange: mailboxes', label: 'Apply an MRM retention policy', module: 'exo', whatIf: true,
    summary: 'Set which Exchange retention (archive) policy a mailbox uses and process it now.',
    fields: [mailbox, { key: 'policy', label: 'Retention policy', type: 'text', placeholder: 'Default MRM Policy', hint: 'Get-RetentionPolicy lists yours' }],
    build: (v, o) => [`Set-Mailbox -Identity ${q(v.mailbox)} -RetentionPolicy ${q(v.policy)}${wi(o)}`, `Start-ManagedFolderAssistant -Identity ${q(v.mailbox)}`],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object RetentionPolicy`],
  },
  {
    key: 'quota', group: 'Exchange: mailboxes', label: 'Mailbox size limits', module: 'exo', whatIf: true,
    summary: 'Warning, stop-sending and stop-receiving limits for one mailbox.',
    fields: [mailbox,
      { key: 'warn', label: 'Warn at (GB)', type: 'number', placeholder: '45', min: 1, max: 100 },
      { key: 'send', label: 'Stop sending at (GB)', type: 'number', placeholder: '48', min: 1, max: 100 },
      { key: 'receive', label: 'Stop receiving at (GB)', type: 'number', placeholder: '50', min: 1, max: 100, hint: 'Can’t exceed the licence limit (usually 50 or 100 GB)' }],
    check: (v) => {
      const [w, s, r] = [Number(v.warn), Number(v.send), Number(v.receive)]
      return w && s && r && !(w <= s && s <= r) ? { receive: 'Use warn ≤ stop sending ≤ stop receiving' } : {}
    },
    build: (v, o) => [`Set-Mailbox -Identity ${q(v.mailbox)} -IssueWarningQuota ${v.warn}GB -ProhibitSendQuota ${v.send}GB -ProhibitSendReceiveQuota ${v.receive}GB -UseDatabaseQuotaDefaults $false${wi(o)}`],
    verify: (v) => [`Get-Mailbox -Identity ${q(v.mailbox)} | Select-Object IssueWarningQuota, ProhibitSendQuota, ProhibitSendReceiveQuota`],
  },
  {
    key: 'regional', group: 'Exchange: mailboxes', label: 'Language and time zone', module: 'exo', whatIf: true,
    summary: 'Set a mailbox’s language, time zone and default folder names, e.g. for a shared mailbox.',
    fields: [mailbox,
      { key: 'lang', label: 'Language', type: 'select', options: [['en-GB', 'English (UK)'], ['en-US', 'English (US)'], ['fr-FR', 'French'], ['de-DE', 'German'], ['es-ES', 'Spanish'], ['it-IT', 'Italian'], ['nl-NL', 'Dutch'], ['pt-PT', 'Portuguese'], ['pl-PL', 'Polish'], ['sv-SE', 'Swedish'], ['da-DK', 'Danish'], ['nb-NO', 'Norwegian']].map(([value, label]) => ({ value, label })) },
      { key: 'tz', label: 'Time zone', type: 'select', options: [['GMT Standard Time', 'London, Dublin, Lisbon'], ['W. Europe Standard Time', 'Amsterdam, Berlin, Rome, Stockholm'], ['Romance Standard Time', 'Brussels, Copenhagen, Madrid, Paris'], ['Central European Standard Time', 'Sarajevo, Warsaw, Zagreb'], ['Eastern Standard Time', 'US Eastern'], ['Central Standard Time', 'US Central'], ['Pacific Standard Time', 'US Pacific'], ['AUS Eastern Standard Time', 'Sydney, Melbourne'], ['India Standard Time', 'India'], ['Singapore Standard Time', 'Singapore, Kuala Lumpur']].map(([value, label]) => ({ value, label })) },
      { key: 'rename', label: 'Rename default folders to this language', type: 'bool' }],
    build: (v, o) => [`Set-MailboxRegionalConfiguration -Identity ${q(v.mailbox)} -Language ${v.lang} -TimeZone ${q(v.tz)}${on(v.rename) ? ' -LocalizeDefaultFolderName' : ''}${wi(o)}`],
    verify: (v) => [`Get-MailboxRegionalConfiguration -Identity ${q(v.mailbox)}`],
  },
  {
    key: 'recover-items', group: 'Exchange: mailboxes', label: 'Recover deleted items', module: 'exo',
    summary: 'Find and restore items a user deleted, including from Deleted Items after it was emptied.',
    fields: [mailbox, { key: 'subject', label: 'Subject contains', type: 'text', optional: true, placeholder: 'Invoice' }, days('Deleted in the last (days)', 14, 30),
      { key: 'restore', label: 'Restore them (otherwise just list)', type: 'bool', defaultOff: true }],
    build: (v) => {
      const filter = `-Identity ${q(v.mailbox)} -FilterItemType IPM.Note -FilterStartTime (Get-Date).AddDays(-${num(v.days, 14, 1, 30)}) -FilterEndTime (Get-Date)${v.subject ? ` -SubjectContains ${q(v.subject)}` : ''}`
      return [
        `$items = Get-RecoverableItems ${filter} -ResultSize 1000`,
        '$items | Select-Object LastModifiedTime, Subject, OriginalFolder | Format-Table -AutoSize',
        on(v.restore) ? `Restore-RecoverableItems ${filter} -ResultSize 1000` : `# Restore-RecoverableItems ${filter} -ResultSize 1000`,
        '# Change -FilterItemType to IPM.Appointment, IPM.Contact or IPM.Task for other item types.',
      ]
    },
  },
  {
    key: 'inbox-rules', group: 'Exchange: mailboxes', label: 'Review inbox rules', module: 'exo',
    summary: 'List a mailbox’s rules, highlighting ones that forward, redirect or delete: a classic sign of compromise.',
    fields: [mailbox],
    build: (v) => [
      `Get-InboxRule -Mailbox ${q(v.mailbox)} -IncludeHidden |`,
      '  Select-Object Name, Enabled, Priority, ForwardTo, ForwardAsAttachmentTo, RedirectTo, DeleteMessage, MoveToFolder,',
      "    @{n='Suspicious';e={[bool]($_.ForwardTo -or $_.ForwardAsAttachmentTo -or $_.RedirectTo -or $_.DeleteMessage)}} |",
      '  Format-List',
    ],
  },
  {
    key: 'remove-inbox-rule', group: 'Exchange: mailboxes', label: 'Disable or remove an inbox rule', module: 'exo', whatIf: true,
    summary: 'Switch off or delete one rule by name.',
    fields: [mailbox, { key: 'rule', label: 'Rule name', type: 'text', placeholder: 'Move to RSS Feeds' },
      { key: 'action', label: 'Action', type: 'select', options: [{ value: 'disable', label: 'Disable (keep for evidence)' }, { value: 'remove', label: 'Remove' }] }],
    build: (v, o) => [v.action === 'remove'
      ? `Remove-InboxRule -Mailbox ${q(v.mailbox)} -Identity ${q(v.rule)} -Confirm:$false${wi(o)}`
      : `Disable-InboxRule -Mailbox ${q(v.mailbox)} -Identity ${q(v.rule)} -Confirm:$false${wi(o)}`],
    verify: (v) => [`Get-InboxRule -Mailbox ${q(v.mailbox)} -IncludeHidden | Select-Object Name, Enabled`],
  },
  {
    key: 'focused-inbox', group: 'Exchange: mailboxes', label: 'Focused Inbox on or off', module: 'exo', removable: true, removeLabel: 'Turn Focused Inbox back on',
    summary: 'Turn off Focused Inbox for one mailbox, or everyone.',
    fields: [{ ...mailbox, optional: true, hint: 'Leave empty for the whole organisation' }],
    build: (v, o) => [v.mailbox
      ? `Set-FocusedInbox -Identity ${q(v.mailbox)} -FocusedInboxOn ${o.remove ? '$true' : '$false'}`
      : `Set-OrganizationConfig -FocusedInboxOn ${o.remove ? '$true' : '$false'}`],
  },
  {
    key: 'mobile-devices', group: 'Exchange: mailboxes', label: 'Phones syncing a mailbox', module: 'exo',
    summary: 'List the phones and tablets connected to a mailbox, with an optional account-only wipe.',
    fields: [mailbox, { key: 'wipe', label: 'Remove company data from all of them', type: 'bool', defaultOff: true, hint: 'Account-only wipe: removes the mailbox from the device, not personal data' }],
    build: (v) => [
      `$devices = Get-MobileDevice -Mailbox ${q(v.mailbox)}`,
      '$devices | Select-Object FriendlyName, DeviceModel, DeviceOS, ClientType, FirstSyncTime, Identity | Format-Table -AutoSize',
      ...(on(v.wipe) ? ['$devices | ForEach-Object { Clear-MobileDevice -Identity $_.Identity -AccountOnly -Confirm:$false }'] : []),
    ],
  },

  // ---------- Calendars & resources ----------
  {
    key: 'room-mailbox', group: 'Exchange: calendars & resources', label: 'Create a room or equipment mailbox', module: 'exo', whatIf: true,
    summary: 'A bookable room or piece of kit that accepts meetings automatically.',
    fields: [name('Board Room 1'), address('boardroom1@contoso.com'),
      { key: 'kind', label: 'Type', type: 'select', options: [{ value: 'Room', label: 'Room' }, { value: 'Equipment', label: 'Equipment' }] },
      { key: 'capacity', label: 'Capacity', type: 'number', optional: true, placeholder: '12', min: 1, max: 5000 }],
    build: (v, o) => [
      `New-Mailbox -${v.kind === 'Equipment' ? 'Equipment' : 'Room'} -Name ${q(v.name)} -DisplayName ${q(v.name)} -PrimarySmtpAddress ${q(v.address)}${v.capacity ? ` -ResourceCapacity ${v.capacity}` : ''}${wi(o)}`,
      '# Keep the real subject and organiser visible, and decline clashes',
      `Set-CalendarProcessing -Identity ${q(v.address)} -AutomateProcessing AutoAccept -AddOrganizerToSubject $false -DeleteSubject $false -DeleteComments $false -AllowConflicts $false${wi(o)}`,
    ],
    verify: (v) => [`Get-CalendarProcessing -Identity ${q(v.address)} | Select-Object AutomateProcessing, AllowConflicts, BookingWindowInDays`],
  },
  {
    key: 'room-policy', group: 'Exchange: calendars & resources', label: 'Room booking rules', module: 'exo', whatIf: true,
    summary: 'How far ahead and how long a room can be booked, and who can book it.',
    fields: [{ ...mailbox, label: 'Room', placeholder: 'boardroom1@contoso.com' },
      { key: 'window', label: 'Bookable up to (days ahead)', type: 'number', placeholder: '180', min: 1, max: 1080 },
      { key: 'max', label: 'Longest meeting (minutes)', type: 'number', placeholder: '480', min: 1, max: 1440 },
      { key: 'who', label: 'Only these people or groups can book', type: 'text', optional: true, placeholder: 'execs@contoso.com', hint: 'Others can still request it for approval by a delegate' },
      { key: 'recurring', label: 'Allow recurring meetings', type: 'bool' }],
    build: (v, o) => [
      `Set-CalendarProcessing -Identity ${q(v.mailbox)} -BookingWindowInDays ${v.window} -MaximumDurationInMinutes ${v.max} -AllowRecurringMeetings ${bool(v.recurring)}${wi(o)}`,
      ...(v.who ? [`Set-CalendarProcessing -Identity ${q(v.mailbox)} -AllBookInPolicy $false -BookInPolicy ${list(v.who).map(q).join(', ')}${wi(o)}`] : []),
    ],
    verify: (v) => [`Get-CalendarProcessing -Identity ${q(v.mailbox)} | Select-Object BookingWindowInDays, MaximumDurationInMinutes, AllBookInPolicy, BookInPolicy, AllowRecurringMeetings`],
  },
  {
    key: 'room-list', group: 'Exchange: calendars & resources', label: 'Room list for the room finder', module: 'exo', whatIf: true,
    summary: 'Group rooms by building so they show in Outlook’s room finder.',
    fields: [name('London HQ', 'Building or list name'), address('rooms-london@contoso.com', 'List address'),
      { key: 'rooms', label: 'Rooms', type: 'multiline', placeholder: 'boardroom1@contoso.com, boardroom2@contoso.com' }],
    check: (v) => (list(v.rooms).some((m) => !UPN_RE.test(m)) ? { rooms: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => [
      `New-DistributionGroup -Name ${q(v.name)} -PrimarySmtpAddress ${q(v.address)} -RoomList${wi(o)}`,
      ...list(v.rooms).map((r) => `Add-DistributionGroupMember -Identity ${q(v.address)} -Member ${q(r)}${wi(o)}`),
      '# For the newer Places finder, also set the building with Set-PlaceV3 -Identity <room> -Building <name>.',
    ],
  },
  {
    key: 'calendar-report', group: 'Exchange: calendars & resources', label: 'Who can see a calendar', module: 'exo',
    summary: 'Every permission on a calendar, including the default for everyone else.',
    fields: [{ ...mailbox, label: 'Calendar owner' }, { key: 'folder', label: 'Calendar folder name', type: 'text', placeholder: 'Calendar', optional: true }],
    build: (v) => [`Get-MailboxFolderPermission -Identity ${q(`${v.mailbox}:\\${v.folder || 'Calendar'}`)} | Select-Object User, AccessRights, SharingPermissionFlags | Format-Table -AutoSize`],
  },
  {
    key: 'calendar-default', group: 'Exchange: calendars & resources', label: 'What everyone can see in a calendar', module: 'exo', whatIf: true,
    summary: 'Change the Default entry: free/busy only, or more.',
    fields: [{ ...mailbox, label: 'Calendar owner' },
      { key: 'rights', label: 'Everyone in the organisation sees', type: 'select', options: [{ value: 'AvailabilityOnly', label: 'Free/busy only' }, { value: 'LimitedDetails', label: 'Free/busy, subject and location' }, { value: 'Reviewer', label: 'Everything (Reviewer)' }, { value: 'None', label: 'Nothing' }] },
      { key: 'folder', label: 'Calendar folder name', type: 'text', placeholder: 'Calendar', optional: true }],
    build: (v, o) => [`Set-MailboxFolderPermission -Identity ${q(`${v.mailbox}:\\${v.folder || 'Calendar'}`)} -User Default -AccessRights ${v.rights}${wi(o)}`],
  },

  // ---------- Groups & contacts ----------
  {
    key: 'create-dl', group: 'Exchange: groups & contacts', label: 'Create a distribution list', module: 'exo', whatIf: true,
    summary: 'A distribution list or mail-enabled security group, with members and owner.',
    fields: [name('Sales Team'), address('sales-team@contoso.com'),
      { key: 'kind', label: 'Type', type: 'select', options: [{ value: 'Distribution', label: 'Distribution list' }, { value: 'Security', label: 'Mail-enabled security group' }] },
      { key: 'owner', label: 'Owner', type: 'upn', optional: true, placeholder: 'manager@contoso.com' },
      { key: 'members', label: 'Members', type: 'multiline', optional: true, placeholder: 'jane@contoso.com, sam@contoso.com' },
      { key: 'external', label: 'Accept mail from outside the organisation', type: 'bool', defaultOff: true }],
    check: (v) => (list(v.members).some((m) => !UPN_RE.test(m)) ? { members: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => [
      `New-DistributionGroup -Name ${q(v.name)} -DisplayName ${q(v.name)} -PrimarySmtpAddress ${q(v.address)} -Type ${v.kind}${v.owner ? ` -ManagedBy ${q(v.owner)}` : ''}${list(v.members).length ? ` -Members ${list(v.members).map(q).join(', ')}` : ''}${wi(o)}`,
      ...(on(v.external) ? [`Set-DistributionGroup -Identity ${q(v.address)} -RequireSenderAuthenticationEnabled $false${wi(o)}`] : []),
    ],
    verify: (v) => [`Get-DistributionGroupMember -Identity ${q(v.address)} | Select-Object Name, PrimarySmtpAddress`],
  },
  {
    key: 'dl-member', group: 'Exchange: groups & contacts', label: 'Add or remove distribution list members', module: 'exo', removable: true, whatIf: true,
    summary: 'One or many members of a distribution list or mail-enabled security group.',
    fields: [dl, { key: 'members', label: 'Members', type: 'multiline', placeholder: 'jane@contoso.com, sam@contoso.com' }],
    check: (v) => (list(v.members).some((m) => !UPN_RE.test(m)) ? { members: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => list(v.members).map((m) => o.remove
      ? `Remove-DistributionGroupMember -Identity ${q(v.dl)} -Member ${q(m)} -Confirm:$false${wi(o)}`
      : `Add-DistributionGroupMember -Identity ${q(v.dl)} -Member ${q(m)}${wi(o)}`),
    verify: (v) => [`Get-DistributionGroupMember -Identity ${q(v.dl)} -ResultSize Unlimited | Select-Object Name, PrimarySmtpAddress`],
  },
  {
    key: 'dl-export', group: 'Exchange: groups & contacts', label: 'Export distribution list members', module: 'exo',
    summary: 'Members of one list, or every list in the tenant, to CSV.',
    fields: [{ ...dl, optional: true, hint: 'Leave empty for every distribution list' }, csvPath('.\\dl-members.csv')],
    build: (v) => v.dl
      ? [`Get-DistributionGroupMember -Identity ${q(v.dl)} -ResultSize Unlimited |`, '  Select-Object Name, PrimarySmtpAddress, RecipientType |', ...csv(v.path, '.\\dl-members.csv')]
      : ['Get-DistributionGroup -ResultSize Unlimited | ForEach-Object {', '  $g = $_',
        "  Get-DistributionGroupMember -Identity $g.Identity -ResultSize Unlimited | Select-Object @{n='Group';e={$g.PrimarySmtpAddress}}, Name, PrimarySmtpAddress, RecipientType",
        '} |', ...csv(v.path, '.\\dl-members.csv')],
  },
  {
    key: 'dl-external', group: 'Exchange: groups & contacts', label: 'Let outside senders email a group', module: 'exo', removable: true, removeLabel: 'Internal senders only', whatIf: true,
    summary: 'Allow external people to send to a distribution list or Microsoft 365 group.',
    fields: [dl, { key: 'kind', label: 'Group type', type: 'select', options: [{ value: 'dl', label: 'Distribution list' }, { value: 'm365', label: 'Microsoft 365 group' }] }],
    build: (v, o) => [v.kind === 'm365'
      ? `Set-UnifiedGroup -Identity ${q(v.dl)} -RequireSenderAuthenticationEnabled ${o.remove ? '$true' : '$false'}${wi(o)}`
      : `Set-DistributionGroup -Identity ${q(v.dl)} -RequireSenderAuthenticationEnabled ${o.remove ? '$true' : '$false'}${wi(o)}`],
  },
  {
    key: 'dynamic-dl', group: 'Exchange: groups & contacts', label: 'Create a dynamic distribution list', module: 'exo', whatIf: true,
    summary: 'Membership worked out from user attributes, e.g. everyone in Sales in London.',
    fields: [name('All Sales London'), address('sales-london@contoso.com'),
      { key: 'department', label: 'Department is', type: 'text', optional: true, placeholder: 'Sales' },
      { key: 'office', label: 'Office is', type: 'text', optional: true, placeholder: 'London' },
      { key: 'company', label: 'Company is', type: 'text', optional: true, placeholder: 'Contoso Ltd' }],
    check: (v) => (!v.department && !v.office && !v.company ? { department: 'Give at least one condition' } : {}),
    build: (v, o) => {
      const parts = ["(RecipientTypeDetails -eq 'UserMailbox')"]
      if (v.department) parts.push(`(Department -eq '${v.department.replace(/'/g, "''")}')`)
      if (v.office) parts.push(`(Office -eq '${v.office.replace(/'/g, "''")}')`)
      if (v.company) parts.push(`(Company -eq '${v.company.replace(/'/g, "''")}')`)
      return [`New-DynamicDistributionGroup -Name ${q(v.name)} -PrimarySmtpAddress ${q(v.address)} -RecipientFilter ${dq(parts.join(' -and '))}${wi(o)}`,
        '# Membership is recalculated about once a day.']
    },
    verify: (v) => [`Get-DynamicDistributionGroupMember -Identity ${q(v.address)} | Select-Object Name, PrimarySmtpAddress`],
  },
  {
    key: 'm365-group-member', group: 'Exchange: groups & contacts', label: 'Microsoft 365 group members and owners', module: 'exo', removable: true, whatIf: true,
    summary: 'Add or remove members or owners of a Microsoft 365 group (and its team).',
    fields: [{ ...dl, placeholder: 'project-x@contoso.com' }, user,
      { key: 'role', label: 'As', type: 'select', options: [{ value: 'Members', label: 'Member' }, { value: 'Owners', label: 'Owner' }] }],
    build: (v, o) => o.remove
      ? [`Remove-UnifiedGroupLinks -Identity ${q(v.dl)} -LinkType ${v.role} -Links ${q(v.user)} -Confirm:$false${wi(o)}`,
        ...(v.role === 'Owners' ? ['# They stay a member. Remove the Members link as well to take them out completely.'] : [])]
      : [...(v.role === 'Owners' ? ['# Owners must also be members'] : []),
        `Add-UnifiedGroupLinks -Identity ${q(v.dl)} -LinkType Members -Links ${q(v.user)}${wi(o)}`,
        ...(v.role === 'Owners' ? [`Add-UnifiedGroupLinks -Identity ${q(v.dl)} -LinkType Owners -Links ${q(v.user)}${wi(o)}`] : [])],
    verify: (v) => [`Get-UnifiedGroupLinks -Identity ${q(v.dl)} -LinkType ${v.role} | Select-Object Name, PrimarySmtpAddress`],
  },
  {
    key: 'm365-group-hide', group: 'Exchange: groups & contacts', label: 'Hide a Microsoft 365 group', module: 'exo', removable: true, removeLabel: 'Show it again', whatIf: true,
    summary: 'Hide a group (for example one made by Teams) from the address book and Outlook.',
    fields: [{ ...dl, placeholder: 'project-x@contoso.com' }],
    build: (v, o) => [`Set-UnifiedGroup -Identity ${q(v.dl)} -HiddenFromAddressListsEnabled ${o.remove ? '$false' : '$true'} -HiddenFromExchangeClientsEnabled:${o.remove ? '$false' : '$true'}${wi(o)}`],
  },
  {
    key: 'mail-contact', group: 'Exchange: groups & contacts', label: 'Create a mail contact', module: 'exo', whatIf: true,
    summary: 'An external address in the address book, e.g. a supplier to add to lists.',
    fields: [name('Jo Bloggs (Fabrikam)'), { key: 'address', label: 'External address', type: 'upn', placeholder: 'jo@fabrikam.com' },
      { key: 'hide', label: 'Hide from the address book', type: 'bool', defaultOff: true }],
    build: (v, o) => [`New-MailContact -Name ${q(v.name)} -ExternalEmailAddress ${q(v.address)}${wi(o)}`,
      ...(on(v.hide) ? [`Set-MailContact -Identity ${q(v.address)} -HiddenFromAddressListsEnabled $true${wi(o)}`] : [])],
  },

  // ---------- Mail flow ----------
  {
    key: 'external-tag', group: 'Exchange: mail flow', label: 'Flag external email', module: 'exo', removable: true, removeLabel: 'Turn it off', whatIf: true,
    summary: 'Outlook’s built-in External tag, or a warning banner added by a mail flow rule.',
    fields: [{ key: 'how', label: 'How', type: 'select', options: [{ value: 'tag', label: 'Outlook “External” tag (recommended)' }, { value: 'banner', label: 'Warning banner at the top of the message' }] },
      { key: 'allow', label: 'Don’t tag these domains', type: 'text', optional: true, placeholder: 'partner.com, sister-company.com', hint: 'Tag only' }],
    check: (v) => (list(v.allow).some((d) => !DOMAIN_RE.test(d)) ? { allow: 'One or more domains aren’t valid' } : {}),
    build: (v, o) => {
      if (v.how === 'banner') return o.remove
        ? [`Remove-TransportRule -Identity 'External email warning' -Confirm:$false${wi(o)}`]
        : [
          `$html = '<table style="border:1px solid #d97706;background:#fef3c7;width:100%"><tr><td style="padding:6px 10px;font-family:Segoe UI,Arial;font-size:13px;color:#7c2d12"><b>External email.</b> Be careful with links and attachments.</td></tr></table>'`,
          `New-TransportRule -Name 'External email warning' -FromScope NotInOrganization -SentToScope InOrganization -ApplyHtmlDisclaimerLocation Prepend -ApplyHtmlDisclaimerText $html -ApplyHtmlDisclaimerFallbackAction Wrap${wi(o)}`,
        ]
      return [`Set-ExternalInOutlook -Enabled ${o.remove ? '$false' : '$true'}${!o.remove && list(v.allow).length ? ` -AllowList @{Add=${list(v.allow).map(q).join(', ')}}` : ''}${wi(o)}`,
        '# Can take a couple of days to appear in every Outlook client.']
    },
  },
  {
    key: 'block-sender', group: 'Exchange: mail flow', label: 'Block or allow a sender or domain', module: 'exo', removable: true, removeLabel: 'Remove the entry', whatIf: true,
    summary: 'Tenant Allow/Block List entries for an address or a whole domain.',
    fields: [{ key: 'entries', label: 'Addresses or domains', type: 'multiline', placeholder: 'spammer@bad.com, bad-domain.com' },
      { key: 'action', label: 'Action', type: 'select', options: [{ value: 'Block', label: 'Block' }, { value: 'Allow', label: 'Allow (45 days after last use)' }] }],
    check: (v) => (list(v.entries).some((e) => !UPN_RE.test(e) && !DOMAIN_RE.test(e)) ? { entries: 'Use addresses or domains only' } : {}),
    build: (v, o) => o.remove
      ? [`Remove-TenantAllowBlockListItems -ListType Sender -Entries ${list(v.entries).map(q).join(', ')}${wi(o)}`]
      : [v.action === 'Allow'
        ? `New-TenantAllowBlockListItems -ListType Sender -Allow -Entries ${list(v.entries).map(q).join(', ')} -RemoveAfter 45${wi(o)}`
        : `New-TenantAllowBlockListItems -ListType Sender -Block -Entries ${list(v.entries).map(q).join(', ')} -NoExpiration${wi(o)}`,
        ...(v.action === 'Allow' ? ['# Microsoft prefers allows to come from a submission (false positive) so the filters learn.'] : [])],
    verify: () => ['Get-TenantAllowBlockListItems -ListType Sender | Select-Object Value, Action, ExpirationDate'],
  },
  {
    key: 'disclaimer', group: 'Exchange: mail flow', label: 'Email disclaimer on outgoing mail', module: 'exo', removable: true, removeLabel: 'Remove the rule', whatIf: true,
    summary: 'A mail flow rule that adds a footer to mail sent outside the organisation.',
    fields: [{ key: 'name', label: 'Rule name', type: 'text', placeholder: 'External disclaimer' },
      { key: 'text', label: 'Disclaimer', type: 'multiline', placeholder: 'This email and any attachments are confidential…' }],
    build: (v, o) => o.remove
      ? [`Remove-TransportRule -Identity ${q(v.name)} -Confirm:$false${wi(o)}`]
      : [`$html = ${q(`<p style="font-family:Segoe UI,Arial;font-size:11px;color:#666">${(v.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`)}`,
        `New-TransportRule -Name ${q(v.name)} -FromScope InOrganization -SentToScope NotInOrganization -ApplyHtmlDisclaimerLocation Append -ApplyHtmlDisclaimerText $html -ApplyHtmlDisclaimerFallbackAction Wrap${wi(o)}`],
  },
  {
    key: 'dkim', group: 'Exchange: mail flow', label: 'Turn on DKIM for a domain', module: 'exo',
    summary: 'Create the signing keys, show the two CNAME records to publish, then enable.',
    fields: [{ key: 'domain', label: 'Domain', type: 'text', placeholder: 'contoso.com', pattern: { re: DOMAIN_RE, message: 'Use a domain, e.g. contoso.com' } }],
    build: (v) => [
      `if (-not (Get-DkimSigningConfig -Identity ${q(v.domain)} -ErrorAction SilentlyContinue)) { New-DkimSigningConfig -DomainName ${q(v.domain)} -Enabled $false }`,
      '# 1. Publish these two CNAME records in your DNS',
      `Get-DkimSigningConfig -Identity ${q(v.domain)} | Select-Object @{n='Host';e={'selector1._domainkey'}}, @{n='PointsTo';e={$_.Selector1CNAME}}`,
      `Get-DkimSigningConfig -Identity ${q(v.domain)} | Select-Object @{n='Host';e={'selector2._domainkey'}}, @{n='PointsTo';e={$_.Selector2CNAME}}`,
      '',
      '# 2. Once DNS has updated, run:',
      `# Set-DkimSigningConfig -Identity ${q(v.domain)} -Enabled $true`,
    ],
  },
  {
    key: 'allow-forwarding', group: 'Exchange: mail flow', label: 'Allow external forwarding for some people', module: 'exo', whatIf: true,
    summary: 'An outbound spam policy that lets named mailboxes forward outside, keeping it blocked for everyone else.',
    fields: [{ key: 'users', label: 'Mailboxes', type: 'multiline', placeholder: 'jane@contoso.com' }],
    check: (v) => (list(v.users).some((m) => !UPN_RE.test(m)) ? { users: 'One or more addresses aren’t valid' } : {}),
    build: (v, o) => [
      `New-HostedOutboundSpamFilterPolicy -Name 'Allow external forwarding' -AutoForwardingMode On${wi(o)}`,
      `New-HostedOutboundSpamFilterRule -Name 'Allow external forwarding' -HostedOutboundSpamFilterPolicy 'Allow external forwarding' -From ${list(v.users).map(q).join(', ')} -Priority 0${wi(o)}`,
      '# Add people later with Set-HostedOutboundSpamFilterRule -From. Review this list regularly.',
    ],
  },
  {
    key: 'quarantine', group: 'Exchange: mail flow', label: 'Find and release quarantined mail', module: 'exo',
    summary: 'List quarantined messages for a recipient or sender, with an optional release.',
    fields: [{ key: 'recipient', label: 'Recipient', type: 'upn', optional: true, placeholder: 'jane@contoso.com' }, { key: 'sender', label: 'Sender', type: 'upn', optional: true, placeholder: 'invoices@fabrikam.com' },
      days('Received in the last (days)', 7, 30), { key: 'release', label: 'Release them to all recipients', type: 'bool', defaultOff: true }],
    build: (v) => [
      `$msgs = Get-QuarantineMessage -StartReceivedDate (Get-Date).AddDays(-${num(v.days, 7, 1, 30)}) -EndReceivedDate (Get-Date) -PageSize 1000${v.recipient ? ` -RecipientAddress ${q(v.recipient)}` : ''}${v.sender ? ` -SenderAddress ${q(v.sender)}` : ''}`,
      '$msgs | Select-Object ReceivedTime, SenderAddress, RecipientAddress, Subject, QuarantineTypes | Format-Table -AutoSize',
      `${on(v.release) ? '' : '# '}$msgs | Where-Object { -not $_.Released } | ForEach-Object { Release-QuarantineMessage -Identity $_.Identity -ReleaseToAll }`,
    ],
  },
  {
    key: 'mailflow-overview', group: 'Exchange: mail flow', label: 'Mail flow overview', module: 'exo',
    summary: 'Accepted domains, connectors, mail flow rules and DKIM status in one go.',
    fields: [],
    build: () => [
      "Write-Host '== Accepted domains' -ForegroundColor Cyan", 'Get-AcceptedDomain | Select-Object DomainName, DomainType, Default | Format-Table -AutoSize',
      "Write-Host '== Inbound connectors' -ForegroundColor Cyan", 'Get-InboundConnector | Select-Object Name, Enabled, ConnectorType, SenderDomains | Format-Table -AutoSize',
      "Write-Host '== Outbound connectors' -ForegroundColor Cyan", 'Get-OutboundConnector | Select-Object Name, Enabled, SmartHosts, RecipientDomains | Format-Table -AutoSize',
      "Write-Host '== Mail flow rules' -ForegroundColor Cyan", 'Get-TransportRule | Select-Object Priority, Name, State, Mode | Format-Table -AutoSize',
      "Write-Host '== DKIM' -ForegroundColor Cyan", 'Get-DkimSigningConfig | Select-Object Domain, Enabled, Status | Format-Table -AutoSize',
    ],
  },

  // ---------- Reports ----------
  {
    key: 'permission-report', group: 'Exchange: reports', label: 'Mailbox permissions report', module: 'exo',
    summary: 'Every Full Access and Send As grant across all mailboxes, to CSV.',
    fields: [csvPath('.\\mailbox-permissions.csv')],
    build: (v) => [
      '$rows = foreach ($mbx in Get-EXOMailbox -ResultSize Unlimited) {',
      "  Get-EXOMailboxPermission -Identity $mbx.UserPrincipalName | Where-Object { -not $_.IsInherited -and $_.User -notlike 'NT AUTHORITY*' } |",
      "    Select-Object @{n='Mailbox';e={$mbx.UserPrincipalName}}, User, @{n='Right';e={$_.AccessRights -join ','}}",
      "  Get-EXORecipientPermission -Identity $mbx.UserPrincipalName | Where-Object { $_.Trustee -ne 'NT AUTHORITY\\SELF' } |",
      "    Select-Object @{n='Mailbox';e={$mbx.UserPrincipalName}}, @{n='User';e={$_.Trustee}}, @{n='Right';e={'SendAs'}}",
      '}',
      '$rows |', ...csv(v.path, '.\\mailbox-permissions.csv'),
    ],
  },
  {
    key: 'forwarding-report', group: 'Exchange: reports', label: 'Forwarding report', module: 'exo',
    summary: 'Every mailbox that forwards mail, and every inbox rule that forwards or redirects.',
    fields: [{ key: 'rules', label: 'Include inbox rules (slower)', type: 'bool' }],
    build: (v) => [
      "Write-Host '== Mailbox forwarding' -ForegroundColor Cyan",
      'Get-EXOMailbox -ResultSize Unlimited -Properties ForwardingSmtpAddress, ForwardingAddress, DeliverToMailboxAndForward |',
      '  Where-Object { $_.ForwardingSmtpAddress -or $_.ForwardingAddress } |',
      '  Select-Object UserPrincipalName, ForwardingSmtpAddress, ForwardingAddress, DeliverToMailboxAndForward | Format-Table -AutoSize',
      ...(on(v.rules) ? [
        "Write-Host '== Inbox rules that forward' -ForegroundColor Cyan",
        'Get-EXOMailbox -ResultSize Unlimited | ForEach-Object {',
        '  $m = $_.UserPrincipalName',
        '  Get-InboxRule -Mailbox $m -ErrorAction SilentlyContinue | Where-Object { $_.ForwardTo -or $_.ForwardAsAttachmentTo -or $_.RedirectTo } |',
        "    Select-Object @{n='Mailbox';e={$m}}, Name, Enabled, ForwardTo, RedirectTo",
        '} | Format-Table -AutoSize',
      ] : []),
    ],
  },
  {
    key: 'inactive-mailboxes', group: 'Exchange: reports', label: 'Mailboxes nobody uses', module: 'exo',
    summary: 'User mailboxes with no activity for a set number of days: licence clean-up candidates.',
    fields: [days('No activity for (days)', 90, 730), csvPath('.\\inactive-mailboxes.csv')],
    build: (v) => [
      `$cutoff = (Get-Date).AddDays(-${num(v.days, 90, 1, 730)})`,
      'Get-EXOMailbox -RecipientTypeDetails UserMailbox -ResultSize Unlimited |',
      '  Get-EXOMailboxStatistics -Properties LastUserActionTime |',
      '  Where-Object { -not $_.LastUserActionTime -or $_.LastUserActionTime -lt $cutoff } |',
      '  Select-Object DisplayName, LastUserActionTime, TotalItemSize |', ...csv(v.path, '.\\inactive-mailboxes.csv'),
    ],
  },
  {
    key: 'shared-licence-check', group: 'Exchange: reports', label: 'Shared mailboxes that need a licence', module: 'exo',
    summary: 'Shared mailboxes over 50 GB, or with an archive or hold, which must be licensed.',
    fields: [],
    build: () => [
      'Get-EXOMailbox -RecipientTypeDetails SharedMailbox -ResultSize Unlimited -Properties ArchiveStatus, LitigationHoldEnabled, InPlaceHolds | ForEach-Object {',
      '  $s = Get-EXOMailboxStatistics -Identity $_.UserPrincipalName',
      "  [pscustomobject]@{ Mailbox = $_.UserPrincipalName; SizeGB = [math]::Round(([long]($s.TotalItemSize.ToString() -replace '^.*\\(|,| bytes\\)$', '')) / 1GB, 1); Archive = $_.ArchiveStatus; Hold = $_.LitigationHoldEnabled -or [bool]$_.InPlaceHolds }",
      "} | Where-Object { $_.SizeGB -gt 50 -or $_.Archive -eq 'Active' -or $_.Hold } | Format-Table -AutoSize",
    ],
  },
]
