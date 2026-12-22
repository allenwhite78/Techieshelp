/**
 * Upgrade guide (C2 proposal batch C, 19 Dec 2026): Exchange Server 2016 and 2019 to Exchange Server Subscription Edition (SE).
 * In-place from 2019 CU14/CU15; legacy (new server, move mailboxes, decommission) from 2016 CU23.
 * Fills /end-of-support/exchange-server. Label-to-source checked; roles sourced (round 9 habit).
 * Sources checked 19 Dec 2026:
 * - Exchange Team, "Upgrading your organization from current versions to Exchange Server SE" (updated 10 Dec 2026, v27):
 *   in-place upgrade is identical to installing a CU and only from 2019 CU14/CU15; legacy upgrades are needed from 2016,
 *   and for new hardware or a later Windows version. Paths: 2019 CU14/CU15 in place; 2019 CU13 and earlier update to CU15
 *   first; 2016 CU23 legacy (join an SE RTM/CU1 server, move mailboxes) and decommission 2016 before SE CU3; 2016 CU22
 *   and earlier update to CU23 first. SE CU1 now released; SE CU2 H1 CY 2027 (coexistence with 2016 and 2019 still
 *   possible); SE CU3 H1/H2 CY 2027, Setup blocks coexistence with 2013, 2016 and 2019. Licence: an active subscription,
 *   either cloud subscription licences for all users and devices (for example Microsoft 365 E3 or E5), or server licences
 *   and CALs with Software Assurance. In-place OS upgrade with Exchange installed isn't supported.
 * - Exchange Team, "Released: Exchange SE CU1" (10 Dec 2026, updated 15 Dec): new SE CU1 product key required for in-place
 *   upgrades from 2019 or SE RTM that use a Standard or Enterprise 2019 key, and for new CU1 installs; without it the server
 *   may run in trial mode with reduced functionality; later CUs don't need a new key. Upgrading to CU1 from 2019 CU15 or SE
 *   RTM needs PrepareAD but not PrepareSchema. CU1 needs the Visual C++ v14 redistributable; UCM API 4.0 no longer needed.
 *   TLS 1.3 on Windows Server 2022 and later, on by default there. Install the latest SU for CU1 afterwards.
 * - Learn, Install Exchange cumulative updates: tested backup of AD and Exchange; customisations overwritten (common config
 *   files backed up automatically from 2019 CU13); reboot first; disable antivirus during the update; Organization
 *   Management role group (more permissions if AD prep is needed); DAG members in maintenance mode; unattended
 *   `Setup.exe /IAcceptExchangeServerLicenseTerms_DiagnosticDataON /Mode:Upgrade /DomainController:...`; a CU can't be
 *   uninstalled to go back: uninstalling removes Exchange; restart afterwards.
 * - Learn, Prepare Active Directory and domains: /PrepareSchema needs Schema Admins and Enterprise Admins; /PrepareAD needs
 *   Enterprise Admins (plus Schema Admins if it extends the schema); command prompt; verify with ADSI Edit or the setup log.
 * - Learn, supportability matrix (12 Dec 2026): SE on Windows Server 2025, 2022, 2019 (Server Core recommended); .NET 4.8.1
 *   recommended or 4.8; Windows Server 2025 schema master needs the November 2025 or later CU before any PrepareAD.
 * - Learn, Manage DAGs, maintenance on DAG members: the HubTransport draining, StartDagServerMaintenance.ps1, Redirect-Message,
 *   ServerWideOffline commands and their reverse; keep DAG members on the same version, rolling update.
 * - Learn, build numbers: SE RTM 15.2.2562.17 (1 Jul 2025); SE CU1 15.02.2956.4 and CU1 Dec26SU 15.02.2956.6 (10 Dec 2026);
 *   `Get-Command Exsetup.exe | ForEach-Object {$_.FileVersionInfo}` or HealthChecker.
 * - Learn, Enter your Exchange Server product key: restart the Microsoft Exchange Information Store service after licensing
 *   a Mailbox server (`Restart-Service MSExchangeIS`). Set-ExchangeServer reference: -ProductKey.
 * - Learn, product keys for volume licensing: Billing > Your products > Volume licensing > Downloads & keys > View keys.
 * - Exchange Team, Decommissioning Exchange Server 2016: migrations are started from the newest version; move arbitration
 *   mailboxes to the newest server first; lingering move requests block uninstalling; Get-MoveRequest | Remove-MoveRequest;
 *   reuse the certificate if namespaces stay the same; list applications that use the old servers.
 * - Learn, Exchange 2016 and 2019 end of support: support ended 14 Oct 2025.
 */
