/**
 * G6 (EDR), guide 1: switch from another endpoint protection product to Microsoft Defender for Endpoint without a
 * gap or a clash: prepare, run Defender Antivirus in passive mode alongside the old product with mutual exclusions,
 * onboard and test, then remove the old product and let Defender go active.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026 (Microsoft Learn):
 * - Switch to Defender for Endpoint, phase 1: update devices; licence Plan 1 or 2; grant access through unified RBAC;
 *   check proxy and connectivity; capture a performance baseline (perfmon).
 * - Phase 2: on Windows 10/11 Defender Antivirus goes passive automatically when onboarded alongside another AV, and
 *   active once it's uninstalled; on Windows Server you may need to reinstall or re-enable it and set passive mode with
 *   ForceDefenderPassiveMode = 1 under HKLM\SOFTWARE\Policies\Microsoft\Windows Advanced Threat Protection; Event 5007
 *   confirms; exclude Defender's processes and folders in the old product; add the old product to Defender Antivirus
 *   exclusions (Intune, Configuration Manager, Group Policy) with full-path process exclusions; tamper protection
 *   (Settings > Endpoints > General > Advanced features); device groups with Full - remediate threats automatically.
 * - Phase 3: Settings > Endpoints > Onboarding; detection test; Get-MpComputerStatus|select AMRunningMode shows
 *   Passive mode; keep updates flowing in passive mode; uninstall the old product with the vendor's help; Defender
 *   usually goes active automatically; Device Health Report; Endpoints > Device inventory.
 * - Defender Antivirus on Windows Server: Install-WindowsFeature -Name Windows-Defender; set ForceDefenderPassiveMode
 *   to 0 for active mode (then restart, in the uninstall procedure); tamper protection stops passive mode once active;
 *   Get-Service -Name windefend.
 * Not run here (no Windows devices or Defender tenant).
 */
import type { GuideSeed } from '.'

const L = 'https://learn.microsoft.com/en-us/defender-endpoint'
const S = {
  p1: { title: 'Switch to Defender for Endpoint, phase 1: prepare', url: `${L}/switch-to-mde-phase-1` },
  p2: { title: 'Switch to Defender for Endpoint, phase 2: set up', url: `${L}/switch-to-mde-phase-2` },
  p3: { title: 'Switch to Defender for Endpoint, phase 3: onboard', url: `${L}/switch-to-mde-phase-3` },
  server: { title: 'Configure Microsoft Defender Antivirus on Windows Server', url: `${L}/microsoft-defender-antivirus-windows-server-configure` },
}

