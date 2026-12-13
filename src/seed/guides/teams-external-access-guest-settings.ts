/**
 * G2: Teams external access and guest settings (baseline). Sources checked 10 Dec 2026 against Microsoft Learn:
 * Manage external meetings and chat with people and organizations using Microsoft identities (external access vs
 * guest access; Users → External access; allow all (default) / allow only specific / block specific domains;
 * unmanaged Teams accounts toggle and inbound checkbox; Skype toggle; blocked users; Set-CsTenantFederationConfiguration
 * parameters; org setting and user policy must both allow), Guest access in Microsoft Teams (what guests can do;
 * Entra, Microsoft 365 Groups and SharePoint settings also needed; Guest Inviter role; up to 12 hours; access reviews;
 * diagnostics link; shared channels alternative), and Turn on or off guest access (Users → Guest access; Calling,
 * Meeting and Messaging settings; what happens when it's turned off).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  external: { title: 'Manage external meetings and chat in Microsoft Teams', url: `${LEARN}/microsoftteams/trusted-organizations-external-meetings-chat` },
  guests: { title: 'Guest access in Microsoft Teams', url: `${LEARN}/microsoftteams/guest-access` },
  setupGuests: { title: 'Turn on or off guest access to Microsoft Teams', url: `${LEARN}/microsoftteams/set-up-guests` },
  fedCmdlet: { title: 'Set-CsTenantFederationConfiguration', url: `${LEARN}/powershell/module/microsoftteams/set-cstenantfederationconfiguration?view=teams-ps` },
}

export const teamsExternalAccessGuestSettings: GuideSeed = {
  slug: 'teams-external-access-guest-settings',
  title: 'Teams external access and guest settings',
  summary: 'Decide who outside your organisation can chat, meet and collaborate with your people in Microsoft Teams: other organisations (external access), unmanaged personal Teams accounts, and guests in your teams, with settings that match how you actually work.',
  outcome: 'By the end your external access, unmanaged-account and guest settings are deliberate choices rather than defaults, guests have sensible permissions, and you’ve tested the configuration.',
  inShort: 'To configure Teams external collaboration, open the Teams admin center → Users → External access and choose whether to allow all external domains (the default), only specific ones, or block specific ones; decide whether people can talk to unmanaged Teams accounts and whether those accounts can start conversations; then in Users → Guest access turn guest access on or off and set guest calling, meeting and messaging permissions. Guests also depend on Microsoft Entra, Microsoft 365 Groups and SharePoint settings.',
  keyPoints: [
    { point: 'External access lets people chat and meet with other organisations; guest access gives outsiders access to your teams and files. They’re separate settings.' },
    { point: 'By default Teams allows all external domains: narrow it to an allow list only if your organisation needs that.' },
    { point: 'Stopping unmanaged (personal) Teams accounts from starting chats cuts a common phishing route without blocking your own outbound chats.' },
    { point: 'Guest access also depends on Entra B2B, Microsoft 365 Groups and SharePoint sharing settings.' },
    { point: 'Both the organisation setting and the user policy must allow external access for it to work.' },
  ],
  guideType: 'baseline',
  category: 'microsoft-365',
  vendors: ['microsoft'],
  product: 'Microsoft Teams',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Included with Microsoft 365 business, enterprise and education plans; guests follow the Microsoft Entra External ID billing model',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Teams admin center, MicrosoftTeams PowerShell module (December 2026)',
  licences: 'Microsoft 365 Business Standard, Enterprise or Education for your users. Guests need no Microsoft 365 licence.',
  roles: [{ role: 'Teams Administrator' }, { role: 'Guest Inviter (to delegate inviting guests without admin rights)' }],
  prerequisites: [
    { item: 'A list of partner domains your people regularly meet or chat with, if you plan an allow list.' },
    { item: 'A decision on whether outsiders should join your teams as guests, or use shared channels instead.' },
  ],
  blastRadius: 'Organisation-wide: changes who can chat, call and meet with your users from outside, and whether guests can reach your teams.',
  productionWarning: 'Switching to an allow list or turning guest access off immediately stops chats and team access for anyone not covered. Existing guests lose access to their teams (but stay listed). Tell team owners first.',
  sceneSlug: 'guide-teams-external-guest',
  variables: [
    { key: 'partnerDomain', label: 'A partner domain', default: 'fabrikam.example', pattern: '^[a-z0-9.-]+\\.[a-z]{2,}$' },
    { key: 'adminUpn', label: 'Your admin sign-in', default: 'admin@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'choose',
      title: 'Pick the right kind of outside collaboration',
      diagramFocus: ['partners', 'guests'],
      why: 'External access is for chats and meetings between organisations; guests get into your teams, channels and files; shared channels share one channel without a guest account. Settings follow from which you need.',
      portal: {
        settings: [
          { setting: 'Chat and meet with other organisations', value: 'External access' },
          { setting: 'Work inside your teams and files', value: 'Guest access' },
          { setting: 'Collaborate in one channel', value: 'Shared channels (no guest account)' },
        ],
      },
      verify: { expected: 'You know which of the three you need, and for which partners.' },
      rollback: 'Nothing to undo: this step is planning only.',
      local: true,
      sources: [S.external, S.guests],
    },
    {
      key: 'domains',
      title: 'Choose which organisations your people can talk to',
      diagramFocus: ['partners', 'tenant'],
      why: 'Allowing all external domains is the default and suits most organisations. A regulated business may need to limit it to named partners.',
      portal: {
        breadcrumb: [{ item: 'Teams admin center' }, { item: 'Users' }, { item: 'External access' }],
        settings: [
          { setting: 'Teams and Skype for Business users in external organizations', value: 'Allow all external domains (default), or Allow only specific external domains, e.g. {{partnerDomain}}' },
          { setting: 'Block specific users from communicating with people in my organization', value: 'Use for known bad senders (up to 200)' },
        ],
      },
      watchOut: 'An allow list stops chats and meetings with every organisation not on it, including new suppliers. Plan how people ask for a domain to be added.',
      verify: { shell: 'powershell', code: 'Connect-MicrosoftTeams\nGet-CsTenantFederationConfiguration | Format-List AllowFederatedUsers, AllowedDomains, BlockedDomains', expected: 'The settings match your choice.' },
      rollback: 'Set it back to Allow all external domains and select Save.',
      sources: [S.external, S.fedCmdlet],
    },
    {
      key: 'unmanaged',
      title: 'Stop unmanaged Teams accounts starting chats',
      diagramFocus: ['unmanaged', 'tenant'],
      why: 'Unmanaged accounts (such as Microsoft Teams free) aren’t tied to any organisation, so anyone can create one with any display name. Blocking inbound contact stops strangers messaging your staff while still letting your people contact such accounts if you allow that.',
      portal: {
        breadcrumb: [{ item: 'Teams admin center' }, { item: 'Users' }, { item: 'External access' }],
        settings: [
          { setting: 'People in my organization can communicate with unmanaged Teams accounts', value: 'On only if people need it' },
          { setting: 'External users with Teams accounts not managed by an organization can contact users in my organization', value: 'Cleared' },
        ],
      },
      powershell: 'Connect-MicrosoftTeams -AccountId {{adminUpn}}\nSet-CsTenantFederationConfiguration -AllowTeamsConsumerInbound $false',
      verify: { shell: 'powershell', code: 'Get-CsTenantFederationConfiguration | Format-List AllowTeamsConsumer, AllowTeamsConsumerInbound', expected: 'AllowTeamsConsumerInbound : False' },
      rollback: 'Set-CsTenantFederationConfiguration -AllowTeamsConsumerInbound $true',
      sources: [S.external, S.fedCmdlet],
    },
    {
      key: 'skype',
      title: 'Decide on Skype users',
      diagramFocus: ['tenant'],
      why: 'This setting allows chat and calls (not meetings) with consumer Skype users. Leave it off unless people need it.',
      portal: {
        breadcrumb: [{ item: 'Users' }, { item: 'External access' }],
        settings: [{ setting: 'Allow users in my organization to communicate with Skype users', value: 'Off unless needed' }],
      },
      verify: { shell: 'powershell', code: 'Get-CsTenantFederationConfiguration | Format-List AllowPublicUsers', expected: 'AllowPublicUsers matches your choice.' },
      rollback: 'Turn the toggle back on and select Save.',
      sources: [S.external],
    },
    {
      key: 'guests',
      title: 'Turn guest access on (or off) deliberately',
      diagramFocus: ['guests', 'tenant'],
      why: 'Guest access lets outsiders join your teams with a guest account in Microsoft Entra ID, covered by your compliance and auditing.',
      portal: {
        breadcrumb: [{ item: 'Teams admin center' }, { item: 'Users' }, { item: 'Guest access' }],
        settings: [
          { setting: 'Guest access', value: 'On if you use guests; otherwise Off' },
          { setting: 'Calling → Make private calls', value: 'Your choice' },
          { setting: 'Meeting → Screen sharing', value: 'Single application (rather than Entire screen)' },
          { setting: 'Messaging → Delete sent messages, Delete chat', value: 'Your choice' },
        ],
      },
      watchOut: 'Turning guest access off doesn’t remove guests: they lose access but stay in teams. Ask owners to remove guest accounts if it’s staying off.',
      verify: { expected: 'Guest access shows the state you chose, with guest permissions saved.' },
      rollback: 'Switch Guest access back and select Save; existing guests regain access.',
      sources: [S.setupGuests],
    },
    {
      key: 'dependencies',
      title: 'Line up the settings guests depend on',
      diagramFocus: ['guests'],
      why: 'Teams guest access only works if Microsoft Entra ID, Microsoft 365 Groups and SharePoint also allow guests. Mismatched settings are the usual reason a guest can join a team but not open its files.',
      portal: {
        settings: [
          { setting: 'Microsoft Entra ID', value: 'External collaboration settings allow invitations, with Conditional Access and MFA for guests as you require' },
          { setting: 'SharePoint and OneDrive', value: 'Sharing allows existing or new guests (see the external sharing guide)' },
          { setting: 'Who can invite', value: 'Team owners, or delegate with the Guest Inviter role' },
          { setting: 'Clean-up', value: 'Microsoft Entra access reviews for guests' },
        ],
      },
      verify: { expected: 'Each dependent setting allows what Teams allows, no more.' },
      rollback: 'Revert the individual setting you changed.',
      sources: [S.guests],
    },
    {
      key: 'test',
      title: 'Test with Microsoft’s diagnostic and a real guest',
      diagramFocus: ['guests', 'partners'],
      why: 'Microsoft’s guest access diagnostic checks the tenant settings in one go; a real test catches what it doesn’t.',
      portal: {
        settings: [
          { setting: 'Diagnostic', value: 'aka.ms/TeamsGuestAccessDiag → Run Tests' },
          { setting: 'Guest test', value: 'Add a test guest to a team; access can take up to 12 hours' },
          { setting: 'External access test', value: 'Chat with someone at {{partnerDomain}}' },
        ],
      },
      verify: { expected: 'The diagnostic passes, the guest can open the team and its files, and the external chat works.' },
      rollback: 'Remove the test guest from the team, and ask a Microsoft Entra admin to delete the guest account.',
      sources: [S.guests],
    },
  ],
  goodLooksLike: [
    { item: 'External access is set deliberately (all domains, or an allow list with a way to request additions).' },
    { item: 'Unmanaged Teams accounts can’t start chats with your users.' },
    { item: 'Guest access matches Entra, Microsoft 365 Groups and SharePoint settings.' },
    { item: 'Guest accounts are reviewed regularly with access reviews.' },
  ],
  related: {
    tools: ['teams-policy-comparer', 'm365-governance-generator', 'sharepoint-permission-planner'],
    walkthroughs: ['conditional-access-evaluation'],
    articles: ['microsoft-365-teams-governance', 'teams-meeting-policy-security-settings'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['sharepoint-onedrive-external-sharing', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'SharePoint and OneDrive external sharing lockdown', href: '/guides/sharepoint-onedrive-external-sharing' },
    { label: 'Teams Policy Comparer', href: '/apps/teams-policy-comparer' },
    { label: 'M365 Naming & Governance Policy Generator', href: '/apps/m365-governance-generator' },
  ],
  faqs: [
    { question: 'What’s the difference between external access and guest access in Teams?', answer: 'External access lets your users chat and meet with people in other organisations. Guest access adds outsiders to your teams, channels and files with a guest account in Microsoft Entra ID.' },
    { question: 'Should I block unmanaged Teams accounts?', answer: 'At least stop them starting conversations with your users: they aren’t tied to any organisation. You can still let your people contact such accounts if they need to.' },
    { question: 'Why can a guest join a team but not open its files?', answer: 'Guest access also depends on SharePoint sharing, Microsoft 365 Groups and Microsoft Entra settings. One of those is usually more restrictive than Teams.' },
    { question: 'What happens if I turn guest access off?', answer: 'Existing guests lose access to their teams but aren’t removed; access returns if you turn it back on. Team owners should remove guest accounts if it stays off.' },
    { question: 'How long does it take for a new guest to get access?', answer: 'Up to 12 hours after being added to a team.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: external meetings and chat page (labels for domains, unmanaged accounts, Skype and blocked users; Set-CsTenantFederationConfiguration parameters; org setting and user policy must both allow), Guest access in Teams (Entra/Groups/SharePoint dependencies, Guest Inviter, 12 hours, access reviews, diagnostic link, shared channels), Turn on or off guest access (Users → Guest access; Calling/Meeting/Messaging labels; effect of turning off). Recommendations (single-application screen sharing; clearing inbound unmanaged contact) are our own advice, framed as choices. Get-CsTenantFederationConfiguration property names per the Set- cmdlet parameters.',
}