import type { GuideSeed } from '.'

const S = {
  paths: { title: 'Upgrading your organization from current versions to Exchange Server SE (Exchange Team Blog)', url: 'https://techcommunity.microsoft.com/blog/exchange/upgrading-your-organization-from-current-versions-to-exchange-server-se/4241305' },
  cu1: { title: 'Released: Exchange Subscription Edition (SE) Cumulative Update 1 (Exchange Team Blog)', url: 'https://techcommunity.microsoft.com/blog/exchange/released-exchange-subscription-edition-se-cumulative-update-1/4581076' },
  installCu: { title: 'Install Exchange Server cumulative updates (Microsoft Learn)', url: 'https://learn.microsoft.com/exchange/plan-and-deploy/install-cumulative-updates' },
  prepAd: { title: 'Prepare Active Directory and domains for Exchange Server (Microsoft Learn)', url: 'https://learn.microsoft.com/exchange/plan-and-deploy/prepare-ad-and-domains' },
  matrix: { title: 'Exchange Server supportability matrix (Microsoft Learn)', url: 'https://learn.microsoft.com/exchange/plan-and-deploy/supportability-matrix' },
  dag: { title: 'Manage database availability groups: performing maintenance on DAG members (Microsoft Learn)', url: 'https://learn.microsoft.com/exchange/high-availability/manage-ha/manage-dags' },
  builds: { title: 'Exchange Server build numbers and release dates (Microsoft Learn)', url: 'https://learn.microsoft.com/exchange/new-features/build-numbers-and-release-dates' },
  productKey: { title: 'Enter your Exchange Server product key (Microsoft Learn)', url: 'https://learn.microsoft.com/exchange/plan-and-deploy/post-installation-tasks/enter-product-key' },
  setServer: { title: 'Set-ExchangeServer (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/module/exchange/set-exchangeserver' },
  vlKeys: { title: 'Find and use product keys for volume licensing (Microsoft Learn)', url: 'https://learn.microsoft.com/microsoft-365/commerce/licenses/product-keys-for-vl' },
  decom: { title: 'Decommissioning Exchange Server 2016 (Exchange Team Blog)', url: 'https://techcommunity.microsoft.com/blog/exchange/decommissioning-exchange-server-2016/4214475' },
  moves: { title: 'Mailbox moves in Exchange Server (Microsoft Learn)', url: 'https://learn.microsoft.com/exchange/recipients/mailbox-moves' },
  getMailbox: { title: 'Get-Mailbox (Microsoft Learn)', url: 'https://learn.microsoft.com/powershell/module/exchange/get-mailbox' },
  setupPs: { title: 'Exchange Setup doesn’t run as expected when started from PowerShell (Microsoft Learn)', url: 'https://learn.microsoft.com/troubleshoot/exchange/setup/exchange-setup-does-not-run-correctly-started-powershell' },
  eos: { title: 'Exchange Server 2019 and 2016 end of support (Microsoft Learn)', url: 'https://learn.microsoft.com/troubleshoot/exchange/administration/exchange-2019-2016-end-of-support' },
}

