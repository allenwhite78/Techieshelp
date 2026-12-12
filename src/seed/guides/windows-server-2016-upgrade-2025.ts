/**
 * Deadline guide D1 (content plan 12 Dec 2026): Windows Server 2016 end of support, upgrade in place to Windows Server 2025 (migrate).
 * Sources checked 12 Dec 2026 against Microsoft Learn:
 * - Windows Server 2016 lifecycle: extended support ends 13 Jan 2027 06:59:59 Pacific, so the last day is 12 Jan 2027; ESU years run to 8 Jan 2030. Page updated 11 Nov 2026.
 * - Plan your Windows Server upgrade (14 Apr 2026): 2016 → 2025 is supported in place. Nonclustered servers can jump up to four versions,
 *   and cluster OS rolling upgrades move one version at a time. The edition is kept; Standard can go to Datacenter. Not supported: evaluation copies,
 *   switching Server Core ↔ Desktop Experience, changing language, boot from VHD and Storage Server. Each upgrade needs a separate licence.
 *   Disable NIC Teaming first. Domain controllers have their own guidance.
 * - Perform an in-place upgrade (14 Apr 2026): full backup with a restore test; don't upgrade AD DS servers in place; pre-upgrade
 *   diagnostics (Get-ComputerInfo, systeminfo, ipconfig /all); shut down or migrate running VMs. Setup steps: Keep files, settings and apps.
 *   Verify with Get-ComputerInfo -Property WindowsProductName. Failures: the logs are in C:\Windows\Panther; SetupDiag. The page has no rollback
 *   beyond the backup.
 * - Upgrade and migrate roles and features (27 Apr 2026): AD FS and Print and Fax can't upgrade in place; AD DS isn't recommended;
 *   Failover Clustering and Hyper-V only through a cluster OS rolling upgrade or by leaving the cluster.
 * - Windows in-place upgrade for Azure VMs (8 Dec 2025): an upgrade media disk and `setup.exe /auto upgrade /dynamicupdate disable /eula accept`;
 *   take snapshots first and swap the OS disk back if it fails.
 * - Get-WindowsFeature (Example 4: `| Where Installed`).
 * The Windows Setup command-line page doesn't say its switches apply to Windows Server, so the unattended command is taken only from the
 * Azure page, which runs it on Windows Server.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  lifecycle: { title: 'Windows Server 2016 lifecycle', url: `${LEARN}/lifecycle/products/windows-server-2016` },
  plan: { title: 'Plan your Windows Server upgrade', url: `${LEARN}/windows-server/get-started/upgrade-overview` },
  perform: { title: 'Perform an in-place upgrade of Windows Server', url: `${LEARN}/windows-server/get-started/perform-in-place-upgrade` },
  roles: { title: 'Upgrade and migrate roles and features in Windows Server', url: `${LEARN}/windows-server/get-started/upgrade-migrate-roles-features` },
  azure: { title: 'In-place upgrade for VMs running Windows Server in Azure', url: `${LEARN}/azure/virtual-machines/windows-in-place-upgrade` },
  features: { title: 'Get-WindowsFeature', url: `${LEARN}/powershell/module/servermanager/get-windowsfeature` },
}

export const windowsServer2016Upgrade2025: GuideSeed = {
  slug: 'windows-server-2016-upgrade-2025',
  title: 'Windows Server 2016 end of support: upgrade to Windows Server 2025',
  summary: 'Windows Server 2016 leaves extended support on 12 January 2027. Check each server can upgrade in place, list its roles against Microsoft’s matrix, take a tested backup, collect diagnostics, then run Windows Server 2025 Setup with “Keep files, settings, and apps” and confirm the result.',
  outcome: 'By the end the server runs Windows Server 2025 with its apps, settings and data kept, you’ve confirmed it with Get-ComputerInfo and your app checks, and you hold a tested backup in case you need to go back.',
  inShort: 'Windows Server 2016 extended support ends on 12 January 2027. Microsoft supports upgrading 2016 straight to Windows Server 2025 in place, keeping the edition. Don’t upgrade domain controllers, AD FS or print servers in place, or switch between Server Core and Desktop Experience. Take a full backup and test a restore, record the build with Get-ComputerInfo, shut down any VMs, then run setup.exe from the 2025 media and choose “Keep files, settings, and apps”. Check with Get-ComputerInfo -Property WindowsProductName; if Setup fails, read C:\\Windows\\Panther.',
  keyPoints: [
    { point: 'Extended support for Windows Server 2016 ends on 12 January 2027.' },
    { point: 'Windows Server 2016 can upgrade straight to 2025 in place; the edition is kept.' },
    { point: 'Replace domain controllers and AD FS servers rather than upgrading them in place.' },
    { point: 'Each upgrade needs a Windows Server 2025 licence.' },
    { point: 'A tested backup is the way back: Microsoft documents no other rollback.' },
  ],
  guideType: 'migrate',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'Windows Server',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'Needs a Windows Server 2025 licence (and CALs) for each server you upgrade',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Windows Server 2016 Standard or Datacenter, on physical servers or non-Azure VMs, upgrading to Windows Server 2025 (December 2026)',
  licences: 'A Windows Server 2025 licence and product key or activation method for each server, plus Windows Server 2025 CALs.',
  roles: [{ role: 'Local administrator on the server' }, { role: 'Whoever owns the backups and the apps on it' }],
  prerequisites: [
    { item: 'Windows Server 2025 installation media (ISO) of the same edition and language as {{server}}.' },
    { item: 'A maintenance window: the server restarts several times and its apps are down throughout.' },
    { item: 'Confirmation from each app vendor that their app supports Windows Server 2025.' },
    { item: 'A backup tool that can do a full backup and a test restore of {{server}}.' },
  ],
  blastRadius: 'One server and everything it runs, for the length of the upgrade. If it’s a Hyper-V host, every VM on it.',
  productionWarning: 'Upgrade a test copy or a low-risk server first. Don’t start until you’ve restored the backup somewhere and seen it work: Microsoft documents no other way back from a failed or unwanted upgrade.',
  sceneSlug: 'guide-ws2016-upgrade',
  variables: [
    { key: 'server', label: 'Server name', default: 'APP01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'media', label: 'Drive letter of the 2025 media', default: 'D:', pattern: '^[A-Za-z]:$', help: 'Where the ISO is mounted, with the colon.' },
  ],
  steps: [
    {
      key: 'path',
      title: 'Check the server can upgrade in place',
      diagramFocus: ['old'],
      why: 'Windows Server 2016 can go straight to 2025, but not every server qualifies: evaluation copies, Server Core ↔ Desktop Experience switches and a few setups have no in-place route.',
      powershell: 'Get-ComputerInfo -Property WindowsProductName, WindowsEditionID, WindowsInstallationType, WindowsBuildLabEx',
      watchOut: 'Upgrading keeps the edition (Standard can move up to Datacenter, never down). Evaluation copies, language changes, servers that boot from VHD and Windows Storage Server can’t upgrade in place. Clustered servers use a cluster OS rolling upgrade, one version at a time, instead of this guide.',
      verify: { shell: 'powershell', code: 'Get-ComputerInfo -Property WindowsProductName, WindowsInstallationType', expected: 'Windows Server 2016 Standard or Datacenter. Note whether WindowsInstallationType is Server or Server Core: choose the same type in Setup.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.lifecycle, S.plan],
    },
    {
      key: 'roles',
      title: 'List the roles and check each one',
      diagramFocus: ['old'],
      why: 'Some roles can’t upgrade in place at all, and Microsoft recommends replacing domain controllers instead.',
      powershell: 'Get-WindowsFeature | Where Installed',
      portal: {
        breadcrumb: [{ item: 'Microsoft Learn' }, { item: 'Upgrade and migrate roles and features in Windows Server' }],
        settings: [
          { setting: 'Active Directory Domain Services', value: 'Don’t upgrade in place: add new 2025 domain controllers and demote this one', note: 'See the domain controller upgrade guide.' },
          { setting: 'AD FS, Print and Fax Services', value: 'No in-place upgrade: migrate to a new server' },
          { setting: 'Failover Clustering, Hyper-V in a cluster', value: 'Cluster OS rolling upgrade only' },
          { setting: 'Everything else', value: 'Check its row in Microsoft’s matrix, and the vendor’s support for each app' },
        ],
      },
      verify: { expected: 'Every installed role is marked as supporting an in-place upgrade, and every app vendor supports Windows Server 2025. If not, migrate that server instead of upgrading it.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.roles, S.perform, S.features],
    },
    {
      key: 'licence',
      title: 'Have a Windows Server 2025 licence ready',
      diagramFocus: ['new'],
      why: 'Every upgrade needs its own Windows Server 2025 licence, and Setup may ask for the product key.',
      portal: {
        settings: [
          { setting: 'Licence', value: 'Windows Server 2025, same edition as today (or Standard → Datacenter)' },
          { setting: 'Activation', value: 'Your usual method: product key, KMS or Active Directory-based activation' },
        ],
      },
      watchOut: 'Keep product keys in your password manager or licensing portal, not in tickets or scripts.',
      verify: { expected: 'You know which key or activation method this server will use after the upgrade.' },
      rollback: 'Nothing to undo.',
      sources: [S.plan],
    },
    {
      key: 'diagnostics',
      title: 'Record the server’s current state',
      diagramFocus: ['old'],
      why: 'If Setup fails or something behaves differently afterwards, you need the old build, edition and network settings to compare with.',
      powershell: 'Get-ComputerInfo -Property WindowsBuildLabEx, WindowsEditionID | Out-File -FilePath .\\computerinfo.txt\nsysteminfo.exe | Out-File -FilePath systeminfo.txt\nipconfig /all | Out-File -FilePath ipconfig.txt',
      watchOut: 'Copy the three files off the server, for example to a file share, before you go further.',
      verify: { expected: 'computerinfo.txt, systeminfo.txt and ipconfig.txt are saved somewhere other than {{server}}.' },
      rollback: 'Nothing to undo.',
      sources: [S.perform],
    },
    {
      key: 'backup',
      title: 'Back up, test the restore and quiet the server',
      diagramFocus: ['backup', 'old'],
      why: 'Microsoft documents no rollback for an in-place upgrade: a full backup you’ve proved you can restore is your way back.',
      portal: {
        settings: [
          { setting: 'Backup', value: 'Full backup of the operating system, apps, data and any VMs' },
          { setting: 'Restore test', value: 'Restore it to another machine or an isolated VM and check it starts' },
          { setting: 'Hyper-V hosts', value: 'Shut down or migrate every VM; none may run during the upgrade' },
          { setting: 'NIC Teaming', value: 'Disable it now and re-enable it after the upgrade' },
        ],
      },
      watchOut: 'If {{server}} is a VM, a snapshot or checkpoint taken just before Setup is a quick extra way back, but keep the tested backup too.',
      verify: { expected: 'A full backup of {{server}} restored successfully somewhere else, and no VMs are running on it.' },
      rollback: 'Start the VMs again and re-enable NIC Teaming if you postpone the upgrade.',
      sources: [S.perform, S.plan],
    },
    {
      key: 'upgrade',
      title: 'Run Windows Server 2025 Setup',
      diagramFocus: ['old', 'new'],
      why: '“Keep files, settings, and apps” upgrades the operating system underneath your roles, apps and data.',
      powershell: '& "{{media}}\\setup.exe"',
      portal: {
        breadcrumb: [{ item: 'Windows Server Setup' }],
        settings: [
          { setting: 'Updates', value: 'Keep the default, or Change how Setup downloads updates' },
          { setting: 'Product key', value: 'Your Windows Server 2025 key, if asked' },
          { setting: 'Edition', value: 'The same edition and installation type (Desktop Experience or Core) as today' },
          { setting: 'Choose what to keep', value: 'Keep files, settings, and apps' },
          { setting: 'Ready to install', value: 'Install' },
        ],
      },
      watchOut: 'An Azure VM doesn’t use the ISO: attach Microsoft’s upgrade media disk and run setup.exe /auto upgrade /dynamicupdate disable /eula accept from it, after taking OS and data disk snapshots. The server restarts several times.',
      verify: { expected: 'Setup finishes, the server restarts into Windows Server 2025 and you can sign in.' },
      rollback: 'Restore the backup from the previous step (or, on an Azure VM, swap the OS disk for one made from the snapshot).',
      sources: [S.perform, S.azure],
    },
    {
      key: 'verify',
      title: 'Check the upgrade and the apps',
      diagramFocus: ['new'],
      why: 'Setup succeeding isn’t the same as the server doing its job: check the version, then every app and client connection.',
      powershell: 'Get-ComputerInfo -Property WindowsProductName',
      watchOut: 'If Setup failed or rolled itself back, read the logs in C:\\Windows\\Panther and run Microsoft’s SetupDiag tool on them before trying again.',
      verify: { shell: 'powershell', code: 'Get-ComputerInfo -Property WindowsProductName', expected: 'Windows Server 2025 Standard or Datacenter, and every app and client connection works.' },
      rollback: 'Restore the tested backup if the apps don’t work and you can’t fix them in the window.',
      sources: [S.perform],
    },
  ],
  finalChecks: 'Re-enable NIC Teaming if you used it, start any VMs, check Windows is activated, and let the server install this month’s updates. Then pick the next 2016 server.',
  teardown: 'Once the server has run cleanly for a while, delete any pre-upgrade VM snapshots or checkpoints: they slow the VM down and use disk.',
  related: {
    tools: ['windows-error-translator', 'windows-event-id-lookup'],
    walkthroughs: ['azure-arc-servers'],
    articles: ['windows-error-codes-hresult-bsod', 'windows-event-ids-every-admin-should-know'],
    guides: ['domain-controller-upgrade', 'hyper-v-failover-cluster', 'wsus-windows-updates'],
  },
  nextSteps: [
    { label: 'Domain controllers: add new ones instead', href: '/guides/domain-controller-upgrade' },
    { label: 'Need more time? Windows Server 2016 Extended Security Updates', href: '/guides/windows-server-2016-esu-azure-arc' },
  ],
  faqs: [
    { question: 'When does Windows Server 2016 support end?', answer: 'Extended support ends on 12 January 2027 (Microsoft’s lifecycle page lists 13 January 2027 at 06:59 Pacific time). After that it gets no security updates unless you buy Extended Security Updates.' },
    { question: 'Can I upgrade Windows Server 2016 straight to 2025?', answer: 'Yes. Microsoft supports an in-place upgrade from Windows Server 2016 to 2025 on servers that aren’t clustered, keeping the edition.' },
    { question: 'Should I upgrade a domain controller in place?', answer: 'No. Microsoft says not to use in-place upgrade on servers running AD DS: add new Windows Server 2025 domain controllers and demote the old ones.' },
    { question: 'Can I go from Server Core to Desktop Experience during the upgrade?', answer: 'No. Switching between Server Core and Server with Desktop Experience isn’t supported in an in-place upgrade; reinstall instead.' },
    { question: 'How do I roll back an in-place upgrade?', answer: 'Microsoft doesn’t document one beyond restoring your backup, which is why the guide asks you to test the restore first. On an Azure VM, you swap back to a disk made from the snapshot you took.' },
    { question: 'Do I need a new licence?', answer: 'Yes. Microsoft says each Windows Server upgrade needs a separate licence for the new version.' },
  ],
  status: 'published',
  reviewIntervalDays: 30,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan D1) from Microsoft Learn: Windows Server 2016 lifecycle, Plan your Windows Server upgrade, Perform an in-place upgrade, Upgrade and migrate roles and features, Azure VM in-place upgrade and Get-WindowsFeature. Every command is copied from those pages: Get-ComputerInfo, systeminfo and ipconfig (perform page), Get-WindowsFeature | Where Installed (cmdlet page, example 4), and setup.exe /auto upgrade /dynamicupdate disable /eula accept (Azure page, the only Learn page that runs Setup switches on Windows Server). Rollback: Learn documents only the backup (and snapshots on Azure), and the guide says so. Not lock-out risk: one server, with a tested backup. Review every 30 days until the deadline passes.',
}
