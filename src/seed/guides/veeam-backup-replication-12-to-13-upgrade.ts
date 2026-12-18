/**
 * Upgrade guide (C2 proposal batch A, 18 Dec 2026): Veeam Backup & Replication 12.3 to 13 on Windows, in place.
 * Fills /end-of-support/veeam-backup-and-replication. Label-to-source checked.
 * Sources checked 18 Dec 2026:
 * - Veeam product lifecycle: v12 released February 2023, end of fix November 2025, end of support and security fix
 *   February 2027; v13 released November 2025, end of support November 2028.
 * - Veeam Help Center, "Upgrading to Veeam Backup & Replication 13 on Windows" (13.2): needs 12.3.1 (build 12.3.1.1139)
 *   or later on a supported Windows OS; earlier versions follow KB2053; wizard steps: start, select component, licence,
 *   install missing software, configuration check, review components and begin.
 * - Upgrade Checklist (build 13.2.0.193): PowerShell module needs PowerShell 7 (scripts call pwsh.exe); enable config
 *   backup encryption so credentials are included, then run a config backup; latest job runs succeeded, nothing running,
 *   disable periodic and backup copy jobs; port 443 needed for the web UI (upgrade blocked otherwise) and 6162 when
 *   upgrading from 12; Veeam ONE, then Enterprise Manager, then the backup server; Backup for Microsoft 365 first if on
 *   the same machine; backup server no longer a File Copy destination; nested repository paths and UNC paths in Export
 *   VBK unsupported; "transform previous backup chains into rollbacks" removed; agents below 6.3.1 (Windows, Linux)
 *   stop working and should be upgraded right after; v13 uses the same licence file format as v10 to v12.
 * - Step 1. Start Upgrade Wizard: download the image, mount it, Autorun or Setup.exe, click Upgrade.
 * - Review Components step: "Update remote components automatically", otherwise prompted at first console start.
 * - After Upgrade: the console prompts to upgrade components on remote servers; out-of-date components can't be used by
 *   jobs; run it later from the main menu if servers were unavailable; enable the jobs you disabled.
 * - KB4696: the installed build is in the console under the main menu, Help, About.
 */
import type { GuideSeed } from '.'

const S = {
  lifecycle: { title: 'Veeam product lifecycle policy (Veeam)', url: 'https://www.veeam.com/product-lifecycle.html' },
  upgrade: { title: 'Upgrading to Veeam Backup & Replication 13 on Windows (Veeam Help Center)', url: 'https://helpcenter.veeam.com/docs/vbr/userguide/upgrade_vbr.html' },
  checklist: { title: 'Upgrade Checklist, Veeam Backup & Replication 13 (Veeam Help Center)', url: 'https://helpcenter.veeam.com/docs/vbr/userguide/upgrade_vbr_byb.html' },
  launch: { title: 'Step 1. Start Upgrade Wizard (Veeam Help Center)', url: 'https://helpcenter.veeam.com/docs/vbr/userguide/upgrade_vbr_launch.html' },
  review: { title: 'Review Components and Begin Update (Veeam Help Center)', url: 'https://helpcenter.veeam.com/docs/vbr/userguide/update_vbr_review_components.html' },
  after: { title: 'After Upgrade (Veeam Help Center)', url: 'https://helpcenter.veeam.com/docs/vbr/userguide/upgrade_vbr_after_upgrade.html' },
  paths: { title: 'KB2053: Veeam Backup & Replication upgrade paths (Veeam)', url: 'https://www.veeam.com/kb2053' },
  build: { title: 'KB4696: Release information for Veeam Backup & Replication 12.3 (Veeam)', url: 'https://www.veeam.com/kb4696' },
}