export const exchangeServer2016_2019ToSubscriptionEdition: GuideSeed = {
  slug: 'exchange-server-2016-2019-to-subscription-edition',
  title: 'Upgrade Exchange Server 2016 or 2019 to Subscription Edition (SE)',
  summary: 'Move on-premises Exchange off the unsupported 2016 and 2019 releases to Exchange Server Subscription Edition: pick your path from your current build, sort the subscription licence and the new CU1 product key, prepare Active Directory, then upgrade 2019 servers in place one at a time or, from 2016, add SE servers, move the mailboxes and decommission 2016 before SE CU3 blocks it.',
  outcome: 'By the end every Exchange server in your organisation runs Exchange Server SE with the SE product key and the latest Security Update, and any Exchange 2016 servers have been moved off and removed.',
  inShort: 'Exchange 2016 and 2019 support ended on 14 October 2025. Exchange 2019 CU14 or CU15 upgrades to SE in place, exactly like installing a CU. Exchange 2016 can’t: add SE servers, move the mailboxes to them and remove 2016 before SE CU3, whose Setup blocks 2016 and 2019 in the organisation. You need an active subscription (for example Microsoft 365 E3 or E5, or server licences and CALs with Software Assurance) and, from CU1, a new SE product key. Back up AD and Exchange, run PrepareAD (and PrepareSchema where needed), put each DAG member in maintenance mode, run Setup /Mode:Upgrade, enter the key, then install the latest SU.',
  keyPoints: [
    { point: 'In place only from Exchange 2019 CU14 or CU15. Update older 2019 servers to CU15 first.' },
    { point: 'Exchange 2016 needs a legacy upgrade: new SE servers, mailbox moves, then decommission 2016.' },
    { point: 'Exchange SE CU3 Setup blocks any Exchange 2013, 2016 or 2019 server in the organisation. Microsoft expects CU3 in 2027.' },
    { point: 'From CU1, SE needs its own product key; without it a server may run in trial mode with reduced functionality.' },
    { point: 'A CU can’t be uninstalled to go back: uninstalling removes Exchange. Your way back is a tested backup.' },
  ],
  guideType: 'migrate',
  category: 'email',
  vendors: ['microsoft'],
  product: 'Exchange Server',
  difficulty: 'advanced',
  timeMinutes: 240,
  costNote: 'Needs an active subscription: cloud subscription licences such as Microsoft 365 E3 or E5 for every user and device, or Exchange Server licences and CALs with Software Assurance',
  freeToTry: false,
  worksWith: 'Exchange Server 2019 CU14 and CU15, and Exchange Server 2016 CU23, moving to Exchange Server SE CU1 on Windows Server 2019, 2022 or 2025 (December 2026)',
  licences: 'Exchange Server SE subscription: Microsoft 365 E3 or E5 (or another qualifying cloud subscription) for all users and devices, or server licences and CALs with Software Assurance. The SE CU1 product key is in the Microsoft 365 admin center.',
  roles: [
    { role: 'Organization Management role group, to install the update on each server' },
    { role: 'Enterprise Admins for /PrepareAD, plus Schema Admins for /PrepareSchema' },
    { role: 'A volume licensing role in the Microsoft 365 admin center, to see the product key' },
  ],
  prerequisites: [
    { item: 'Exchange servers on 2019 CU14 or CU15, or on 2016 CU23. Older builds update to these first.' },
    { item: 'A tested backup of Active Directory and of every Exchange server.' },
    { item: 'The Exchange Server SE CU1 ISO and the SE CU1 product key from the Microsoft 365 admin center.' },
    { item: 'For the 2016 path: a new Windows Server 2019, 2022 or 2025 machine for each SE server, with Exchange’s prerequisites installed.' },
    { item: 'A maintenance window for each server, and a record of your customised Exchange and IIS settings.' },
  ],
  blastRadius: 'Mail flow, Outlook, OWA, ActiveSync and any application that relays or reads mail through the server being upgraded. In a DAG, the other members keep serving mail while one is in maintenance mode.',
  productionWarning: 'Test the upgrade in a non-production organisation first if you can, and read Microsoft’s CU1 post and KB article for known issues before you start. Hybrid organisations should read Microsoft’s hybrid notes for CU1 as well: this guide doesn’t cover the Hybrid Configuration Wizard.',
  sceneSlug: 'guide-exchange-se-upgrade',
  variables: [
    { key: 'exServer', label: 'Exchange server being upgraded', default: 'ex01', pattern: '^[A-Za-z0-9-]+$' },
    { key: 'exPartnerFqdn', label: 'Another Mailbox server (to take its queued mail)', default: 'ex02.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'dcFqdn', label: 'Domain controller for Setup', default: 'dc01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'orgName', label: 'Exchange organisation name', default: 'Contoso', pattern: '^[A-Za-z0-9 ._-]+$' },
  ],
  steps: [
    {
      key: 'path',
      title: 'Find each server’s build and your path',
      diagramFocus: ['ex2019', 'ex2016'],
      why: 'The path depends on the build. Exchange 2019 CU14 and CU15 upgrade in place to SE; 2019 CU13 and earlier update to CU15 first. Exchange 2016 CU23 needs a legacy upgrade (add SE servers and move mailboxes); 2016 CU22 and earlier update to CU23 first. Microsoft’s build numbers page lists every build and its Security Update.',
      cli: { tool: 'other', code: '# Run in the Exchange Management Shell on each server\nGet-Command Exsetup.exe | ForEach-Object {$_.FileVersionInfo}\nGet-ExchangeServer | Format-Table Name,AdminDisplayVersion,Edition' },
      watchOut: 'Exchange SE CU3 Setup refuses to install while any Exchange 2013, 2016 or 2019 server is still in the organisation. Microsoft expects CU3 in 2027, so finish the 2016 path before then.',
      verify: { expected: 'You know, for every server, whether it goes in place (2019 CU14/CU15) or through the legacy path (2016 CU23), and which need a CU first.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.paths, S.builds, S.eos],
    },
    {
      key: 'prepare',
      title: 'Licence, product key, prerequisites and backups',
      diagramFocus: ['ex2019', 'backup'],
      why: 'SE needs an active subscription, and from CU1 its own product key. Get it from the Microsoft 365 admin center. CU1 needs the Visual C++ v14 redistributable. Microsoft wants a tested backup of AD and Exchange before any CU, and the update overwrites customised Exchange and IIS configuration files and TLS settings.',
      portal: {
        breadcrumb: [{ item: 'Microsoft 365 admin center' }, { item: 'Billing' }, { item: 'Your products' }, { item: 'Volume licensing' }, { item: 'Downloads & keys' }],
        settings: [
          { setting: 'Product key', value: 'View keys on the Exchange Server SE product; keep it in your password manager' },
          { setting: 'Visual C++', value: 'Latest supported Visual C++ v14 redistributable on every server' },
          { setting: '.NET Framework', value: '4.8.1 (recommended) or 4.8, as the supportability matrix lists for your Windows version' },
          { setting: 'Backups', value: 'A tested backup of Active Directory and of each Exchange server' },
          { setting: 'Customisations', value: 'Record any changes to web.config, other XML config files and TLS or cipher settings' },
        ],
      },
      watchOut: 'Don’t upgrade Windows in place on a server with Exchange installed: Microsoft doesn’t support it. Moving to a later Windows version means a new server and the legacy path.',
      verify: { expected: 'You have the SE CU1 key, the prerequisites are installed, and backups of AD and Exchange have been test-restored.' },
      rollback: 'Nothing on the servers has changed yet.',
      sources: [S.paths, S.cu1, S.vlKeys, S.matrix, S.installCu],
    },
    {
      key: 'ad',
      title: 'Prepare Active Directory',
      diagramFocus: ['ad'],
      why: 'Microsoft says upgrading to CU1 from 2019 CU15 or SE RTM needs PrepareAD but not PrepareSchema. Coming from 2016 or 2019 CU14, run both: PrepareSchema first, then PrepareAD. Run them from the SE CU1 media in a Command Prompt window, then let AD replicate before upgrading servers.',
      cli: { tool: 'other', code: 'REM From the mounted SE CU1 ISO (here E:), in an elevated Command Prompt\nREM Needed from 2016 or 2019 CU14; skip from 2019 CU15 or SE RTM\nE:\\Setup.exe /IAcceptExchangeServerLicenseTerms_DiagnosticDataOFF /PrepareSchema\n\nE:\\Setup.exe /IAcceptExchangeServerLicenseTerms_DiagnosticDataOFF /PrepareAD /OrganizationName:"{{orgName}}"' },
      watchOut: 'If a Windows Server 2025 domain controller holds the Schema Master role, it must have the November 2025 or later cumulative update before you run any PrepareAD, or AD replication can break. Use _DiagnosticDataON instead if you want to send diagnostic data to Microsoft.',
      verify: { expected: 'Both commands finish without errors, and the Exchange setup log shows the preparation completed. AD replication is healthy before you go on.' },
      rollback: 'There’s no command to undo schema or AD preparation. If it fails part-way, fix the error Setup reports and run it again; restore AD from backup only as a last resort.',
      sources: [S.cu1, S.prepAd, S.matrix],
    },
    {
      key: 'maintenance',
      title: 'Put the DAG member in maintenance mode',
      diagramFocus: ['ex2019', 'partner'],
      why: 'Microsoft says to put DAG members in maintenance mode before installing a CU. Upgrade one server at a time, and don’t leave DAG members on different versions for long. These are Microsoft’s commands, run in the Exchange Management Shell.',
      cli: { tool: 'other', code: 'Set-ServerComponentState {{exServer}} -Component HubTransport -State Draining -Requester Maintenance\nRestart-Service MSExchangeTransport\nCD $ExScripts\n.\\StartDagServerMaintenance.ps1 -ServerName {{exServer}} -MoveComment Maintenance -PauseClusterNode\nRedirect-Message -Server {{exServer}} -Target {{exPartnerFqdn}}\nSet-ServerComponentState {{exServer}} -Component ServerWideOffline -State Inactive -Requester Maintenance\n\n# Check: only Monitoring and RecoveryActionsEnabled should be Active, and queues should be empty\nGet-ServerComponentState {{exServer}} | Format-Table Component,State -Autosize\nGet-Queue' },
      watchOut: 'A server that isn’t in a DAG has no copies to move: its users lose mail access while it’s upgraded, so plan the window for that.',
      verify: { expected: 'Only Monitoring and RecoveryActionsEnabled are Active, the cluster node is paused, and the transport queues are empty.' },
      rollback: 'Take the server out of maintenance mode with the commands in the next step’s rollback.',
      sources: [S.dag, S.installCu],
    },
    {
      key: 'inplace',
      title: 'Upgrade Exchange 2019 in place',
      diagramFocus: ['ex2019', 'exse'],
      why: 'The in-place upgrade from 2019 CU14 or CU15 is the same as installing a CU. Reboot the server first, turn off antivirus during the update, then run Setup in upgrade mode from the mounted SE CU1 ISO and restart afterwards.',
      cli: { tool: 'other', code: 'REM Elevated Command Prompt, SE CU1 ISO mounted as E:\nE:\\Setup.exe /IAcceptExchangeServerLicenseTerms_DiagnosticDataOFF /Mode:Upgrade /DomainController:{{dcFqdn}}' },
      watchOut: 'In PowerShell, run .\\Setup.exe from the ISO’s drive or give its full path: a bare setup.exe can start the copy in Exchange’s own bin folder instead. Fix every Readiness Checks error before going on.',
      verify: { expected: 'Setup reports it completed. After the restart, Get-Command Exsetup.exe shows build 15.02.2956.4 (SE CU1).' },
      rollback: 'A CU can’t be uninstalled to go back: uninstalling removes Exchange from the server. If Setup fails and leaves components inactive, set ServerWideOffline, Monitoring and RecoveryActionsEnabled to Active with -Requester Functional; otherwise rebuild from your backup.',
      sources: [S.paths, S.installCu, S.setupPs, S.dag, S.builds],
    },
    {
      key: 'key',
      title: 'Enter the SE product key and return the server to service',
      diagramFocus: ['exse', 'partner'],
      why: 'From CU1, a server that was using a 2019 key needs the SE key, or it may run in trial mode with reduced functionality. After licensing a Mailbox server, restart the Information Store service. Then reverse the maintenance-mode steps.',
      cli: { tool: 'other', code: '# Type the key at the prompt rather than saving it in a script\nSet-ExchangeServer -Identity {{exServer}} -ProductKey (Read-Host "SE product key")\nRestart-Service MSExchangeIS\nGet-ExchangeServer {{exServer}} | Format-List Name,Edition,*Trial*\n\nSet-ServerComponentState {{exServer}} -Component ServerWideOffline -State Active -Requester Maintenance\nCD $ExScripts\n.\\StopDagServerMaintenance.ps1 -serverName {{exServer}}\nSet-ServerComponentState {{exServer}} -Component HubTransport -State Active -Requester Maintenance\nRestart-Service MSExchangeTransport' },
      watchOut: 'If you use POP3 or IMAP4, those services stay stopped while their proxy components are Inactive: set them Active and start the services. Repeat the maintenance, upgrade and key steps on each server in turn.',
      verify: { expected: 'Edition shows Standard or Enterprise and IsExchangeTrialEdition is False, Get-ServerComponentState shows the components Active, and the server takes mail again.' },
      rollback: 'If the server misbehaves after licensing, put it back in maintenance mode and investigate; the key itself can be changed with Set-ExchangeServer.',
      sources: [S.cu1, S.productKey, S.setServer, S.dag],
    },
    {
      key: 'legacy',
      title: 'From Exchange 2016: add SE servers and move the mailboxes',
      diagramFocus: ['ex2016', 'exse'],
      why: 'Exchange 2016 can’t be upgraded in place. Install SE CU1 on new servers in the same organisation, give them the same namespaces and certificate, then move the mailboxes. Moves are started from the newest version, and Microsoft says to move the arbitration mailboxes to the newest server first.',
      cli: { tool: 'other', code: '# On the new SE server, in the Exchange Management Shell\n# 1. System (arbitration) mailboxes first\nGet-Mailbox -Arbitration -Server <Exchange2016Server> | New-MoveRequest -TargetDatabase <SEDatabase>\n\n# 2. Then user mailboxes, in batches you choose\nGet-Mailbox -Server <Exchange2016Server> -ResultSize Unlimited | New-MoveRequest -TargetDatabase <SEDatabase> -BatchName "To SE"\nGet-MoveRequest | Get-MoveRequestStatistics' },
      watchOut: 'Make a list of every application that uses the 2016 servers (scanners, relays, line-of-business apps) and point each at the new servers. Move public folder and audit log mailboxes too, and swap the 2016 servers for SE ones on your send connectors. If the namespaces stay the same you can reuse the certificate; a new name needs a new certificate.',
      verify: { expected: 'Every move request shows Completed, and Get-Mailbox -Server <Exchange2016Server> returns nothing. Check again with -Arbitration, -AuditLog and -PublicFolder: any mailbox left behind blocks uninstalling 2016.' },
      rollback: 'Moves can go back the other way while 2016 is still installed: create move requests to a 2016 database.',
      sources: [S.paths, S.decom, S.moves, S.getMailbox],
    },
    {
      key: 'finish',
      title: 'Install the latest SU, check, and remove Exchange 2016',
      diagramFocus: ['exse'],
      why: 'CU1 includes security fixes up to October 2026; install the latest SU for CU1 to be fully up to date. Microsoft’s HealthChecker script reports the build and any problems. On the 2016 path, clear completed move requests, because lingering ones block uninstalling 2016, then decommission the 2016 servers before SE CU3.',
      cli: { tool: 'other', code: '# Review first: -WhatIf lists what would be removed\nGet-MoveRequest -ResultSize Unlimited | Remove-MoveRequest -Confirm:$false -WhatIf\nGet-Command Exsetup.exe | ForEach-Object {$_.FileVersionInfo}' },
      watchOut: 'Re-apply the customisations you recorded (config files, TLS settings) after each server is upgraded. Decommissioning 2016 has its own checklist, including removing its mailbox database copies: follow Microsoft’s decommissioning article for it.',
      verify: { expected: 'Every server is on SE CU1 with the latest SU (15.02.2956.6 or later), HealthChecker shows no blocking issues, and no Exchange 2016 or 2019 server remains in the organisation.' },
      rollback: 'Before uninstalling 2016, you can still move mailboxes back. After uninstalling, there’s no way back except a restore.',
      sources: [S.cu1, S.builds, S.decom, S.paths],
    },
  ],
  finalChecks: 'Get-ExchangeServer shows every server on SE with Standard or Enterprise edition (not trial), each is on the latest Security Update for CU1, mail flows in and out, Outlook, OWA and mobile clients connect, and on the 2016 path no 2016 servers or move requests remain.',
  teardown: 'Uninstall Exchange 2016 from each old server only once nothing uses it, then retire the machines. Keep the pre-upgrade backups until you’ve run on SE through at least one Security Update cycle.',
  related: {
    tools: ['mail-flow-troubleshooter', 'ssl-certificate-csr-toolkit', 'powershell-admin-builder'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['exchange-hybrid', 'exchange-online-smtp-auth-basic', 'windows-server-2016-upgrade-2025'],
  },
  nextSteps: [
    { label: 'Exchange hybrid with Exchange Online', href: '/guides/exchange-hybrid' },
    { label: 'Build PowerShell admin commands', href: '/apps/powershell-admin-builder' },
  ],
  faqs: [
    { question: 'When did Exchange Server 2016 and 2019 support end?', answer: 'On 14 October 2025. The servers keep running, but Microsoft no longer provides public security updates for them; Exchange Server SE is the supported on-premises version.' },
    { question: 'Can I upgrade Exchange 2016 straight to Exchange SE in place?', answer: 'No. In-place upgrades only work from Exchange 2019 CU14 or CU15. From 2016 CU23 you add SE servers to the organisation, move the mailboxes to them and decommission 2016.' },
    { question: 'Do I need a new product key for Exchange SE?', answer: 'From CU1, yes. Servers using a Standard or Enterprise Exchange 2019 key, and new CU1 installs, need the SE CU1 key; without it a server may run in trial mode with reduced functionality. Later CUs don’t need another new key.' },
    { question: 'How long can Exchange 2016 or 2019 stay alongside Exchange SE?', answer: 'Until Exchange SE CU3. Its Setup blocks installation while any Exchange 2013, 2016 or 2019 server is in the organisation. Microsoft lists CU3 for 2027.' },
    { question: 'Can I roll back an Exchange cumulative update?', answer: 'No. After upgrading to a newer CU you can’t uninstall it to go back; uninstalling removes Exchange from the server. Plan the way back as a restore from a tested backup.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 19 Dec 2026 by build chat 2 (C2 proposal batch C) under the label-to-source check, with every role in roles matched to a source (the round 9 habit). Sources: the Exchange Team upgrade-paths post (updated 10 Dec 2026), the SE CU1 release post (updated 15 Dec 2026), Learn pages for installing CUs, preparing AD, the supportability matrix, DAG maintenance, build numbers, entering a product key, Set-ExchangeServer, volume licensing product keys, the Setup-from-PowerShell known issue and Exchange 2016/2019 end of support, and the Exchange Team decommissioning article. Not run: Exchange needs Windows Server, AD and licences, none available here. Ours, not Microsoft’s: Read-Host for the product key (so it isn’t saved in scripts), entering the key before leaving maintenance mode, the -BatchName and Get-MoveRequestStatistics lines, moving mailboxes back to 2016 as a rollback, re-running a failed AD preparation, the note that a server outside a DAG is unavailable while it’s upgraded, the example applications (scanners, relays), and the teardown. DiagnosticDataOFF is used in the examples; Microsoft’s examples use ON and say either is fine. The supportability matrix (12 Dec 2026) still lists only SE RTM; recheck it lists CU1 at the next review. Coexistence dates moved from CU2 to CU3 in Microsoft’s post; recheck at every review. Rechecked 22 Dec 2026 (re-audit round 10, whole batch): no errors; the public folder, audit log and send connector checks were added to the 2016 path. The -AuditLog and -PublicFolder switches come from the Get-Mailbox reference.',
}
