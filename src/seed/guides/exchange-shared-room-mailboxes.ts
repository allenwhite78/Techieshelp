/**
 * G2: Shared mailboxes and room and resource mailboxes (deploy). Sources checked 10 Dec 2026 against Microsoft Learn:
 * About shared mailboxes (no licence up to 50 GB; Plan 2 for 100 GB, archive or litigation hold; users need their
 * own licensed mailbox; block sign-in and keep it blocked; internal users only; max 25 users; can't stop deletion),
 * Shared mailboxes in Exchange Online (EAC path, New-Mailbox -Shared, Full Access needs Send As or Send on Behalf to
 * send, Send on Behalf only via Set-Mailbox, groups as permission holders), Add-RecipientPermission (SendAs; trustee
 * can be a security group; cloud only), and Manage resource mailboxes (room vs equipment, EAC Resources,
 * New-Mailbox -Room/-Equipment, Set-CalendarProcessing parameters, -ResourceCapacity).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  about: { title: 'About shared mailboxes', url: `${LEARN}/microsoft-365/admin/email/about-shared-mailboxes` },
  shared: { title: 'Shared mailboxes in Exchange Online', url: `${LEARN}/exchange/collaboration-exo/shared-mailboxes` },
  sendAs: { title: 'Add-RecipientPermission', url: `${LEARN}/powershell/module/exchangepowershell/add-recipientpermission?view=exchange-ps` },
  resources: { title: 'Manage resource mailboxes in Exchange Online', url: `${LEARN}/exchange/recipients-in-exchange-online/manage-resource-mailboxes` },
  connect: { title: 'Connect to Exchange Online PowerShell', url: `${LEARN}/powershell/exchange/connect-to-exchange-online-powershell` },
}

export const exchangeSharedRoomMailboxes: GuideSeed = {
  slug: 'exchange-shared-room-mailboxes',
  title: 'Shared mailboxes and room and resource mailboxes',
  summary: 'Set up a shared mailbox the right way (no licence, sign-in blocked, access through a group so joiners and leavers are one change) and a bookable meeting room that accepts or declines meetings on its own, with optional approval for rooms that need it.',
  outcome: 'By the end you have a shared mailbox that a security group can open and send from, with its account sign-in blocked, and a room mailbox that books itself, with capacity and booking limits set.',
  inShort: 'To create a shared mailbox in Exchange Online, use Recipients → Mailboxes → Add a shared mailbox (or New-Mailbox -Shared), grant a mail-enabled security group Full Access (Add-MailboxPermission) and Send As (Add-RecipientPermission), then block sign-in for its account. No licence is needed up to 50 GB. For a meeting room, use Recipients → Resources → Add a room resource (or New-Mailbox -Room), set its capacity, and use Set-CalendarProcessing -AutomateProcessing AutoAccept so it books itself.',
  keyPoints: [
    { point: 'A shared mailbox needs no licence up to 50 GB, but everyone who opens it needs their own licensed mailbox.' },
    { point: 'Always block sign-in for a shared mailbox’s account and keep it blocked.' },
    { point: 'Full Access lets people read; they also need Send As or Send on Behalf to send.' },
    { point: 'Grant access to a group, so joiners and leavers are a membership change, not a mailbox change.' },
    { point: 'Over 25 people, external users or stopping deletions? Use a Microsoft 365 group instead.' },
  ],
  guideType: 'deploy',
  category: 'microsoft-365',
  vendors: ['microsoft'],
  product: 'Exchange Online',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'No licence for shared or resource mailboxes up to 50 GB; Exchange Online Plan 2 for a 100 GB shared mailbox, archiving or litigation hold',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Exchange admin center, Exchange Online PowerShell module (December 2026)',
  licences: 'Each person who uses the shared mailbox needs a licensed Exchange Online mailbox. The shared and room mailboxes themselves don’t need a licence up to 50 GB.',
  roles: [{ role: 'Exchange Administrator (or Exchange Recipient Administrator)' }, { role: 'User Administrator, to block sign-in for the shared mailbox account' }],
  prerequisites: [
    { item: 'A mail-enabled security group for the people who share the mailbox, for example {{groupName}}.' },
    { item: 'The Exchange Online PowerShell module, if you’d rather script it.' },
  ],
  blastRadius: 'Creates new mailboxes and grants a group access to them. Nothing existing changes.',
  sceneSlug: 'guide-exchange-shared-room',
  variables: [
    { key: 'sharedName', label: 'Shared mailbox display name', default: 'Sales enquiries', pattern: '^[A-Za-z0-9 &._()-]{2,64}$' },
    { key: 'sharedAlias', label: 'Shared mailbox alias', default: 'sales', pattern: '^[a-z0-9._-]{1,64}$' },
    { key: 'domain', label: 'Email domain', default: 'contoso.example', pattern: '^[a-z0-9.-]+\\.[a-z]{2,}$' },
    { key: 'groupName', label: 'Mail-enabled security group', default: 'Sales team', pattern: '^[A-Za-z0-9 ._()-]{2,64}$' },
    { key: 'roomName', label: 'Room display name', default: 'Conference Room 1', pattern: '^[A-Za-z0-9 ._()-]{2,64}$' },
    { key: 'roomAlias', label: 'Room alias', default: 'confroom1', pattern: '^[a-z0-9._-]{1,64}$' },
    { key: 'capacity', label: 'Room capacity (people)', default: '12', pattern: '^[1-9][0-9]{0,3}$' },
    { key: 'adminUpn', label: 'Your admin sign-in', default: 'admin@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'choose',
      title: 'Check a shared mailbox is the right thing',
      diagramFocus: ['shared'],
      why: 'Shared mailboxes suit a small internal team answering one address. Some needs fit a Microsoft 365 group better, and switching later is work.',
      portal: {
        settings: [
          { setting: 'More than 25 people at once', value: 'Use a Microsoft 365 group' },
          { setting: 'People outside your organisation', value: 'Use a Microsoft 365 group' },
          { setting: 'Must stop people deleting messages', value: 'Use a Microsoft 365 group' },
          { setting: 'Otherwise', value: 'A shared mailbox' },
        ],
      },
      verify: { expected: 'You’ve confirmed a shared mailbox fits (the Mailbox Type Chooser can help).' },
      rollback: 'Nothing to undo: this step is planning only.',
      local: true,
      sources: [S.about],
    },
    {
      key: 'create-shared',
      title: 'Create the shared mailbox',
      diagramFocus: ['shared'],
      why: 'Creating it as a shared mailbox (not a user mailbox) is what means it needs no licence up to 50 GB.',
      portal: {
        breadcrumb: [{ item: 'Exchange admin center' }, { item: 'Recipients' }, { item: 'Mailboxes' }, { item: 'Add a shared mailbox' }],
        settings: [
          { setting: 'Display name', value: '{{sharedName}}' },
          { setting: 'Email address', value: '{{sharedAlias}}@{{domain}}' },
          { setting: 'Alias', value: '{{sharedAlias}}' },
        ],
      },
      powershell: "Connect-ExchangeOnline -UserPrincipalName {{adminUpn}}\nNew-Mailbox -Shared -Name '{{sharedName}}' -DisplayName '{{sharedName}}' -Alias {{sharedAlias}} -PrimarySmtpAddress {{sharedAlias}}@{{domain}}",
      verify: { shell: 'powershell', code: "Get-Mailbox -Identity {{sharedAlias}} | Format-List DisplayName, PrimarySmtpAddress, RecipientTypeDetails", expected: 'RecipientTypeDetails : SharedMailbox' },
      rollback: "Remove-Mailbox -Identity {{sharedAlias}}",
      sources: [S.shared, S.connect],
    },
    {
      key: 'permissions',
      title: 'Give the group Full Access and Send As',
      diagramFocus: ['group', 'shared'],
      why: 'Full Access lets people open the mailbox; Send As lets them send from it. Granting both to a group means staff changes never touch the mailbox.',
      portal: {
        breadcrumb: [{ item: 'Recipients' }, { item: 'Mailboxes' }, { item: '{{sharedName}}' }, { item: 'Delegation' }],
        settings: [
          { setting: 'Read and manage (Full Access)', value: '{{groupName}}' },
          { setting: 'Send as', value: '{{groupName}}' },
        ],
      },
      powershell: "Add-MailboxPermission -Identity {{sharedAlias}} -User '{{groupName}}' -AccessRights FullAccess -InheritanceType All\nAdd-RecipientPermission -Identity {{sharedAlias}} -Trustee '{{groupName}}' -AccessRights SendAs -Confirm:$false",
      watchOut: 'Send on Behalf (the message says “on behalf of”) can’t be granted in the admin center: use Set-Mailbox -GrantSendOnBehalfTo if you want it instead of Send As.',
      verify: { shell: 'powershell', code: "Get-MailboxPermission -Identity {{sharedAlias}} | Where-Object { $_.User -like '*{{groupName}}*' }\nGet-RecipientPermission -Identity {{sharedAlias}} -Trustee '{{groupName}}'", expected: 'FullAccess and SendAs for {{groupName}}.' },
      rollback: "Remove-MailboxPermission -Identity {{sharedAlias}} -User '{{groupName}}' -AccessRights FullAccess -Confirm:$false\nRemove-RecipientPermission -Identity {{sharedAlias}} -Trustee '{{groupName}}' -AccessRights SendAs -Confirm:$false",
      sources: [S.shared, S.sendAs],
    },
    {
      key: 'block',
      title: 'Block sign-in for the shared mailbox account',
      diagramFocus: ['shared'],
      why: 'Every shared mailbox has a user account behind it. Microsoft says to block its sign-in and keep it blocked, so nobody can sign in as the mailbox directly.',
      portal: {
        breadcrumb: [{ item: 'Microsoft 365 admin center' }, { item: 'Users' }, { item: 'Active users' }, { item: '{{sharedName}}' }, { item: 'Block sign-in' }],
        settings: [{ setting: 'Block this user from signing in', value: 'On' }],
      },
      verify: { expected: 'The account shows as Sign-in blocked; group members can still open the mailbox in Outlook.' },
      rollback: 'Don’t: a shared mailbox account should stay blocked.',
      sources: [S.about],
    },
    {
      key: 'room',
      title: 'Create a room mailbox',
      diagramFocus: ['room'],
      why: 'A room mailbox lets people add the room to a meeting like a person, and see when it’s free.',
      portal: {
        breadcrumb: [{ item: 'Exchange admin center' }, { item: 'Recipients' }, { item: 'Resources' }, { item: 'Add a room resource' }],
        settings: [
          { setting: 'Name', value: '{{roomName}}' },
          { setting: 'Resource email address', value: '{{roomAlias}}@{{domain}}' },
          { setting: 'Capacity', value: '{{capacity}}' },
        ],
      },
      powershell: "New-Mailbox -Name '{{roomName}}' -Room -DisplayName '{{roomName}}' -Alias {{roomAlias}} -PrimarySmtpAddress {{roomAlias}}@{{domain}}\nSet-Mailbox -Identity {{roomAlias}} -ResourceCapacity {{capacity}}",
      watchOut: 'Use an equipment mailbox (-Equipment) for things that move, like a projector or pool car.',
      verify: { shell: 'powershell', code: 'Get-Mailbox -Identity {{roomAlias}} | Format-List DisplayName, RecipientTypeDetails, ResourceCapacity', expected: 'RecipientTypeDetails : RoomMailbox and ResourceCapacity : {{capacity}}' },
      rollback: 'Remove-Mailbox -Identity {{roomAlias}}',
      sources: [S.resources],
    },
    {
      key: 'booking',
      title: 'Let the room book itself',
      diagramFocus: ['room', 'calendar'],
      why: 'With AutoAccept the room accepts a meeting when it’s free and declines when it isn’t, so nobody has to manage its calendar.',
      powershell: "Set-CalendarProcessing -Identity {{roomAlias}} -AutomateProcessing AutoAccept -MaximumDurationInMinutes 540",
      portal: {
        breadcrumb: [{ item: 'Resources' }, { item: '{{roomName}}' }, { item: 'Booking' }],
        settings: [
          { setting: 'Booking requests', value: 'Accept or decline automatically' },
          { setting: 'Maximum duration (hours)', value: '9' },
          { setting: 'Booking window (days)', value: '180 (the default)' },
        ],
      },
      verify: { shell: 'powershell', code: 'Get-CalendarProcessing -Identity {{roomAlias}} | Format-List AutomateProcessing, MaximumDurationInMinutes', expected: 'AutomateProcessing : AutoAccept' },
      rollback: 'Set-CalendarProcessing -Identity {{roomAlias}} -AutomateProcessing AutoUpdate',
      sources: [S.resources],
    },
    {
      key: 'approval',
      title: 'Optional: require approval for special rooms',
      diagramFocus: ['room', 'delegate'],
      why: 'For a boardroom or lecture theatre, requests can go to a delegate who approves them, instead of being accepted automatically.',
      powershell: "Set-CalendarProcessing -Identity {{roomAlias}} -AllBookInPolicy $false -AllRequestInPolicy $true -ResourceDelegates {{adminUpn}}",
      verify: { shell: 'powershell', code: 'Get-CalendarProcessing -Identity {{roomAlias}} | Format-List AllBookInPolicy, AllRequestInPolicy, ResourceDelegates', expected: 'AllBookInPolicy False, AllRequestInPolicy True, and your delegate listed.' },
      rollback: 'Set-CalendarProcessing -Identity {{roomAlias}} -AllBookInPolicy $true -AllRequestInPolicy $false -ResourceDelegates $null',
      sources: [S.resources],
    },
    {
      key: 'test',
      title: 'Test both from Outlook',
      diagramFocus: ['shared', 'room'],
      why: 'A quick test as a group member catches a missed permission before the team relies on it.',
      portal: {
        settings: [
          { setting: 'As a member of {{groupName}}', value: 'Open {{sharedName}} in Outlook and send a test from {{sharedAlias}}@{{domain}}' },
          { setting: 'Book {{roomName}}', value: 'A free slot is accepted; an overlapping one is declined' },
        ],
      },
      verify: { expected: 'The test message arrives from {{sharedAlias}}@{{domain}}, and the room accepts a free slot.' },
      rollback: 'Nothing to undo: delete the test meeting.',
      sources: [S.shared, S.resources],
    },
  ],
  goodLooksLike: [
    { item: 'Shared mailboxes are unlicensed (unless over 50 GB or on hold), with sign-in blocked.' },
    { item: 'Access is granted to groups, not to individual people.' },
    { item: 'Every room has a capacity and books itself; special rooms go to a delegate.' },
  ],
  teardown: 'To remove what you created:\n\nRemove-Mailbox -Identity {{sharedAlias}}\nRemove-Mailbox -Identity {{roomAlias}}\n\nDeleted mailboxes can be recovered for a limited time. Export anything you need from the shared mailbox first.',
  related: {
    tools: ['mailbox-type-chooser', 'powershell-admin-builder', 'm365-license-matrix'],
    walkthroughs: ['mail-flow-spf-dkim-dmarc'],
    articles: ['shared-mailbox-vs-group-vs-distribution-list'],
    cheatSheets: ['exchange-online-powershell'],
    guides: ['exchange-online-spf-dkim-dmarc', 'defender-office-365-preset-policies'],
  },
  nextSteps: [
    { label: 'Shared Mailbox vs Group vs DL Chooser', href: '/apps/mailbox-type-chooser' },
    { label: 'M365 & Exchange PowerShell Builder', href: '/apps/powershell-admin-builder' },
    { label: 'Defender for Office 365 preset security policies', href: '/guides/defender-office-365-preset-policies' },
  ],
  faqs: [
    { question: 'Does a shared mailbox need a licence?', answer: 'Not up to 50 GB. It needs an Exchange Online Plan 2 licence to grow to 100 GB, or for in-place archiving or litigation hold (Plan 1 plus Exchange Online Archiving also works for those two).' },
    { question: 'Why can people read the shared mailbox but not send from it?', answer: 'Full Access only lets them open it. They also need Send As or Send on Behalf permission to send.' },
    { question: 'Should I block sign-in for a shared mailbox?', answer: 'Yes. Microsoft says to always block sign-in for the shared mailbox’s account and keep it blocked; people use their own accounts to open it.' },
    { question: 'How many people can use a shared mailbox?', answer: 'Microsoft supports up to 25 at a time. For more, use a Microsoft 365 group.' },
    { question: 'How do I make a meeting room accept bookings automatically?', answer: 'Run Set-CalendarProcessing -AutomateProcessing AutoAccept on the room mailbox, or choose to accept or decline automatically in its booking settings.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: About shared mailboxes (licensing and limits verbatim; block sign-in; 25 users; internal only; deletion can’t be prevented), Shared mailboxes in Exchange Online (EAC path; New-Mailbox -Shared; Full Access needs Send As/on Behalf; Send on Behalf via Set-Mailbox only; group as permission holder), Add-RecipientPermission (SendAs; security groups as trustees; cloud only), Manage resource mailboxes (EAC Resources; New-Mailbox -Room/-Equipment; Set-CalendarProcessing AutomateProcessing, MaximumDurationInMinutes, AllBookInPolicy/AllRequestInPolicy/ResourceDelegates; -ResourceCapacity; booking window default 180 days). The EAC Delegation tab and the Booking blade labels are as they appear in the new EAC; the M365 admin center Block sign-in path is the standard Active users action. Rollback to AutoUpdate uses the cmdlet’s other documented value.',
}
