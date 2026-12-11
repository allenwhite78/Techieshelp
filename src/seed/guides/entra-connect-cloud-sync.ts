/**
 * G2: Microsoft Entra Cloud Sync (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Cloud Sync
 * prerequisites (Hybrid Identity Administrator; Domain or Enterprise Admin to create the gMSA; domain-joined Windows
 * Server, not Server Core, tier 0, 4 GB RAM, .NET 4.7.1+; TLS 1.2 before installing; outbound 80/443 (8080 optional);
 * PowerShell execution policy Undefined or RemoteSigned; three active agents recommended), the single-forest tutorial
 * (Entra ID → Entra Connect → Cloud sync → Agents → Download on-premises agent; Create gMSA (provAgentgMSA$); New
 * configuration → AD to Microsoft Entra ID sync; agent status active; both services Running; sync can take a few
 * hours), configure (scope All users / Selected security groups / Selected organizational units; password hash sync;
 * accidental deletion threshold and notification email; Test; Enable configuration) and provision on demand (enter a
 * user's distinguished name → Provision; four green check marks).
 */
import type { GuideSeed } from '.'

const CS = 'https://learn.microsoft.com/en-us/entra/identity/hybrid/cloud-sync'
const S = {
  what: { title: 'What is Microsoft Entra Cloud Sync?', url: `${CS}/what-is-cloud-sync` },
  prereq: { title: 'Prerequisites for Microsoft Entra Cloud Sync', url: `${CS}/how-to-prerequisites` },
  tutorial: { title: 'Tutorial: Integrate a single forest with a single Microsoft Entra tenant', url: `${CS}/tutorial-single-forest` },
  configure: { title: 'Create a new configuration for Microsoft Entra Cloud Sync', url: `${CS}/how-to-configure` },
  ondemand: { title: 'On-demand provisioning in Microsoft Entra Cloud Sync', url: `${CS}/how-to-on-demand-provision` },
}