export const veeamBackupReplication12To13Upgrade: GuideSeed = {
  slug: 'veeam-backup-replication-12-to-13-upgrade',
  title: 'Upgrade Veeam Backup & Replication 12.3 to 13 on Windows',
  summary: 'Move a Windows Veeam Backup & Replication server from 12.3 to version 13 in place, following Veeam’s upgrade checklist: confirm the build and upgrade order, clear the blockers (PowerShell 7, port 443, removed features), take an encrypted configuration backup, stop and disable jobs, run the upgrade wizard, then update remote components and agents and turn the jobs back on.',
  outcome: 'By the end your backup server runs Veeam Backup & Replication 13, its remote components and agents are updated, your jobs run again, and you have a configuration backup from before the upgrade.',
  inShort: 'Veeam Backup & Replication 12 reaches end of support in February 2027. To upgrade in place on Windows you need 12.3.1 (build 12.3.1.1139) or later. Upgrade Veeam ONE and Enterprise Manager first, move scripts to PowerShell 7, free port 443, and deal with features v13 removed. Turn on configuration backup encryption, run a configuration backup, make sure nothing is running and disable scheduled jobs. Mount the v13 ISO, run Setup.exe and choose Upgrade, then let it update remote components. Upgrade older agents straight away and re-enable your jobs.',
  keyPoints: [
    { point: 'You need 12.3.1 (build 12.3.1.1139) or later; anything older follows Veeam’s KB2053 upgrade path first.' },
    { point: 'Upgrade Veeam ONE, then Enterprise Manager, then the backup server.' },
    { point: 'v13’s PowerShell module needs PowerShell 7: scheduled scripts must call pwsh.exe, not powershell.exe.' },
    { point: 'Port 443 must be free for the new web UI, or the upgrade is blocked.' },
    { point: 'Encrypt the configuration backup, or stored credentials aren’t included in it.' },
  ],
  guideType: 'migrate',
  category: 'backup',
  vendors: ['veeam'],
  product: 'Veeam Backup & Replication',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'Included with a current Veeam licence or subscription',
  freeToTry: false,
  worksWith: 'Veeam Backup & Replication 12.3.1 and later upgrading to 13 (13.2) on Windows Server (December 2026)',
  licences: 'Your existing Veeam licence file: v13 accepts v10, v11 and v12 licence files.',
  roles: [{ role: 'A local administrator on the backup server' }, { role: 'Access to Veeam’s product downloads' }],
  prerequisites: [
    { item: 'A Windows backup server, here {{vbrServer}}, on 12.3.1 (build 12.3.1.1139) or later.' },
    { item: 'The Veeam Backup & Replication 13 installation image from Veeam’s downloads page.' },
    { item: 'A maintenance window between backup runs.' },
    { item: 'A password for configuration backup encryption, kept in your password manager.' },
  ],
  blastRadius: 'All backup, replication and restore jobs on the backup server. Jobs can’t run until the server and its remote components are upgraded.',
  productionWarning: 'Read the whole upgrade checklist for your setup first: it has items for Cloud Connect, plug-ins, storage integrations and agents that this guide doesn’t cover. Have a recent, tested backup of the systems you protect in case a restore is needed during the window.',
  sceneSlug: 'guide-veeam-upgrade',
  variables: [
    { key: 'vbrServer', label: 'Backup server', default: 'vbr01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
  ],
  steps: [
    {
      key: 'version',
      title: 'Check the build and the upgrade order',
      diagramFocus: ['vbr12'],
      why: 'The in-place upgrade to 13 starts from 12.3.1 (build 12.3.1.1139) or later on a supported Windows version. Products that depend on the backup server go first: Veeam ONE, then Enterprise Manager, then Backup & Replication. If Veeam Backup for Microsoft 365 is on the same machine, upgrade it first.',
      portal: {
        breadcrumb: [{ item: 'Main menu' }, { item: 'Help' }, { item: 'About' }],
        settings: [
          { setting: 'Build', value: '12.3.1.1139 or later; older builds follow KB2053 first' },
          { setting: 'Order', value: 'Veeam ONE, then Enterprise Manager, then this backup server' },
        ],
      },
      watchOut: 'If Enterprise Manager is on the same machine, upgrade the backup server straight after it, without restarting in between.',
      verify: { expected: 'Help > About shows 12.3.1.1139 or later, and you know which other Veeam products to upgrade first.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.upgrade, S.checklist, S.paths, S.build],
    },
    {
      key: 'blockers',
      title: 'Clear the checklist blockers',
      diagramFocus: ['vbr12'],
      why: 'Some settings stop the upgrade or stop working afterwards. The v13 PowerShell module needs PowerShell 7, port 443 must be free for the web UI (and 6162 when upgrading from 12), and v13 removed or no longer supports some options.',
      cli: { tool: 'other', code: 'pwsh -v\nGet-NetTCPConnection -LocalPort 443 -State Listen -ErrorAction SilentlyContinue' },
      watchOut: 'Change scheduled tasks and scripts that call powershell.exe to call pwsh.exe. Reconfigure File Copy jobs that target the backup server, nested repository paths and UNC paths in Export VBK, and jobs using “transform previous backup chains into rollbacks”, which v13 removed.',
      verify: { expected: 'PowerShell 7 is installed, nothing else listens on port 443, and none of the removed or unsupported settings remain.' },
      rollback: 'Put back any script or job change you made.',
      sources: [S.checklist],
    },
    {
      key: 'prepare',
      title: 'Back up the configuration and stop the jobs',
      diagramFocus: ['vbr12', 'config'],
      why: 'Veeam asks for a configuration backup before the upgrade, with encryption turned on: without it, stored credentials aren’t in the backup. The latest run of every job should have succeeded, and nothing should be running when you start.',
      portal: {
        breadcrumb: [{ item: 'Main menu' }, { item: 'Configuration Backup' }],
        settings: [
          { setting: 'Encryption', value: 'On (enter the password at the prompt; keep it in your password manager)' },
          { setting: 'Back up now', value: 'Run it, and copy the backup file off the server' },
          { setting: 'Jobs', value: 'Disable scheduled, periodic and backup copy jobs; check no restore, Instant Recovery or SureBackup sessions are running' },
        ],
      },
      watchOut: 'Disable CDP policies for clusters you’re upgrading too. A snapshot of the backup server’s VM (if it’s a VM) gives a quicker way back than a configuration restore.',
      verify: { expected: 'A configuration backup from today copied off the server, every job’s last run succeeded, and nothing is running.' },
      rollback: 'Re-enable the jobs.',
      sources: [S.checklist],
    },
    {
      key: 'upgrade',
      title: 'Run the upgrade wizard',
      diagramFocus: ['vbr12', 'vbr13'],
      why: 'The wizard upgrades the backup server. Its configuration check flags anything that would stop the upgrade, and the last page lists the components it will upgrade.',
      portal: {
        breadcrumb: [{ item: 'v13 ISO' }, { item: 'Setup.exe' }, { item: 'Upgrade' }],
        settings: [
          { setting: 'Component', value: 'Veeam Backup & Replication' },
          { setting: 'Licence', value: 'Your existing licence file (v10 to v12 files work)' },
          { setting: 'Configuration check', value: 'Fix every failed item before going on' },
          { setting: 'Update remote components automatically', value: 'On' },
        ],
      },
      watchOut: 'Mount the image on the backup server (for a VM, through your hypervisor’s tools) and run Setup.exe rather than individual installers from its folders.',
      verify: { expected: 'The wizard finishes and reports the upgrade succeeded.' },
      rollback: 'Restore the backup server’s VM snapshot, or install a clean server and restore the configuration backup.',
      sources: [S.upgrade, S.launch, S.review],
    },
    {
      key: 'components',
      title: 'Update remote components and agents',
      diagramFocus: ['vbr13', 'proxies'],
      why: 'Jobs can’t use proxies, repositories and other remote components until they match the backup server. When you open the console, Veeam offers to upgrade any it didn’t update automatically. Agents for Windows and Linux older than 6.3.1 stop working and need upgrading straight away.',
      portal: {
        breadcrumb: [{ item: 'Veeam Backup & Replication console' }, { item: 'Components Update' }],
        settings: [
          { setting: 'Remote servers', value: 'Upgrade every one listed' },
          { setting: 'Agents', value: 'Upgrade Veeam Agents below 6.3.1 (Windows and Linux)' },
        ],
      },
      watchOut: 'If a remote server was offline, run the update later from the main menu or by reopening the console. Remote consoles need upgrading too.',
      verify: { expected: 'The Components Update wizard shows nothing left to upgrade.' },
      rollback: 'As for the upgrade: the VM snapshot or a configuration restore.',
      sources: [S.after, S.checklist],
    },
    {
      key: 'jobs',
      title: 'Re-enable jobs and check the first runs',
      diagramFocus: ['vbr13', 'proxies'],
      why: 'Turn the jobs you disabled back on and watch the first runs. Then take a new configuration backup, because the old one is from version 12.',
      portal: {
        settings: [
          { setting: 'Jobs', value: 'Enable the scheduled, periodic and backup copy jobs and CDP policies you disabled' },
          { setting: 'Configuration Backup', value: 'Run a new encrypted configuration backup' },
          { setting: 'Help > About', value: 'Check the version is 13' },
        ],
      },
      watchOut: 'Check the release notes’ known issues for v13 against what you back up before deciding a failure is your setup.',
      verify: { expected: 'Help > About shows version 13, the first scheduled runs succeed, and a new configuration backup exists.' },
      rollback: 'Fix failing jobs from their logs; restore the VM snapshot only if the server itself can’t be fixed.',
      sources: [S.after, S.build],
    },
  ],
  finalChecks: 'Help > About on {{vbrServer}} shows version 13, the Components Update wizard has nothing left, every job and backup copy job has run successfully, agents are on supported versions, and a new encrypted configuration backup is stored off the server.',
  teardown: 'Delete the backup server’s pre-upgrade VM snapshot after a few days of successful jobs, and keep the version 12 configuration backup until you have a tested one from 13.',
  related: {
    tools: ['backup-retention-calculator', 'storage-iops-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['proxmox-backup-server', 'aws-backup-plan-vault-lock', 'aws-s3-object-lock-immutable-backups'],
  },
  nextSteps: [
    { label: 'Back up Proxmox VE with Proxmox Backup Server', href: '/guides/proxmox-backup-server' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Veeam Backup & Replication 12 support end?', answer: 'Veeam lists end of support and security fixes for version 12 in February 2027. End of fix was November 2025.' },
    { question: 'Can I upgrade straight from Veeam 12.0 or 12.1 to 13?', answer: 'No. The in-place upgrade needs 12.3.1 (build 12.3.1.1139) or later. Follow Veeam’s KB2053 upgrade paths to reach that first.' },
    { question: 'Do I need a new licence file for Veeam 13?', answer: 'No. Version 13 uses the same licence file format as versions 10, 11 and 12, so your existing file works.' },
    { question: 'Why do my Veeam PowerShell scripts fail after the upgrade?', answer: 'The version 13 PowerShell module needs PowerShell 7. Change scripts and scheduled tasks to run with pwsh.exe instead of powershell.exe.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 18 Dec 2026 by build chat 2 (C2 proposal batch A) under the label-to-source check, from Veeam’s product lifecycle page, the Help Center upgrade pages for version 13 (upgrade overview, Upgrade Checklist for build 13.2.0.193, Start Upgrade Wizard, Review Components, After Upgrade) and KB2053 and KB4696. Not run: Veeam runs on Windows and needs a licence, neither available in this workspace. Ours, not Veeam’s: the pwsh -v and Get-NetTCPConnection checks (standard PowerShell 7 and Windows cmdlets), the VM snapshot as a quicker way back, copying the configuration backup off the server, and the teardown. The checklist has many more items for Cloud Connect, plug-ins and storage integrations; the guide points readers to it rather than repeating them.',
}