export const switchEdrDefenderEndpoint: GuideSeed = {
  slug: 'switch-edr-defender-endpoint',
  title: 'Switch your EDR to Microsoft Defender for Endpoint without a gap',
  summary: 'Move from another endpoint protection product to Microsoft Defender for Endpoint the way Microsoft lays it out: prepare and licence, run Defender Antivirus in passive mode beside the old product with exclusions both ways, onboard a pilot and test detection, then uninstall the old product so Defender goes active, ring by ring.',
  outcome: 'By the end every device reports to Defender for Endpoint with Defender Antivirus active, the old product is gone, and at no point were devices unprotected or running two active antivirus engines.',
  inShort: 'Update devices, licence Plan 1 or 2 and grant roles. On Windows Server, make sure Defender Antivirus is installed and set ForceDefenderPassiveMode to 1; Windows 10 and 11 go passive on their own. Exclude Defender’s processes in the old product and the old product in Defender. Onboard a pilot ring, run the detection test and check AMRunningMode shows Passive mode. Then uninstall the old product with its vendor’s help, confirm Defender goes active, and repeat ring by ring.',
  keyPoints: [
    { point: 'Run Defender Antivirus in passive mode next to the old product until the old one is removed: never two active engines.' },
    { point: 'Windows 10 and 11 switch to passive and back automatically; Windows Server needs ForceDefenderPassiveMode.' },
    { point: 'Exclusions go both ways: Defender’s processes in the old product, the old product’s in Defender, by full path.' },
    { point: 'Keep Defender Antivirus updates flowing while it’s passive.' },
    { point: 'Move in rings: pilot, then the rest, with the old product still installed until each ring checks out.' },
  ],
  guideType: 'migrate',
  category: 'endpoint-security',
  vendors: ['microsoft'],
  product: 'Microsoft Defender for Endpoint',
  difficulty: 'advanced',
  timeMinutes: 120,
  costNote: 'Needs Defender for Endpoint Plan 1 or Plan 2 licences (cost depends on your agreement)',
  freeToTry: false,
  worksWith: 'Windows 10, Windows 11, Windows Server 2016 to 2025, Microsoft Defender portal (December 2026)',
  licences: 'Microsoft Defender for Endpoint Plan 1 or Plan 2 (or a suite that includes it).',
  roles: [{ role: 'Security Administrator in the Defender portal' }, { role: 'Intune or Group Policy admin for the devices' }, { role: 'Admin on the old product’s console' }],
  prerequisites: [
    { item: 'A pilot ring of devices ({{pilotGroup}}), including at least one Windows Server if you have servers.' },
    { item: 'The old product’s uninstall method and any uninstall password or token, from its vendor (stored in your password manager).' },
    { item: 'A change window and a named contact at the old vendor’s support.' },
  ],
  blastRadius: 'Every device you move. A wrong exclusion or two active engines can slow or crash devices; a gap leaves them unprotected.',
  productionWarning: 'Don’t uninstall the old product from a ring until Defender shows those devices onboarded, healthy and in passive mode.',
  sceneSlug: 'guide-edr-switch',
  variables: [
    { key: 'pilotGroup', label: 'Pilot device group', default: 'EDR pilot devices', pattern: '^[A-Za-z0-9 ._-]{1,64}$' },
    { key: 'oldProduct', label: 'Current product', default: 'Fabrikam Endpoint', pattern: '^[A-Za-z0-9 ._-]{1,64}$' },
  ],
  steps: [
    {
      key: 'prepare',
      title: 'Prepare: update, licence, roles and a baseline',
      diagramFocus: ['portal'],
      why: 'Microsoft’s first phase gets the basics in place: devices and the old product up to date, licences provisioned, people able to sign in to the Defender portal, devices able to reach the service, and a performance baseline to compare against later.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Defender portal' }, { item: 'Permissions and roles' }],
        settings: [
          { setting: 'Licences', value: 'Defender for Endpoint Plan 1 or Plan 2, provisioned' },
          { setting: 'Roles', value: 'Custom roles assigned to Entra security groups (unified RBAC)' },
          { setting: 'Baseline', value: 'Process list, CPU, memory and free disk on pilot devices (perfmon on Windows)' },
        ],
      },
      verify: { expected: 'Licences show as provisioned, the security team can sign in, and you have baseline numbers for the pilot devices.' },
      rollback: 'Nothing to undo.',
      sources: [S.p1],
    },
    {
      key: 'server-passive',
      title: 'On Windows Server: install Defender Antivirus and set passive mode',
      diagramFocus: ['server'],
      why: 'Windows 10 and 11 always have Defender Antivirus and go passive on their own next to another product. Windows Server may have had it removed or disabled, and needs telling to stay passive.',
      cli: { tool: 'other', code: '# elevated PowerShell on each server\nInstall-WindowsFeature -Name Windows-Defender\nNew-Item -Path \'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows Advanced Threat Protection\' -Force | Out-Null\nNew-ItemProperty -Path \'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows Advanced Threat Protection\' `\n  -Name ForceDefenderPassiveMode -PropertyType DWord -Value 1 -Force\nGet-Service -Name windefend' },
      watchOut: 'Set passive mode before onboarding. Once tamper protection is on and the device has gone active, it won’t go back to passive even if the value is 1.',
      verify: { expected: 'The WinDefend service is running, and event 5007 in the Microsoft-Windows-Windows Defender Operational log shows ForceDefenderPassiveMode (or PassiveMode) as 0x1.' },
      rollback: 'Set ForceDefenderPassiveMode to 0 only once the old product is gone (step 6).',
      sources: [S.server, S.p2],
    },
    {
      key: 'exclusions',
      title: 'Add exclusions both ways',
      diagramFocus: ['old', 'server'],
      why: 'Two security products scanning each other cause slowdowns and false detections. Microsoft lists the Defender processes and folders to exclude in the old product, and recommends full-path process exclusions for the old product in Defender.',
      portal: {
        breadcrumb: [{ item: 'Intune' }, { item: 'Configuration profile' }, { item: 'Microsoft Defender Antivirus Exclusions' }],
        settings: [
          { setting: 'In {{oldProduct}}', value: 'Microsoft’s list: MsSense.exe, SenseIR.exe and the other Sense processes; MsMpEng.exe, NisSrv.exe, MpCmdRun.exe; the Platform\\4.18.* folders' },
          { setting: 'In Defender Antivirus', value: '{{oldProduct}}’s processes and folders, by full path (from the vendor)' },
        ],
      },
      watchOut: 'Use full paths, not process names alone, so a lookalike file elsewhere isn’t excluded too.',
      verify: { expected: 'Both products show the other’s exclusions in their policies.' },
      rollback: 'Remove the exclusions once the old product is uninstalled.',
      sources: [S.p2],
    },
    {
      key: 'setup',
      title: 'Set up tamper protection and device groups',
      diagramFocus: ['portal'],
      why: 'Tamper protection stops malware turning Defender off. Device groups set the automation level and who can see which devices.',
      portal: {
        breadcrumb: [{ item: 'Defender portal' }, { item: 'Settings' }, { item: 'Endpoints' }],
        settings: [
          { setting: 'General > Advanced features > Tamper protection', value: 'On, then Save' },
          { setting: 'Permissions > Device groups > + Add device group', value: '{{pilotGroup}}, automation level Full - remediate threats automatically' },
        ],
      },
      verify: { expected: 'Tamper protection shows On, and the device group exists with its matching rule.' },
      rollback: 'Turn tamper protection off or delete the group.',
      sources: [S.p2],
    },
    {
      key: 'onboard',
      title: 'Onboard the pilot ring and test',
      diagramFocus: ['portal', 'server'],
      why: 'Onboarding connects devices to Defender for Endpoint while the old product keeps protecting them. The detection test and the passive-mode check prove both are working before anything is removed.',
      portal: {
        breadcrumb: [{ item: 'Defender portal' }, { item: 'Settings' }, { item: 'Endpoints' }, { item: 'Onboarding' }],
        settings: [{ setting: 'Operating system / Deployment method', value: 'Per OS: Intune, Configuration Manager, Group Policy or a local script' }],
      },
      cli: { tool: 'other', code: '# elevated PowerShell on a pilot device\nGet-MpComputerStatus | Select AMRunningMode' },
      watchOut: 'Keep Defender Antivirus updates flowing even in passive mode.',
      verify: { expected: 'AMRunningMode shows Passive mode, the device appears in Endpoints > Device inventory, and Microsoft’s detection test raises an alert.' },
      rollback: 'Offboard the device; the old product is still installed and protecting it.',
      sources: [S.p3],
    },
    {
      key: 'cutover',
      title: 'Uninstall the old product and let Defender go active',
      diagramFocus: ['old', 'server'],
      why: 'With the old product gone, Defender Antivirus on Windows 10 and 11 usually goes active by itself. On Windows Server, set ForceDefenderPassiveMode back to 0 and restart. Do it ring by ring, comparing against the baseline.',
      cli: { tool: 'other', code: '# Windows Server only, after {{oldProduct}} is uninstalled\nSet-ItemProperty -Path \'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows Advanced Threat Protection\' `\n  -Name ForceDefenderPassiveMode -Value 0\nRestart-Computer\n# afterwards\nGet-MpComputerStatus | Select AMRunningMode' },
      watchOut: 'Tell users and the service desk the date for each ring, and keep the old vendor’s support contact until the last ring is done. If a device stays passive, follow Microsoft’s “stuck in passive mode” troubleshooting.',
      verify: { expected: 'AMRunningMode no longer shows Passive mode, the Device Health Report shows Defender Antivirus active, and performance is in line with the baseline.' },
      rollback: 'Reinstall {{oldProduct}} on the ring and set ForceDefenderPassiveMode back to 1 on servers.',
      sources: [S.p3, S.server],
    },
  ],
  finalChecks: 'Every device is onboarded, AMRunningMode isn’t passive anywhere, the old product is gone, tamper protection is on, exclusions for the old product are removed, and performance matches the baseline.',
  teardown: 'Remove the old product’s exclusions from Defender, cancel its licences, and keep the baseline and ring dates in the change record.',
  related: {
    tools: ['windows-error-translator', 'port-lookup'],
    walkthroughs: ['edr-detect-contain-remediate', 'ransomware-kill-chain'],
    articles: ['incident-response-first-hour-m365-phishing-ransomware'],
    cheatSheets: [],
    guides: ['defender-endpoint-onboarding-intune', 'defender-antivirus-asr-baseline', 'intune-compliance-conditional-access'],
  },
  nextSteps: [
    { label: 'Onboard devices to Defender for Endpoint with Intune', href: '/guides/defender-endpoint-onboarding-intune' },
    { label: 'Defender Antivirus and ASR baseline', href: '/guides/defender-antivirus-asr-baseline' },
  ],
  faqs: [
    { question: 'Can Defender Antivirus and another antivirus run together?', answer: 'Yes, with Defender in passive mode. On Windows 10 and 11 it switches to passive on its own when onboarded next to another product; on Windows Server you set ForceDefenderPassiveMode to 1.' },
    { question: 'How do I check whether Defender is passive or active?', answer: 'Run Get-MpComputerStatus | Select AMRunningMode in an elevated PowerShell window.' },
    { question: 'Does Defender go active after I uninstall the old product?', answer: 'Usually yes on Windows 10 and 11. On Windows Server, set ForceDefenderPassiveMode to 0 and restart.' },
    { question: 'Do I still need Defender updates while it’s passive?', answer: 'Yes. Microsoft says to keep updates flowing in passive mode.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G6, EDR) under the label-to-source check. Not run (no Windows devices or Defender tenant). The PowerShell registry lines set the value Microsoft documents through Registry Editor (phase 2) and the .reg file (Server page); the cmdlets are standard PowerShell. The comms and vendor-contact advice is ours, from the migrate guide standard. Vendor-specific steps for the old product are left to its vendor.',
}
