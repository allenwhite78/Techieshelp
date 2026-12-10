/**
 * G2: BitLocker with Intune (baseline). Sources checked 10 Dec 2026 against Microsoft Learn: Encrypt Windows devices
 * with BitLocker in Intune (endpoint security disk encryption policy recommended over Settings Catalog; silent
 * encryption settings and TPM options; device prerequisites; recovery key escrow to Entra ID, 200-key limit; viewing
 * keys and the bitlockerKeys/key/read permission; encryption report; key rotation requirements; Rotate BitLockerKeys
 * RBAC), and Get-BitLockerVolume.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  bitlocker: { title: 'Encrypt Windows devices with BitLocker in Intune', url: `${LEARN}/intune/device-configuration/endpoint-security/encrypt-bitlocker-windows` },
  getVolume: { title: 'Get-BitLockerVolume', url: `${LEARN}/powershell/module/bitlocker/get-bitlockervolume` },
  getTpm: { title: 'Get-Tpm', url: `${LEARN}/powershell/module/trustedplatformmodule/get-tpm` },
  secureBoot: { title: 'Confirm-SecureBootUEFI', url: `${LEARN}/powershell/module/secureboot/confirm-securebootuefi` },
  reagentc: { title: 'REAgentC command-line options', url: `${LEARN}/windows-hardware/manufacture/desktop/reagentc-command-line-options` },
}

export const intuneBitlocker: GuideSeed = {
  slug: 'intune-bitlocker',
  title: 'BitLocker with Intune',
  summary: 'Turn on BitLocker silently on every Windows device, with no prompts for users, recovery keys stored in Microsoft Entra ID before encryption starts, a report that shows which devices are protected, and a safe way to rotate a key after it’s been read out.',
  outcome: 'By the end your Windows devices encrypt themselves silently, every recovery key is in Microsoft Entra ID, the helpdesk can read keys (with every read audited), and you can rotate a key after use.',
  inShort: 'To deploy BitLocker with Intune, create an Endpoint security → Disk encryption policy (Platform Windows, Profile BitLocker) with Require Device Encryption enabled, Allow Warning For Other Disk Encryption disabled, Allow Standard User Encryption enabled, TPM-only startup (no PIN or startup key), and recovery information saved to Microsoft Entra ID before BitLocker is enabled. Assign it to a pilot device group, check the Encryption report, then widen it. Devices need TPM, UEFI, Secure Boot and WinRE.',
  keyPoints: [
    { point: 'Use an Endpoint security disk encryption policy: Microsoft says the Settings Catalog lacks the TPM settings silent encryption needs.' },
    { point: 'Silent encryption only works with TPM-only startup: a startup PIN or key forces user interaction.' },
    { point: 'Require the recovery key to be saved to Microsoft Entra ID before encryption starts, or you can lose data.' },
    { point: 'Devices need TPM 1.2+, native UEFI, Secure Boot and a working WinRE.' },
    { point: 'Rotate a recovery key after anyone has read it out.' },
  ],
  guideType: 'baseline',
  category: 'endpoint',
  vendors: ['microsoft'],
  product: 'Microsoft Intune',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Included with Microsoft Intune; BitLocker is built into Windows Pro, Enterprise and Education',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Intune admin center, Windows 10 1809+ and Windows 11 (December 2026)',
  licences: 'Microsoft Intune for the devices, and a Windows edition that includes BitLocker.',
  roles: [
    { role: 'Endpoint Security Manager in Intune (to create the policy)' },
    { role: 'Help Desk Operator or Endpoint Security Administrator in Intune (to rotate keys)' },
    { role: 'Cloud Device Administrator or Helpdesk Administrator in Microsoft Entra ID (to read recovery keys)' },
  ],
  prerequisites: [
    { item: 'Windows devices joined (or hybrid joined) to Microsoft Entra ID and enrolled in Intune.' },
    { item: 'Devices with TPM 1.2 or later, native UEFI, Secure Boot on, and WinRE available.' },
    { item: 'A pilot device group, for example {{pilotGroup}}.' },
  ],
  blastRadius: 'Encrypts the drives of every device in the assigned groups. Devices whose keys aren’t in Microsoft Entra ID could become unrecoverable if they later need recovery.',
  productionWarning: 'Pilot first and check recovery keys appear before widening. Look for security baselines that turn on a TPM startup PIN or key: they conflict with silent encryption.',
  sceneSlug: 'guide-intune-bitlocker',
  variables: [
    { key: 'policyName', label: 'Policy name', default: 'BitLocker - Windows - silent', pattern: '^[A-Za-z0-9 ._()-]{3,80}$' },
    { key: 'pilotGroup', label: 'Pilot device group', default: 'BitLocker pilot devices', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'deviceName', label: 'A test device name', default: 'PC-PILOT-01', pattern: '^[A-Za-z0-9-]{1,15}$' },
  ],
  steps: [
    {
      key: 'readiness',
      title: 'Check devices can encrypt silently',
      diagramFocus: ['devices'],
      why: 'Silent encryption fails on devices without a TPM, in legacy BIOS mode, or with WinRE missing. Finding them first avoids a pilot full of errors.',
      powershell: '# On a test device, in an elevated PowerShell window\nGet-Tpm | Format-List TpmPresent, TpmReady\nConfirm-SecureBootUEFI\nreagentc /info',
      portal: {
        settings: [
          { setting: 'Windows', value: 'Windows 10 1809+ or Windows 11 (for standard users)' },
          { setting: 'Join type', value: 'Microsoft Entra joined or hybrid joined' },
          { setting: 'Firmware', value: 'TPM 1.2+, native UEFI, Secure Boot on, WinRE enabled' },
        ],
      },
      verify: { expected: 'TpmPresent and TpmReady are True, Confirm-SecureBootUEFI returns True, and reagentc reports Windows RE status: Enabled.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.bitlocker, S.getTpm, S.secureBoot, S.reagentc],
    },
    {
      key: 'policy',
      title: 'Create the disk encryption policy',
      diagramFocus: ['policy'],
      why: 'Microsoft recommends the Endpoint security BitLocker profile, which has the TPM startup settings silent encryption depends on.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Endpoint security' }, { item: 'Disk encryption' }, { item: 'Create Policy' }],
        settings: [
          { setting: 'Platform', value: 'Windows' },
          { setting: 'Profile', value: 'BitLocker' },
          { setting: 'Name', value: '{{policyName}}' },
        ],
      },
      watchOut: 'Don’t build BitLocker in the Settings Catalog: Microsoft says it lacks the TPM startup controls needed for reliable silent enablement.',
      verify: { expected: '{{policyName}} appears under Endpoint security → Disk encryption.' },
      rollback: 'Delete the policy before it’s assigned.',
      sources: [S.bitlocker],
    },
    {
      key: 'silent',
      title: 'Set it to encrypt without asking users',
      diagramFocus: ['policy', 'devices'],
      why: 'These three settings make Windows encrypt in the background, including for users who aren’t local administrators.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'BitLocker' }],
        settings: [
          { setting: 'Require Device Encryption', value: 'Enabled' },
          { setting: 'Allow Warning For Other Disk Encryption', value: 'Disabled' },
          { setting: 'Allow Standard User Encryption', value: 'Enabled', note: 'Appears once the warning setting is disabled' },
        ],
      },
      verify: { expected: 'All three settings show the values above.' },
      rollback: 'Set Require Device Encryption to Not configured. This stops new encryption; it doesn’t decrypt devices.',
      sources: [S.bitlocker],
    },
    {
      key: 'tpm',
      title: 'Use TPM-only startup',
      diagramFocus: ['policy', 'devices'],
      why: 'A startup PIN or USB key needs a person at the keyboard, which silent encryption can’t provide.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Operating System Drives' }],
        settings: [
          { setting: 'Require additional authentication at startup', value: 'Enabled' },
          { setting: 'Configure TPM startup', value: 'Require TPM (or Allow TPM)' },
          { setting: 'Configure TPM startup PIN', value: 'Do not allow startup PIN with TPM' },
          { setting: 'Configure TPM startup key', value: 'Do not allow startup key with TPM' },
          { setting: 'Configure TPM startup key and PIN', value: 'Do not allow startup key and PIN with TPM' },
        ],
      },
      watchOut: 'Other policies win arguments you don’t expect: a security baseline that requires a TPM PIN or startup key stops silent encryption on the same devices.',
      verify: { expected: 'Only TPM startup is allowed; PIN and key options are all “Do not allow”.' },
      rollback: 'Change the TPM settings back; devices already encrypted keep their current protectors.',
      sources: [S.bitlocker],
    },
    {
      key: 'escrow',
      title: 'Store recovery keys in Microsoft Entra ID first',
      diagramFocus: ['policy', 'entra'],
      why: 'A recovery key is the only way back in if the TPM refuses to unlock. Requiring it to be saved before encryption starts means no device is ever encrypted without one.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Operating System Drives' }],
        settings: [
          { setting: 'Save BitLocker recovery information to Microsoft Entra ID', value: 'Enabled' },
          { setting: 'Store recovery information in Microsoft Entra ID before enabling BitLocker', value: 'Required' },
          { setting: 'Client-driven recovery password rotation', value: 'Enable rotation on Microsoft Entra ID and hybrid joined devices' },
        ],
      },
      watchOut: 'Microsoft Entra ID holds at most 200 recovery keys per device; beyond that, silent encryption fails.',
      verify: { expected: 'Both storage settings are set, and rotation is enabled.' },
      rollback: 'Change the settings back. Keys already stored stay in Microsoft Entra ID.',
      sources: [S.bitlocker],
    },
    {
      key: 'assign',
      title: 'Assign to a pilot device group',
      diagramFocus: ['devices', 'policy'],
      why: 'A small pilot shows up conflicts and unsupported hardware before every laptop is affected.',
      portal: {
        breadcrumb: [{ item: '{{policyName}}' }, { item: 'Assignments' }],
        settings: [{ setting: 'Included groups', value: '{{pilotGroup}}', note: 'A device group' }],
      },
      verify: { shell: 'powershell', code: '# On {{deviceName}}, after the next sync\nGet-BitLockerVolume -MountPoint C: | Format-List VolumeStatus, ProtectionStatus, EncryptionPercentage, KeyProtector', expected: 'VolumeStatus FullyEncrypted (or EncryptionInProgress), ProtectionStatus On, and a Tpm and a RecoveryPassword protector.' },
      rollback: 'Remove the group from Assignments. Encrypted devices stay encrypted.',
      sources: [S.bitlocker, S.getVolume],
    },
    {
      key: 'keys',
      title: 'Confirm the recovery key is in Microsoft Entra ID',
      diagramFocus: ['entra', 'devices'],
      why: 'Check that the key really is stored before you trust the policy with every device, and that the people who need it can see it.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Devices' }, { item: 'All devices' }, { item: '{{deviceName}}' }, { item: 'Recovery keys' }],
        settings: [
          { setting: 'Show Recovery Key', value: 'Lists the key ID and recovery password', note: 'Every read is audited' },
          { setting: 'Who can read it', value: 'Cloud Device Administrator, Helpdesk Administrator (bitlockerKeys/key/read)' },
        ],
      },
      verify: { expected: 'The key ID shown matches the RecoveryPassword protector on {{deviceName}}.' },
      rollback: 'Nothing to undo: reading is audited but changes nothing. Rotate the key afterwards (next step).',
      sources: [S.bitlocker],
    },
    {
      key: 'report',
      title: 'Watch the Encryption report, then widen',
      diagramFocus: ['devices', 'policy'],
      why: 'The report shows which devices are encrypted and why others aren’t, so you can fix hardware problems before adding more groups.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Intune admin center' }, { item: 'Devices' }, { item: 'Monitor' }, { item: 'Encryption report' }],
        settings: [
          { setting: 'Pilot devices', value: 'Encrypted' },
          { setting: 'Then', value: 'Add more device groups in stages' },
        ],
      },
      verify: { expected: 'Pilot devices show as encrypted with no errors before you add the next group.' },
      rollback: 'Remove the newest group from the assignment.',
      sources: [S.bitlocker],
    },
    {
      key: 'rotate',
      title: 'Rotate a key after it’s been used',
      diagramFocus: ['entra', 'devices'],
      why: 'Once a recovery password has been read out to someone, treat it as known. Rotating replaces it with a fresh key stored in Microsoft Entra ID.',
      portal: {
        breadcrumb: [{ item: 'Devices' }, { item: 'All devices' }, { item: '{{deviceName}}' }, { item: '… (more)' }, { item: 'BitLocker key rotation' }],
        settings: [{ setting: 'Requires', value: 'Windows 10 1909+ or Windows 11, and rotation enabled in the policy' }],
      },
      verify: { expected: 'A new recovery key ID appears under Recovery keys for {{deviceName}}.' },
      rollback: 'Nothing to undo: the old key no longer works, by design.',
      sources: [S.bitlocker],
    },
  ],
  goodLooksLike: [
    { item: 'Every Windows device shows as encrypted in the Encryption report.' },
    { item: 'Every encrypted device has a recovery key in Microsoft Entra ID.' },
    { item: 'TPM-only startup, with no conflicting PIN or startup key policies.' },
    { item: 'The helpdesk rotates a key whenever one has been read out.' },
  ],
  related: {
    tools: ['intune-compliance-baseline', 'windows11-readiness', 'gpo-intune-mapper'],
    walkthroughs: ['intune-compliance-conditional-access'],
    articles: ['intune-compliance-policies-guide', 'windows-11-readiness-and-autopilot', 'group-policy-to-intune-migration'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['intune-windows-laps', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'Windows LAPS with Intune', href: '/guides/intune-windows-laps' },
    { label: 'Intune Compliance Baseline Generator', href: '/apps/intune-compliance-baseline' },
    { label: 'Windows 11 & Autopilot Readiness Checker', href: '/apps/windows11-readiness' },
  ],
  faqs: [
    { question: 'Why isn’t BitLocker turning on silently?', answer: 'The usual causes are a startup PIN or key required by another policy, a missing or unready TPM, legacy BIOS mode, Secure Boot off, WinRE disabled, or the recovery key not reaching Microsoft Entra ID.' },
    { question: 'Should I use the Settings Catalog for BitLocker?', answer: 'Microsoft recommends against it for BitLocker because it lacks the TPM startup controls needed for reliable silent enablement. Use Endpoint security → Disk encryption.' },
    { question: 'Where are BitLocker recovery keys stored with Intune?', answer: 'In Microsoft Entra ID, against the device. You can see them in Intune under the device’s Recovery keys, with the right role; every read is audited.' },
    { question: 'Will users be asked anything?', answer: 'Not with these settings: encryption runs in the background, including for standard users, as long as the device meets the hardware requirements.' },
    { question: 'Do I need to rotate a recovery key after using it?', answer: 'It’s good practice. Intune’s BitLocker key rotation remote action replaces the key and stores the new one in Microsoft Entra ID.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Encrypt Windows devices with BitLocker in Intune (canonical URL now under /intune/device-configuration/endpoint-security/; endpoint security Disk encryption → Windows → BitLocker recommended; Settings Catalog lacks TPM startup controls; silent settings and TPM options verbatim; prerequisites incl. 1809+ for standard users, TPM 1.2+, UEFI, Secure Boot, WinRE; Entra storage settings; 200-key limit; Recovery keys view, bitlockerKeys/key/read roles, audit; Encryption report; key rotation needs 1909+ and the rotation setting; Rotate BitLockerKeys via Help Desk Operator / Endpoint Security Administrator). Get-BitLockerVolume properties per its reference. Readiness commands per their own references (Get-Tpm, Confirm-SecureBootUEFI, REAgentC /info).',
}
