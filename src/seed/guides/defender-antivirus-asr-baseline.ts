/**
 * G2: Microsoft Defender Antivirus and ASR rules baseline (baseline). Sources checked 10 Dec 2026 against Microsoft
 * Learn: Attack surface reduction overview (requirements: Defender Antivirus active mode, real-time protection,
 * cloud-delivered protection, components ≤2 versions old; E5 recommended for reporting, Event Viewer otherwise;
 * Windows only), ASR rules deployment (plan, test in Audit, enable, manage; standard protection rules can go to Block
 * or Warn without testing), ASR rules reference (rule names and GUIDs; three standard protection rules; LSA protection
 * makes the LSASS rule redundant), Enable ASR rules (Intune Endpoint security → Attack surface reduction → Windows →
 * Attack Surface Reduction Rules; device groups; mode values; PowerShell syntax; ASR-only exclusions; Get-MpPreference;
 * precedence), ASR report (Reports → Endpoints → Attack surface reduction rules; DeviceEvents ActionType 'Asr…'),
 * and Get-MpComputerStatus.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  overview: { title: 'Attack surface reduction (ASR) rules overview', url: `${LEARN}/defender-endpoint/attack-surface-reduction-rules-overview` },
  deploy: { title: 'Attack surface reduction rules deployment overview', url: `${LEARN}/defender-endpoint/attack-surface-reduction-rules-deployment` },
  reference: { title: 'Attack surface reduction rules reference', url: `${LEARN}/defender-endpoint/attack-surface-reduction-rules-reference` },
  enable: { title: 'Enable attack surface reduction rules', url: `${LEARN}/defender-endpoint/attack-surface-reduction-rules-configure` },
  report: { title: 'Attack surface reduction rules report', url: `${LEARN}/defender-endpoint/attack-surface-reduction-rules-report` },
  status: { title: 'Get-MpComputerStatus', url: `${LEARN}/powershell/module/defender/get-mpcomputerstatus` },
}

export const defenderAntivirusAsrBaseline: GuideSeed = {
  slug: 'defender-antivirus-asr-baseline',
  title: 'Microsoft Defender Antivirus and ASR rules baseline',
  summary: 'Use Microsoft Defender attack surface reduction (ASR) rules to stop common attack behaviour, like Office spawning processes, obfuscated scripts and LSASS credential theft, by turning on the three standard protection rules straight away and auditing the rest before blocking them.',
  outcome: 'By the end Defender Antivirus is confirmed active, the standard protection rules block on every Windows device, the other high-value rules have been audited and moved to Block in stages, and exclusions exist only where audit data justified them.',
  inShort: 'To deploy ASR rules with Intune, check Defender Antivirus is in active mode with real-time and cloud-delivered protection, then create Endpoint security → Attack surface reduction → Create policy (Platform Windows, Profile Attack Surface Reduction Rules). Set the three standard protection rules (vulnerable signed drivers, LSASS credential stealing, WMI persistence) to Block, put the rest in Audit, assign to a pilot device group, review the ASR report, add narrow exclusions if needed, then move rules to Block ring by ring.',
  keyPoints: [
    { point: 'ASR rules need Defender Antivirus in active mode with real-time and cloud-delivered protection on: not passive mode under another antivirus.' },
    { point: 'The three standard protection rules can usually go straight to Block; test all others in Audit first.' },
    { point: 'Assign ASR policies to device groups, not user groups.' },
    { point: 'Add exclusions only for what audit data shows, and keep them narrow.' },
    { point: 'Intune or Group Policy settings override local PowerShell settings.' },
  ],
  guideType: 'baseline',
  category: 'endpoint-security',
  vendors: ['microsoft'],
  product: 'Microsoft Defender for Endpoint',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'ASR rules are part of Microsoft Defender Antivirus; Microsoft recommends E5 (or equivalent) for reporting in the Defender portal',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center, Microsoft Defender portal, Windows 10/11 Pro or Enterprise and Windows Server 2012 R2+ (December 2026)',
  licences: 'Rules work without E5. The Defender portal’s ASR report and advanced hunting need Defender for Endpoint (Microsoft recommends E5 or equivalent); otherwise use Windows Event Viewer.',
  roles: [{ role: 'Endpoint Security Manager in Intune (to create the policy)' }, { role: 'Security Reader in Microsoft Defender (to read the ASR report)' }],
  prerequisites: [
    { item: 'Windows devices enrolled in Intune, using Microsoft Defender Antivirus as their antivirus.' },
    { item: 'A pilot device group, for example {{pilotGroup}}, covering a mix of roles (finance, developers, admins).' },
  ],
  blastRadius: 'Rules in Block mode stop matching behaviour on every device in the assigned groups, which can break line-of-business apps or Office macros that rely on it.',
  productionWarning: 'Keep all non-standard rules in Audit until the report shows what they would block. Expand Block mode ring by ring, and tell the service desk what an ASR block notification looks like.',
  sceneSlug: 'guide-defender-asr',
  variables: [
    { key: 'policyName', label: 'Policy name', default: 'ASR - Windows - baseline', pattern: '^[A-Za-z0-9 ._()-]{3,80}$' },
    { key: 'pilotGroup', label: 'Pilot device group', default: 'ASR pilot devices', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
  ],
  steps: [
    {
      key: 'prereqs',
      title: 'Check Defender Antivirus is active',
      diagramFocus: ['devices'],
      why: 'ASR rules only work when Defender Antivirus is the active antivirus with real-time protection on. In passive mode (alongside another antivirus) they don’t apply.',
      powershell: '# On a test device\nGet-MpComputerStatus | Format-List AMRunningMode, RealTimeProtectionEnabled, AMProductVersion',
      watchOut: 'Cloud-delivered protection is critical to ASR, so devices must be able to reach the Defender Antivirus cloud service.',
      verify: { expected: 'AMRunningMode is Normal (active) and RealTimeProtectionEnabled is True.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.overview, S.status],
    },
    {
      key: 'policy',
      title: 'Create the ASR policy in Intune',
      diagramFocus: ['policy'],
      why: 'An Intune endpoint security policy manages the rules centrally and overrides anything set locally.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Endpoint security' }, { item: 'Attack surface reduction' }, { item: 'Create policy' }],
        settings: [
          { setting: 'Platform', value: 'Windows' },
          { setting: 'Profile', value: 'Attack Surface Reduction Rules' },
          { setting: 'Name', value: '{{policyName}}' },
        ],
      },
      verify: { expected: '{{policyName}} appears under Attack surface reduction.' },
      rollback: 'Delete the policy before it’s assigned.',
      sources: [S.enable],
    },
    {
      key: 'standard',
      title: 'Block the three standard protection rules',
      diagramFocus: ['policy', 'block'],
      why: 'Microsoft says these three can typically go straight to Block without testing: they stop behaviour that legitimate software rarely needs.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Configuration settings' }],
        settings: [
          { setting: 'Block abuse of exploited vulnerable signed drivers', value: 'Block', note: '56a863a9-875e-4185-98a7-b882c64b5ce5' },
          { setting: 'Block credential stealing from the Windows local security authority subsystem (lsass.exe)', value: 'Block', note: '9e6c4e1f-7d60-472f-ba1a-a39ef669e4b2' },
          { setting: 'Block persistence through WMI event subscription', value: 'Block', note: 'e6db77e5-3df2-4cf1-b95a-636979351e5b' },
        ],
      },
      watchOut: 'If LSA protection (and Credential Guard) is already on, the LSASS rule adds no extra protection, but enabling it does no harm.',
      verify: { expected: 'All three rules show Block in the policy.' },
      rollback: 'Set the rule to Audit or Not configured.',
      sources: [S.reference, S.deploy],
    },
    {
      key: 'audit',
      title: 'Put the other high-value rules in Audit',
      diagramFocus: ['policy', 'audit'],
      why: 'These rules stop very common attack techniques but can catch legitimate macros and scripts. Audit mode records what they would block without stopping anything.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Configuration settings' }],
        settings: [
          { setting: 'Block executable content from email client and webmail', value: 'Audit' },
          { setting: 'Block all Office applications from creating child processes', value: 'Audit' },
          { setting: 'Block Office applications from injecting code into other processes', value: 'Audit' },
          { setting: 'Block JavaScript or VBScript from launching downloaded executable content', value: 'Audit' },
          { setting: 'Block execution of potentially obfuscated scripts', value: 'Audit' },
        ],
      },
      verify: { expected: 'These five rules show Audit.' },
      rollback: 'Set the rules to Not configured.',
      sources: [S.reference, S.deploy],
    },
    {
      key: 'assign',
      title: 'Assign to a pilot device group',
      diagramFocus: ['devices', 'policy'],
      why: 'ASR policies apply to devices, so assign them to Microsoft Entra device groups. A varied pilot shows which teams’ tools trip which rules.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Assignments' }],
        settings: [{ setting: 'Included groups', value: '{{pilotGroup}}', note: 'A device group' }],
      },
      verify: { shell: 'powershell', code: '# On a pilot device after it syncs: list each rule and its mode (1 Block, 2 Audit)\n$p = Get-MpPreference\n0..($p.AttackSurfaceReductionRules_Ids.Count - 1) | ForEach-Object { [pscustomobject]@{ Id = $p.AttackSurfaceReductionRules_Ids[$_]; Action = $p.AttackSurfaceReductionRules_Actions[$_] } } | Format-Table -AutoSize', expected: 'Three rules with Action 1 and five with Action 2.' },
      rollback: 'Remove the group from Assignments.',
      sources: [S.enable],
    },
    {
      key: 'review',
      title: 'Review what the audited rules would block',
      diagramFocus: ['report', 'audit'],
      why: 'A couple of weeks of audit data shows which rules are safe to block outright and which need an exclusion first.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Defender portal' }, { item: 'Reports' }, { item: 'Endpoints' }, { item: 'Attack surface reduction rules' }],
        settings: [
          { setting: 'Detections tab', value: 'Audited and blocked events by rule, device and file' },
          { setting: 'Advanced hunting', value: 'DeviceEvents | where ActionType startswith "Asr"' },
          { setting: 'Without Defender for Endpoint', value: 'Windows Event Viewer on each device, or Windows Event Forwarding' },
        ],
      },
      verify: { expected: 'For each audited rule you know which (if any) legitimate files or apps it would have blocked.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.report, S.overview],
    },
    {
      key: 'exclusions',
      title: 'Add narrow exclusions only where needed',
      diagramFocus: ['policy'],
      why: 'An exclusion lets a specific legitimate file or folder do what a rule would block. Every exclusion is a gap, so keep them as narrow as the audit data allows.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Configuration settings' }, { item: 'ASR only per rule exclusions' }],
        settings: [
          { setting: 'Exclusions', value: 'Full paths of the specific files the report flagged, on the rule that fired', note: 'Not whole drives or user folders' },
          { setting: 'Attack surface reduction only exclusions', value: 'Only if a path must be excluded from every rule' },
        ],
      },
      watchOut: 'Per-rule exclusions appear once a rule is set to Audit, Block or Warn. Paths in Attack surface reduction only exclusions apply to all ASR rules, not just the one that fired.',
      verify: { shell: 'powershell', code: '(Get-MpPreference).AttackSurfaceReductionOnlyExclusions', expected: 'Only the paths you added.' },
      rollback: 'Remove the path from the exclusion list.',
      sources: [S.enable],
    },
    {
      key: 'block',
      title: 'Move audited rules to Block, ring by ring',
      diagramFocus: ['block', 'devices'],
      why: 'Switching rules to Block in stages, pilot first and then wider rings, limits the impact if something was missed in audit.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Configuration settings' }],
        settings: [
          { setting: 'Audited rules with no legitimate hits', value: 'Block (or Warn, which lets users unblock)' },
          { setting: 'Assignments', value: 'Add wider device groups once the pilot is quiet' },
        ],
      },
      verify: { expected: 'The ASR report Configuration tab shows the rules in Block across the device groups you’ve rolled out to.' },
      rollback: 'Set the rule back to Audit; behaviour is allowed again at the next policy sync.',
      sources: [S.deploy, S.enable],
    },
  ],
  goodLooksLike: [
    { item: 'Defender Antivirus is active, with real-time and cloud-delivered protection, on every Windows device.' },
    { item: 'The three standard protection rules block everywhere.' },
    { item: 'The other high-value rules block, with a short, justified exclusion list.' },
    { item: 'Someone reviews the ASR report regularly.' },
  ],
  related: {
    tools: ['intune-compliance-baseline', 'windows-event-id-lookup', 'gpo-intune-mapper'],
    walkthroughs: ['intune-compliance-conditional-access', 'aitm-phishing-token-theft'],
    articles: ['intune-compliance-policies-guide', 'group-policy-to-intune-migration'],
    cheatSheets: ['kql'],
    guides: ['intune-bitlocker', 'intune-windows-laps'],
  },
  nextSteps: [
    { label: 'BitLocker with Intune', href: '/guides/intune-bitlocker' },
    { label: 'Windows Event ID Lookup', href: '/apps/windows-event-id-lookup' },
    { label: 'Group Policy to Intune Mapper', href: '/apps/gpo-intune-mapper' },
  ],
  faqs: [
    { question: 'Which ASR rules should I turn on first?', answer: 'The three standard protection rules: vulnerable signed drivers, credential stealing from LSASS, and persistence through WMI event subscription. Microsoft says these can typically go to Block without testing.' },
    { question: 'Do ASR rules work with a third-party antivirus?', answer: 'No. Microsoft Defender Antivirus must be enabled and in active mode; ASR rules don’t apply when it’s in passive mode.' },
    { question: 'What’s the difference between Audit, Block and Warn?', answer: 'Audit logs what would be blocked without stopping it; Block stops it; Warn blocks but lets the user choose to continue.' },
    { question: 'Do I need Microsoft 365 E5 for ASR rules?', answer: 'No. The rules work without it, but the Defender portal’s reporting and advanced hunting need Defender for Endpoint; without it, use Windows Event Viewer.' },
    { question: 'Why are my PowerShell ASR settings ignored?', answer: 'Local PowerShell settings have the lowest precedence: Intune, Configuration Manager or Group Policy overwrite conflicting values.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: ASR overview (requirements quoted: active mode, real-time protection, cloud-delivered protection, component versions; licensing; Windows only), deployment overview (four phases; standard rules to Block/Warn without testing), rules reference (names, GUIDs, three standard rules, LSA protection note), Enable ASR (Intune path and profile, device groups, mode values, PowerShell list command, ASR-only exclusions, precedence), ASR report (portal path, tabs, DeviceEvents Asr action types). Get-MpComputerStatus properties per its reference. The five audited rules are our choice of common high-value rules from the reference list.',
}
