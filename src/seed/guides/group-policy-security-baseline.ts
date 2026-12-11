/**
 * G2 (lock-out risk, draft for Chalks): apply a Microsoft security baseline with Group Policy (baseline). Sources
 * checked 11 Dec 2026 against Microsoft Learn: Microsoft Security Compliance Toolkit (baselines for current Windows
 * client and Windows Server releases, Policy Analyzer to compare GPOs with a baseline or the local policy, LGPO;
 * download from the Microsoft Download Center), Windows security baselines (baselines ship as GPO backups; test
 * before deploying), Import-GPO (-BackupGpoName, -TargetName, -Path, -CreateIfNeeded), New-GPLink (-Name, -Target,
 * -LinkEnabled), Set-GPLink (-LinkEnabled Yes/No/Unspecified) and gpresult (/r, /h, /scope computer).
 */
import type { GuideSeed } from '.'

const GP = 'https://learn.microsoft.com/en-us/powershell/module/grouppolicy'
const S = {
  sct: { title: 'Microsoft Security Compliance Toolkit', url: 'https://learn.microsoft.com/en-us/windows/security/operating-system-security/device-management/windows-security-configuration-framework/security-compliance-toolkit-10' },
  baselines: { title: 'Windows security baselines', url: 'https://learn.microsoft.com/en-us/windows/security/operating-system-security/device-management/windows-security-configuration-framework/windows-security-baselines' },
  importGpo: { title: 'Import-GPO', url: `${GP}/import-gpo` },
  newLink: { title: 'New-GPLink', url: `${GP}/new-gplink` },
  setLink: { title: 'Set-GPLink', url: `${GP}/set-gplink` },
  getGpo: { title: 'Get-GPO', url: `${GP}/get-gpo` },
  removeGpo: { title: 'Remove-GPO', url: `${GP}/remove-gpo` },
  inherit: { title: 'Get-GPInheritance', url: `${GP}/get-gpinheritance` },
  gpresult: { title: 'gpresult', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/gpresult' },
}

export const groupPolicySecurityBaseline: GuideSeed = {
  slug: 'group-policy-security-baseline',
  title: 'Apply a Microsoft security baseline with Group Policy',
  summary: 'Download Microsoft’s security baseline for your Windows version from the Security Compliance Toolkit, compare it with what you already enforce using Policy Analyzer, import it as a new GPO, link it to a pilot OU only, check the result with gpresult, and widen it once nothing has broken. Disabling the link is the instant undo.',
  outcome: 'By the end a pilot OU gets Microsoft’s recommended security settings from a GPO you can switch off in one command, and you know which of your existing settings differ.',
  inShort: 'To apply a Microsoft security baseline, download it from the Security Compliance Toolkit, compare it with your current GPOs in Policy Analyzer, then import it with Import-GPO -CreateIfNeeded and link it only to a pilot OU with New-GPLink. Check it applied with gpresult, test the pilot’s apps for a week or two, and widen it OU by OU. Set-GPLink -LinkEnabled No switches it off instantly.',
  keyPoints: [
    { point: 'Baselines ship as GPO backups for each Windows client and Windows Server version.' },
    { point: 'Compare with Policy Analyzer before importing, so you know what changes.' },
    { point: 'Import into a new GPO and link it to a pilot OU only.' },
    { point: 'Setting the link to disabled undoes it without deleting anything.' },
    { point: 'Never link a new baseline at the domain root or the Domain Controllers OU first.' },
  ],
  guideType: 'baseline',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'Group Policy',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free: the Security Compliance Toolkit is a free download, and Group Policy is part of Windows Server',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Active Directory with Windows Server 2016 or later, Group Policy Management, Security Compliance Toolkit (December 2026)',
  licences: 'No extra licences.',
  roles: [{ role: 'Rights to create GPOs and link them to {{pilotOu}} (for example Group Policy Creator Owners plus delegated link rights)' }],
  prerequisites: [
    { item: 'A pilot OU ({{pilotOu}}) holding a few test devices that match the baseline’s Windows version.' },
    { item: 'A management machine with the Group Policy Management tools.' },
    { item: 'The baseline extracted to {{baselinePath}} from the Microsoft Download Center.' },
  ],
  blastRadius: 'Only the computers and users in {{pilotOu}}, until you link the GPO elsewhere.',
  productionWarning: 'Baselines tighten sign-in rights, remote access and legacy protocols. Some older apps or management tools can stop working, and some settings can stop admins signing in remotely. Pilot first.',
  lockout: {
    beforeYouStart: 'Use a pilot OU with test devices only, never the domain root or the Domain Controllers OU. Keep console (or out-of-band) access to at least one pilot device, and check you can still sign in to it locally and remotely after each change.',
    undo: 'From the management machine, disable the GPO’s link on the pilot OU with Set-GPLink and -LinkEnabled No (the command is in each step’s rollback), then run gpupdate /force on the device or wait for the next refresh. If you can’t reach the device remotely, sign in at its console. If it doesn’t pick up the change, move it out of the pilot OU.',
  },
  sceneSlug: 'guide-gpo-baseline',
  variables: [
    { key: 'baselinePath', label: 'Folder holding the baseline’s GPO backups', default: 'C:\\Baselines\\Windows 11\\GPOs', pattern: '^[A-Za-z]:\\\\[^"]{1,200}$' },
    { key: 'backupName', label: 'Baseline GPO name in the backup', default: 'MSFT Windows 11 - Computer', pattern: '^[^"]{3,128}$' },
    { key: 'gpoName', label: 'New GPO name', default: 'Baseline - Windows 11 - Computer', pattern: '^[^"]{3,128}$' },
    { key: 'pilotOu', label: 'Pilot OU', default: 'OU=Baseline Pilot,OU=Workstations,DC=contoso,DC=example', pattern: '^(OU|CN)=.+,DC=.+$' },
  ],
  steps: [
    {
      key: 'download',
      title: 'Download the right baseline',
      diagramFocus: ['sct'],
      why: 'Each Windows version has its own baseline, and Policy Analyzer and LGPO come in the same toolkit.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Download Center' }, { item: 'Microsoft Security Compliance Toolkit' }],
        settings: [
          { setting: 'Download', value: 'The baseline for your Windows client or Windows Server version, plus Policy Analyzer' },
          { setting: 'Extract to', value: '{{baselinePath}}' },
        ],
      },
      verify: { expected: 'The folder holds GPO backup folders and the baseline’s documentation spreadsheet.' },
      rollback: 'Nothing to undo.',
      sources: [S.sct, S.baselines],
    },
    {
      key: 'compare',
      title: 'Compare with what you already enforce',
      diagramFocus: ['sct', 'gpos'],
      why: 'Policy Analyzer shows where the baseline differs from your current GPOs, so you can spot settings that may conflict before anything changes.',
      portal: {
        breadcrumb: [{ item: 'Policy Analyzer' }, { item: 'Add' }],
        settings: [
          { setting: 'Import', value: 'The baseline GPO and your existing GPOs (from a backup)' },
          { setting: 'View/Compare', value: 'Look for conflicting and differing settings' },
        ],
      },
      verify: { expected: 'You have a list of settings that will change and any that conflict with existing GPOs.' },
      rollback: 'Nothing to undo: Policy Analyzer only reads.',
      sources: [S.sct],
    },
    {
      key: 'import',
      title: 'Import the baseline into a new GPO',
      diagramFocus: ['gpos'],
      why: 'A new, separate GPO keeps the baseline easy to switch off and easy to update when Microsoft releases a new one.',
      powershell: 'Import-GPO -BackupGpoName "{{backupName}}" -TargetName "{{gpoName}}" -Path "{{baselinePath}}" -CreateIfNeeded',
      verify: { shell: 'powershell', code: 'Get-GPO -Name "{{gpoName}}" | Format-List DisplayName, GpoStatus, ModificationTime', expected: 'The GPO {{gpoName}} exists. It isn’t linked anywhere yet, so nothing has changed.' },
      rollback: 'Remove-GPO -Name "{{gpoName}}" (it isn’t linked yet).',
      sources: [S.importGpo, S.getGpo, S.removeGpo],
    },
    {
      key: 'link',
      title: 'Link it to the pilot OU only',
      diagramFocus: ['gpos', 'pilot'],
      why: 'Linking to a small pilot OU limits any breakage to test devices.',
      powershell: 'New-GPLink -Name "{{gpoName}}" -Target "{{pilotOu}}" -LinkEnabled Yes',
      verify: { shell: 'powershell', code: '(Get-GPInheritance -Target "{{pilotOu}}").GpoLinks | Format-Table DisplayName, Enabled, Order', expected: '{{gpoName}} is listed as enabled on {{pilotOu}}.' },
      rollback: 'Set-GPLink -Name "{{gpoName}}" -Target "{{pilotOu}}" -LinkEnabled No',
      sources: [S.newLink, S.setLink, S.inherit],
    },
    {
      key: 'check',
      title: 'Check it applied on a pilot device',
      diagramFocus: ['pilot'],
      why: 'gpresult shows whether the GPO applied and, if not, why it was filtered out.',
      powershell: 'gpupdate /force\ngpresult /scope computer /r',
      verify: { shell: 'powershell', code: 'gpresult /h C:\\Temp\\gpresult.html', expected: '{{gpoName}} appears under Applied Group Policy Objects, and the report shows the baseline’s settings as winning.' },
      watchOut: 'Then test the pilot devices for a week or two: sign-in (local and remote), printing, line-of-business apps and your management tools.',
      rollback: 'Set-GPLink -Name "{{gpoName}}" -Target "{{pilotOu}}" -LinkEnabled No',
      sources: [S.gpresult],
    },
    {
      key: 'widen',
      title: 'Widen it one OU at a time',
      diagramFocus: ['gpos'],
      why: 'Rolling out by OU keeps any problem small and easy to reverse.',
      powershell: 'New-GPLink -Name "{{gpoName}}" -Target "OU=Workstations,DC=contoso,DC=example" -LinkEnabled Yes',
      watchOut: 'Record any setting you had to override in a separate, higher-precedence GPO rather than editing the baseline GPO, so updating to the next baseline stays simple.',
      verify: { expected: 'Each new OU’s devices show the GPO applied, with no new support tickets.' },
      rollback: 'Set-GPLink with -LinkEnabled No on the OU you just added.',
      sources: [S.newLink, S.baselines],
    },
  ],
  goodLooksLike: [
    { item: 'The current Microsoft baseline for each Windows version in use, in its own GPO.' },
    { item: 'Overrides kept in a separate GPO with a note of why.' },
    { item: 'Baselines rolled out by OU, piloted first.' },
    { item: 'New baselines compared with Policy Analyzer when Microsoft releases them.' },
  ],
  related: {
    tools: ['password-policy-checker', 'conditional-access-planner'],
    walkthroughs: ['ad-attack-paths-defender-view', 'kerberos-authentication'],
    articles: ['least-privilege-entra-admin-roles'],
    guides: ['active-directory-new-forest', 'domain-controller-upgrade'],
  },
  nextSteps: [
    { label: 'Upgrade your domain controllers', href: '/guides/domain-controller-upgrade' },
  ],
  faqs: [
    { question: 'Where do I get the Microsoft security baselines?', answer: 'From the Microsoft Security Compliance Toolkit on the Microsoft Download Center. Each Windows client and Windows Server version has its own baseline.' },
    { question: 'How do I import a security baseline into Group Policy?', answer: 'Use Import-GPO with -BackupGpoName, -TargetName, -Path and -CreateIfNeeded to create a new GPO from the baseline’s backup.' },
    { question: 'How do I undo a baseline quickly?', answer: 'Disable its link with Set-GPLink -LinkEnabled No, then run gpupdate /force on affected devices.' },
    { question: 'What is Policy Analyzer for?', answer: 'It compares GPOs, such as a baseline and your existing policies, and highlights conflicting and differing settings.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 90,
  reviewNotes: 'Audit 11 Dec 2026 (build chat 2, focus plan C.2.4), admin only: checked all 15 steps against Learn (Security Compliance Toolkit, Import-GPO, New-GPLink, Set-GPLink, Get-GPInheritance, Remove-GPO). Parameters and the pilot-OU, disable-link undo all match. No changes needed. Draft for Chalks’ review (lock-out risk), written 11 Dec 2026 from Microsoft Learn: Security Compliance Toolkit, Windows security baselines, Import-GPO, New-GPLink, Set-GPLink and gpresult. The “widen” OU is a placeholder example.',
}