export const entraConnectCloudSync: GuideSeed = {
  slug: 'entra-connect-cloud-sync',
  title: 'Microsoft Entra Cloud Sync',
  summary: 'Sync users and groups from on-premises Active Directory to Microsoft Entra ID with Cloud Sync, the lightweight agent: prepare a tier-0 server, install the agent with a group managed service account, scope the first configuration to a pilot OU, test one user on demand, then enable it and add more agents for resilience.',
  outcome: 'By the end the users in your pilot OU appear in Microsoft Entra ID with their on-premises passwords (through password hash sync), and you have a safe pattern for widening the scope.',
  inShort: 'To set up Microsoft Entra Cloud Sync, enable TLS 1.2 on a domain-joined Windows Server (not Server Core), then in the Microsoft Entra admin center go to Entra ID → Entra Connect → Cloud sync → Agents and download the on-premises agent. Install it with a new group managed service account, create a configuration under New configuration → AD to Microsoft Entra ID sync, scope it to a pilot OU, test with Provision on demand, then select Enable configuration. Microsoft recommends three active agents.',
  keyPoints: [
    { point: 'Install the agent on a tier-0, domain-joined Windows Server with Desktop Experience (Server Core isn’t supported).' },
    { point: 'Turn on TLS 1.2 before installing, and allow outbound 80 and 443.' },
    { point: 'Let the installer create the group managed service account (provAgentgMSA$).' },
    { point: 'Scope the first configuration to a pilot OU and test one user with Provision on demand.' },
    { point: 'Run three active agents for resilience, as Microsoft recommends.' },
  ],
  guideType: 'deploy',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra Cloud Sync',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Uses your Microsoft Entra ID subscription; you also need Windows Servers to run the agents',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center, Windows Server 2016 to 2025 with Desktop Experience (December 2026)',
  licences: 'Microsoft Entra ID. Provisioning back to AD DS needs Entra ID P1.',
  roles: [{ role: 'Hybrid Identity Administrator (not a guest account)' }, { role: 'Domain Administrator or Enterprise Administrator, once, to create the group managed service account' }],
  prerequisites: [
    { item: 'A domain-joined Windows Server (Desktop Experience) with at least 4 GB RAM and .NET Framework 4.7.1 or later, treated as tier 0.' },
    { item: 'Outbound HTTPS (443) and port 80 to Microsoft’s endpoints from that server.' },
    { item: 'Your UPN suffix ({{upnSuffix}}) added and verified as a custom domain in Microsoft Entra ID.' },
    { item: 'A pilot OU, for example {{pilotOu}}, with a few test users.' },
    { item: 'Cloud-only emergency access accounts in place.' },
  ],
  blastRadius: 'Users and groups in the configuration’s scope are created or updated in Microsoft Entra ID. A too-wide scope or wrong OU can create, change or soft-delete many cloud objects.',
  productionWarning: 'If Microsoft Entra Connect Sync already syncs these objects, don’t point Cloud Sync at the same OUs without following Microsoft’s migration guidance.',
  sceneSlug: 'guide-entra-cloud-sync',
  variables: [
    { key: 'adDomain', label: 'AD domain', default: 'corp.contoso.example', pattern: '^[A-Za-z0-9.-]{3,253}$' },
    { key: 'upnSuffix', label: 'UPN suffix (verified in Entra)', default: 'contoso.example', pattern: '^[A-Za-z0-9.-]{3,253}$' },
    { key: 'pilotOu', label: 'Pilot OU (distinguished name)', default: 'OU=CloudSyncPilot,DC=corp,DC=contoso,DC=example', pattern: '^[A-Za-z0-9=, ._-]{6,300}$' },
    { key: 'agentServer', label: 'Agent server name', default: 'SYNC01', pattern: '^[A-Za-z0-9-]{1,15}$' },
  ],
  steps: [
    {
      key: 'prepare',
      title: 'Prepare the agent server',
      diagramFocus: ['agent'],
      why: 'The agent can read your whole directory, so it belongs with your domain controllers in tier 0, and it needs TLS 1.2 and a supported execution policy before it installs.',
      portal: {
        breadcrumb: [{ item: '{{agentServer}}' }],
        settings: [
          { setting: 'Server', value: 'Domain-joined Windows Server with Desktop Experience, 4 GB RAM, .NET 4.7.1+' },
          { setting: 'TLS 1.2', value: 'Enable it (Microsoft’s registry settings), then restart' },
          { setting: 'PowerShell execution policy', value: 'Undefined or RemoteSigned' },
          { setting: 'Outbound', value: '443 and 80 (8080 optional)' },
        ],
      },
      verify: { shell: 'powershell', code: 'Get-ExecutionPolicy', expected: 'RemoteSigned (or Undefined). The TLS 1.2 registry values are set and the server has been restarted since.' },
      rollback: 'Nothing to undo: these settings are safe to keep.',
      sources: [S.prereq],
    },
    {
      key: 'install',
      title: 'Install the provisioning agent',
      diagramFocus: ['agent', 'entra'],
      why: 'The agent connects your AD to Microsoft Entra ID over outbound HTTPS only. The group managed service account means no password for you to manage.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Entra Connect' }, { item: 'Cloud sync' }, { item: 'Agents' }, { item: 'Download on-premises agent' }],
        settings: [
          { setting: 'Installer', value: 'AADConnectProvisioningAgentSetup.exe on {{agentServer}}' },
          { setting: 'Configure Service Account', value: 'Create gMSA (provAgentgMSA$), with domain admin credentials typed at the prompt' },
          { setting: 'Connect Active Directory', value: '{{adDomain}}' },
        ],
      },
      verify: { shell: 'powershell', code: 'Get-Service | Where-Object DisplayName -like "Microsoft Azure AD Connect*" | Format-Table DisplayName, Status', expected: 'Microsoft Azure AD Connect Agent Updater and Provisioning Agent are Running, and the agent shows as active under Agents.' },
      rollback: 'Uninstall the agent from Programs and Features.',
      sources: [S.tutorial, S.prereq],
    },
    {
      key: 'configure',
      title: 'Create the configuration, scoped to a pilot OU',
      diagramFocus: ['ad', 'entra'],
      why: 'Starting with one OU limits what can go wrong, and password hash sync lets those users sign in to cloud apps with their AD password.',
      portal: {
        breadcrumb: [{ item: 'Entra ID' }, { item: 'Entra Connect' }, { item: 'Cloud sync' }, { item: 'New configuration' }, { item: 'AD to Microsoft Entra ID sync' }],
        settings: [
          { setting: 'Domain', value: '{{adDomain}}' },
          { setting: 'Password hash sync', value: 'On' },
          { setting: 'Scope users', value: 'Selected organizational units: {{pilotOu}}' },
          { setting: 'Accidental deletions', value: 'Keep the protection on, and set a notification email address' },
        ],
      },
      verify: { expected: 'The configuration exists, scoped to {{pilotOu}}, and isn’t enabled yet.' },
      rollback: 'Delete the configuration.',
      sources: [S.configure],
    },
    {
      key: 'test',
      title: 'Test one user with Provision on demand',
      diagramFocus: ['ad', 'entra'],
      why: 'Provisioning one user shows exactly what Cloud Sync will create, before anything runs for the whole scope.',
      portal: {
        breadcrumb: [{ item: 'Cloud sync' }, { item: 'Your configuration' }, { item: 'Provision on demand' }],
        settings: [{ setting: 'User', value: 'The distinguished name of a test user in {{pilotOu}}, then Provision' }],
      },
      verify: { expected: 'Four green check marks, and the user appears under Entra ID → Users.' },
      rollback: 'Delete the test user in Microsoft Entra ID if it was created wrongly, then fix the configuration.',
      sources: [S.ondemand],
    },
    {
      key: 'enable',
      title: 'Enable the configuration',
      diagramFocus: ['agent', 'ad', 'entra'],
      why: 'Once enabled, Cloud Sync keeps the pilot users in step with AD automatically.',
      portal: {
        breadcrumb: [{ item: 'Cloud sync' }, { item: 'Your configuration' }, { item: 'Enable configuration' }],
        settings: [{ setting: 'Status', value: 'Enabled' }],
      },
      watchOut: 'The first sync can take a few hours.',
      verify: { expected: 'All users from {{pilotOu}} appear in Entra ID → Users, and one can sign in at myapps.microsoft.com with their on-premises password.' },
      rollback: 'Disable the configuration; nothing more is synced.',
      sources: [S.configure, S.tutorial],
    },
    {
      key: 'resilience',
      title: 'Add agents, then widen the scope',
      diagramFocus: ['agent'],
      why: 'With one agent, a server outage stops sync. Microsoft recommends three active agents.',
      portal: {
        breadcrumb: [{ item: 'Cloud sync' }, { item: 'Agents' }],
        settings: [
          { setting: 'More agents', value: 'Install the agent on two more tier-0 servers' },
          { setting: 'Scope', value: 'Add OUs or security groups a few at a time' },
        ],
      },
      verify: { expected: 'Three agents show as active, and each widened scope syncs without errors.' },
      rollback: 'Remove the added OUs from the scope.',
      sources: [S.prereq, S.configure],
    },
  ],
  goodLooksLike: [
    { item: 'Three active agents on tier-0 servers.' },
    { item: 'Scope set deliberately by OU or group, never “everything” by default.' },
    { item: 'Password hash sync on, and accidental-deletion protection with a monitored notification email.' },
    { item: 'Cloud-only emergency access accounts that don’t depend on sync.' },
  ],
  teardown: 'For a trial: disable and delete the configuration, then uninstall the provisioning agent from each server. Users already synced stay in Microsoft Entra ID until you delete them.',
  related: {
    tools: ['ldap-filter-builder', 'password-policy-checker'],
    walkthroughs: ['entra-connect-sync'],
    articles: ['least-privilege-entra-admin-roles', 'ldap-filters-active-directory-audit'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['entra-id-tenant-security-baseline', 'entra-break-glass-accounts', 'active-directory-new-forest'],
  },
  nextSteps: [
    { label: 'Entra ID tenant security baseline', href: '/guides/entra-id-tenant-security-baseline' },
    { label: 'How Entra Connect sync works (walkthrough)', href: '/walkthroughs/entra-connect-sync' },
  ],
  faqs: [
    { question: 'Where do I download the Cloud Sync agent?', answer: 'In the Microsoft Entra admin center under Entra ID → Entra Connect → Cloud sync → Agents → Download on-premises agent.' },
    { question: 'What server does the Cloud Sync agent need?', answer: 'A domain-joined Windows Server with Desktop Experience (not Server Core), at least 4 GB RAM and .NET Framework 4.7.1 or later, with TLS 1.2 enabled. Treat it as tier 0.' },
    { question: 'How many Cloud Sync agents should I run?', answer: 'Microsoft recommends three active agents for high availability.' },
    { question: 'How do I test Cloud Sync before enabling it?', answer: 'Use Provision on demand in the configuration with a test user’s distinguished name. Four green check marks mean it worked.' },
    { question: 'Should I use Cloud Sync or Connect Sync?', answer: 'Check Microsoft’s comparison: Cloud Sync is lighter and agent-based, while some features are still only in Connect Sync.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: Cloud Sync prerequisites (roles, server, TLS 1.2, ports, execution policy, three agents), the single-forest tutorial (paths, gMSA, configuration, verification), configure (scope labels, password hash sync, deletion protection, Enable configuration) and provision on demand. Covers Cloud Sync only; Connect Sync isn’t part of this guide, so the catalogue title is narrowed to “Microsoft Entra Cloud Sync”.',
}
