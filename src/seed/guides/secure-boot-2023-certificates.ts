/**
 * Deadline guide D4 (content plan 12 Dec 2026), lock-out risk, draft for Chalks: Secure Boot 2023 certificate update for
 * Intune-managed Windows devices (operate). Sources checked 12 Dec 2026 against Microsoft Support:
 * - KB5062710, Windows Secure Boot certificate expiration and CA updates: the 2011 certificates start expiring in June 2026
 *   (Microsoft Corporation KEK CA 2011 on 24 June 2026, replaced by KEK 2K CA 2023).
 * - KB5062713, IT-managed updates:
 *   - a scheduled task every 12 hours applies Windows UEFI CA 2023 to DB, then the Option ROM and UEFI CA 2023 certificates (if the
 *     2011 CA is present), then KEK 2K CA 2023, then the boot manager after a restart; allow 48 hours and one or more restarts;
 *   - test at least 4 sample devices per category; some devices need OEM firmware;
 *   - Confirm-SecureBootUEFI should be True; events 1801 (not applied) and 1808 (applied).
 * - KB5073196, Intune method: Devices → Manage devices → Configuration → Create → New Policy, Windows 10 and later, Settings catalog.
 *   Three Secure Boot settings: Enable Secureboot Certificate Updates (AvailableUpdates), Configure High Confidence Opt-Out and
 *   Configure Microsoft Update Managed Opt In. Certificates applied to firmware can't be removed from Windows, only through the
 *   firmware interface. Pro editions: error 65000 was fixed on 27 Jan 2026.
 * - KB5084490, model-based targeting: Tenant administration → Assignment filters → Create → Managed devices.
 * - KB5068202, registry keys: SecureBoot\Servicing UEFICA2023Status (NotStarted, InProgress or Updated) and UEFICA2023Error. Single-device
 *   test: reg add ... AvailableUpdates 0x5944, then Start-ScheduledTask "\Microsoft\Windows\PI\Secure-Boot-Update", restart at 0x4100 and
 *   run the task again.
 * - KB5016061, events: System log, TPM-WMI.
 *   - 1801: certificates updated but not applied. 1808: fully updated.
 *   - 1795: firmware error, so contact the OEM. 1796: unexpected error.
 *   - 1032: BitLocker conflict; the commands are copied from the KB:
 *     Manage-bde -Protectors -Disable %systemdrive% -RebootCount 2, then Manage-bde -Protectors -Enable %systemdrive%.
 * - KB5068008 FAQ (Q7): after a firmware reset to defaults, a device that boots the 2023-signed boot manager won't boot if the firmware
 *   lacks Windows UEFI CA 2023; reapply the certificate to DB from a recovery USB. Expired devices still boot (Q1).
 * - KB5079373 (re-audit, 12 Dec 2026): Secure Boot should not be disabled to work around certificate expiration (the FAQ answer).
 * - KB5085790, known issues: event 1795 on some Azure Trusted Launch VMs (KEK), with no customer action yet.
 */
import type { GuideSeed } from '.'

const SUP = 'https://support.microsoft.com/help'
const S = {
  expiry: { title: 'Windows Secure Boot certificate expiration and CA updates (KB5062710)', url: `${SUP}/5062710` },
  itManaged: { title: 'Secure Boot certificate updates: guidance for IT professionals and organizations (KB5062713)', url: 'https://support.microsoft.com/en-us/servicing/os/secure-boot/2025/06/secure-boot-certificate-updates-guidance-for-it-professionals-and-organizations' },
  intune: { title: 'Microsoft Intune method of Secure Boot for Windows devices with IT-managed updates (KB5073196)', url: 'https://support.microsoft.com/en-us/servicing/os/secure-boot/2025/11/microsoft-intune-method-of-secure-boot-for-windows-devices-with-it-managed-updates' },
  models: { title: 'Applying Secure Boot certificate update settings using model-based targeting in Microsoft Intune (KB5084490)', url: 'https://support.microsoft.com/en-us/servicing/os/secure-boot/2026/03/applying-secure-boot-certificate-update-settings-using-model-based-targeting-in-microsoft-intune' },
  registry: { title: 'Registry key updates for Secure Boot: Windows devices with IT-managed updates (KB5068202)', url: 'https://support.microsoft.com/en-us/servicing/os/secure-boot/2025/09/registry-key-updates-for-secure-boot-windows-devices-with-it-managed-updates' },
  events: { title: 'Secure Boot DB and DBX variable update events (KB5016061)', url: 'https://support.microsoft.com/en-us/servicing/os/windows/2022/06/secure-boot-db-and-dbx-variable-update-events' },
  faq: { title: 'Frequently asked questions about the Secure Boot update process (KB5068008)', url: 'https://support.microsoft.com/en-us/servicing/os/secure-boot/2025/09/frequently-asked-questions-about-the-secure-boot-update-process' },
  expire: { title: 'When Secure Boot certificates expire on Windows devices (KB5079373)', url: 'https://support.microsoft.com/en-us/servicing/os/secure-boot/2026/02/when-secure-boot-certificates-expire-on-windows-devices' },
  issues: { title: 'Known issues and resolutions for Secure Boot certificates updates (KB5085790)', url: 'https://support.microsoft.com/en-us/servicing/os/secure-boot/2026/03/known-issues-and-resolutions-for-secure-boot-certificates-updates' },
}

const STATUS = "Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\SecureBoot\\Servicing' | Format-List UEFICA2023Status, UEFICA2023Error"
const EVENTS = "Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 1801, 1808, 1795, 1796, 1032 } -MaxEvents 20 | Format-Table TimeCreated, Id, Message -Wrap"

export const secureBoot2023Certificates: GuideSeed = {
  slug: 'secure-boot-2023-certificates',
  title: 'Secure Boot 2023 certificates: update managed Windows devices',
  summary: 'Microsoft’s 2011 Secure Boot certificates began expiring in June 2026. Check Secure Boot is on, record each device’s status, make sure BitLocker recovery keys are escrowed and firmware is current, then roll the 2023 certificates out with Intune’s Settings catalog, model by model, and confirm each device reports Updated.',
  outcome: 'By the end your Intune-managed Windows devices have the 2023 Secure Boot certificates and boot manager, each reports UEFICA2023Status = Updated with event 1808, and you rolled it out one hardware model at a time.',
  inShort: 'Microsoft’s 2011 Secure Boot certificates began expiring in June 2026; devices still boot afterwards but stop getting new boot-level protections. For Intune-managed Windows devices, check Confirm-SecureBootUEFI returns True, make sure BitLocker recovery keys are escrowed, and update firmware. Then create a Settings catalog profile with Enable Secureboot Certificate Updates, assigned with a filter to a few devices of each model. A scheduled task applies the certificates over about 48 hours and a restart or more. Success is UEFICA2023Status = Updated under HKLM\\SYSTEM\\CurrentControlSet\\Control\\SecureBoot\\Servicing and event 1808.',
  keyPoints: [
    { point: 'The 2011 certificates began expiring in June 2026: devices still boot, but lose new boot-level fixes.' },
    { point: 'Escrow BitLocker recovery keys and update firmware before you start.' },
    { point: 'Roll out with Intune’s Settings catalog, a few devices per hardware model first.' },
    { point: 'Allow about 48 hours and one or more restarts per device.' },
    { point: 'Certificates written to firmware can’t be removed from Windows: plan as one-way.' },
  ],
  guideType: 'operate',
  category: 'windows',
  vendors: ['microsoft'],
  product: 'Microsoft Intune',
  difficulty: 'advanced',
  timeMinutes: 90,
  costNote: 'Free (built into Windows and Intune); allow a week or two for a staged rollout',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Intune-managed Windows 11 and Windows 10 (ESU or LTSC 2021) devices with UEFI Secure Boot on (December 2026)',
  licences: 'Microsoft Intune. Pro, Enterprise and Education editions can take the Settings catalog policy.',
  roles: [{ role: 'Intune Administrator (or Policy and Profile Manager) to create the profile and assignment filters' }, { role: 'Rights to read BitLocker recovery keys for the pilot devices' }],
  prerequisites: [
    { item: 'Windows devices enrolled in Intune, on a current monthly update.' },
    { item: 'BitLocker recovery keys for every pilot device escrowed in Microsoft Entra ID (see the BitLocker guide).' },
    { item: 'The latest firmware (BIOS/UEFI) from each manufacturer for your hardware models.' },
    { item: 'A pilot device group with at least 4 devices of each hardware model you run.' },
  ],
  blastRadius: 'The boot process of every device the profile reaches. A firmware bug can stop a device updating or, after a later firmware reset, stop it booting until the certificate is reapplied.',
  productionWarning: 'Go model by model. Assign to a handful of devices of one model, wait until they report Updated and still boot after restarts, then widen. Microsoft says to test at least 4 devices per category.',
  lockout: {
    beforeYouStart: 'Confirm Secure Boot is on (Confirm-SecureBootUEFI returns True). Confirm every pilot device’s BitLocker recovery key is escrowed and you can read it. Install current firmware from the manufacturer. Pick at least 4 devices of each hardware model as the pilot, and keep recovery media to hand.',
    undo: 'Remove the device or group from the profile’s assignment to stop any further steps. Certificates already written to firmware can’t be removed from Windows, only from the firmware setup screen, so treat the change as one-way. If a device asks for its BitLocker recovery key, enter it from Intune or Entra. If a firmware reset later leaves a device unable to boot (the firmware lacks Windows UEFI CA 2023 but Windows boots the 2023 boot manager), Microsoft’s fix is to reapply that certificate to DB from a recovery USB.',
  },
  sceneSlug: 'guide-secure-boot-2023',
  variables: [
    { key: 'profile', label: 'Intune profile name', default: 'Secure Boot certificate update', pattern: '^.{1,100}$' },
    { key: 'model', label: 'Pilot hardware model', default: 'Contoso Laptop 14', pattern: '^.{1,100}$', help: 'As Intune reports it in the device’s Model field.' },
  ],
  steps: [
    {
      key: 'enabled',
      title: 'Check Secure Boot is on',
      diagramFocus: ['devices'],
      why: 'Devices with Secure Boot off don’t take the certificate update at all; they need their firmware settings looked at first.',
      powershell: 'Confirm-SecureBootUEFI',
      verify: { shell: 'powershell', code: 'Confirm-SecureBootUEFI', expected: 'True.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.itManaged, S.expire],
    },
    {
      key: 'baseline',
      title: 'Record each pilot device’s current state',
      diagramFocus: ['devices'],
      why: 'Knowing where a device starts (NotStarted, InProgress or Updated) tells you what the rollout changed and whether a device was already done.',
      powershell: `${STATUS}\n${EVENTS}`,
      watchOut: 'Event 1808 means the device already has the 2023 certificates and boot manager; 1801 means they aren’t applied yet. A device that’s already Updated doesn’t need the profile.',
      verify: { shell: 'powershell', code: STATUS, expected: 'UEFICA2023Status is NotStarted, InProgress or Updated, and UEFICA2023Error is 0 or absent.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.registry, S.events],
    },
    {
      key: 'prepare',
      title: 'Escrow recovery keys and update firmware',
      diagramFocus: ['devices', 'firmware'],
      why: 'Changing Secure Boot variables can trigger BitLocker recovery on some configurations, and some firmware needs an update before it accepts the new certificates.',
      portal: {
        breadcrumb: [{ item: 'Intune admin center' }, { item: 'Devices' }, { item: 'A pilot device' }, { item: 'Recovery keys' }],
        settings: [
          { setting: 'BitLocker recovery key', value: 'Present for every pilot device' },
          { setting: 'Firmware', value: 'The manufacturer’s latest BIOS/UEFI for each model' },
          { setting: 'Pilot', value: 'At least 4 devices of {{model}} (and of each other model)' },
        ],
      },
      verify: { expected: 'Every pilot device has a recovery key in Intune and current firmware.' },
      rollback: 'Nothing to undo.',
      sources: [S.itManaged, S.events],
    },
    {
      key: 'filter',
      title: 'Create an assignment filter for one hardware model',
      diagramFocus: ['intune'],
      why: 'Manufacturers implement Secure Boot differently, so Microsoft recommends scoping the rollout by model.',
      portal: {
        breadcrumb: [{ item: 'Intune admin center' }, { item: 'Tenant administration' }, { item: 'Assignment filters' }, { item: 'Create' }, { item: 'Managed devices' }],
        settings: [
          { setting: 'Filter name', value: 'Secure Boot pilot: {{model}}' },
          { setting: 'Platform', value: 'Windows 10 and later' },
          { setting: 'Rule', value: 'Device model equals {{model}}' },
        ],
      },
      verify: { expected: 'The filter preview lists your pilot devices of {{model}} and nothing else.' },
      rollback: 'Delete the filter (once no profile uses it).',
      sources: [S.models],
    },
    {
      key: 'profile',
      title: 'Turn on the certificate update with a Settings catalog profile',
      diagramFocus: ['intune', 'devices'],
      why: 'Enable Secureboot Certificate Updates tells Windows to start applying the 2023 certificates and boot manager on the devices it reaches.',
      portal: {
        breadcrumb: [{ item: 'Intune admin center' }, { item: 'Devices' }, { item: 'Manage devices' }, { item: 'Configuration' }, { item: 'Create' }, { item: 'New Policy' }],
        settings: [
          { setting: 'Platform / Profile type', value: 'Windows 10 and later / Settings catalog' },
          { setting: 'Name', value: '{{profile}}' },
          { setting: 'Add settings', value: 'Search "Secure Boot" → Enable Secureboot Certificate Updates' },
          { setting: 'Enable Secureboot Certificate Updates', value: 'Enabled' },
          { setting: 'Assignments', value: 'The pilot group, include filtered devices: Secure Boot pilot: {{model}}' },
        ],
      },
      watchOut: 'Leave Configure High Confidence Opt-Out and Configure Microsoft Update Managed Opt In out of this profile unless you mean to change them: they control whether Microsoft applies the update automatically through monthly updates.',
      verify: { expected: 'The profile shows Succeeded for the pilot devices in Device and user check-in status.' },
      rollback: 'Remove the pilot group from the assignment. Steps already written to firmware stay.',
      sources: [S.intune, S.models],
    },
    {
      key: 'monitor',
      title: 'Wait, restart and check each pilot device',
      diagramFocus: ['devices', 'firmware'],
      why: 'A scheduled task applies the certificates in order every 12 hours, and the boot manager only switches after a restart.',
      powershell: `${STATUS}\n${EVENTS}`,
      watchOut: 'Allow about 48 hours and at least one restart. Event 1795 is a firmware error: contact the manufacturer. Event 1032 means BitLocker would go into recovery: suspend it for two restarts with Manage-bde -Protectors -Disable %systemdrive% -RebootCount 2, restart twice, then check it’s back on with Manage-bde -Protectors -Enable %systemdrive%.',
      verify: { shell: 'powershell', code: STATUS, expected: 'UEFICA2023Status is Updated, UEFICA2023Error is 0, event 1808 is logged, and the device still boots normally after another restart.' },
      rollback: 'If a device misbehaves, remove it from the assignment and contact the manufacturer with the event details. Have its BitLocker recovery key ready.',
      sources: [S.itManaged, S.registry, S.events, S.issues, S.faq],
    },
    {
      key: 'widen',
      title: 'Widen the rollout model by model',
      diagramFocus: ['intune', 'devices'],
      why: 'A model that updated cleanly in the pilot is very likely to update cleanly everywhere; a new model is a new risk.',
      portal: {
        settings: [
          { setting: 'Next model', value: 'A new filter and pilot of 4 or more devices, as above' },
          { setting: 'Proven models', value: 'Widen the assignment to all devices of that model' },
          { setting: 'Azure VMs and Hyper-V VMs', value: 'Check Microsoft’s known issues list first (event 1795 on some Azure Trusted Launch VMs)' },
        ],
      },
      verify: { expected: 'Every model you run is either fully Updated or has an open ticket with its manufacturer.' },
      rollback: 'Remove the wider assignment; devices already Updated stay updated.',
      sources: [S.models, S.issues],
    },
  ],
  finalChecks: 'Keep checking UEFICA2023Status across the fleet (an Intune remediation or compliance script works well) until every device reports Updated. Don’t turn Secure Boot off to work around a problem: Microsoft says it should stay on.',
  related: {
    tools: ['windows-event-id-lookup', 'windows-error-translator'],
    walkthroughs: ['windows-laps'],
    articles: ['windows-event-ids-every-admin-should-know', 'windows-11-readiness-and-autopilot'],
    guides: ['intune-bitlocker', 'intune-windows-update-rings-autopatch', 'intune-windows-autopilot'],
  },
  nextSteps: [
    { label: 'Escrow BitLocker recovery keys with Intune', href: '/guides/intune-bitlocker' },
  ],
  faqs: [
    { question: 'Will my devices stop booting when the 2011 Secure Boot certificates expire?', answer: 'No. Microsoft says devices without the new certificates keep starting and working normally, but they can no longer receive new boot-level protections such as Boot Manager updates and revocations.' },
    { question: 'When did the certificates start expiring?', answer: 'In June 2026: Microsoft Corporation KEK CA 2011 expired on 24 June 2026, the Microsoft UEFI CA 2011 on 27 June 2026, and the Windows Production PCA 2011 on 19 October 2026.' },
    { question: 'How long does the update take on a device?', answer: 'Microsoft says to allow about 48 hours and one or more restarts. A scheduled task runs every 12 hours and applies the certificates in order, then the boot manager after a restart.' },
    { question: 'Can I undo the Secure Boot certificate update?', answer: 'Not from Windows. Certificates applied to firmware can only be removed through the firmware interface, so plan it as a one-way change and pilot by model first.' },
    { question: 'What does event 1032 mean?', answer: 'Windows held the update back because the BitLocker configuration would trigger recovery. Suspend BitLocker for two restarts, restart twice, then check protection is back on.' },
    { question: 'Should I turn Secure Boot off if the update fails?', answer: 'No. Microsoft says Secure Boot shouldn’t be disabled to work around certificate expiration; fix firmware or BitLocker issues instead.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 30,
  reviewNotes: 'Draft for Chalks’ review (lock-out risk: boot chain and BitLocker), written 12 Dec 2026 by build chat 2 (content plan D4) from Microsoft Support KB5062710, KB5062713, KB5073196, KB5084490, KB5068202, KB5016061, KB5068008 and KB5085790. Every command is copied from those pages: Confirm-SecureBootUEFI, the Servicing registry values, and Manage-bde -RebootCount 2 for event 1032. The Get-ItemProperty and Get-WinEvent lines only read the documented values and events. The registry-key method (reg add AvailableUpdates 0x5944) is deliberately left out: Microsoft describes it for testing, and Intune is the managed route. Rollback: Microsoft says firmware certificates can only be removed through the firmware interface, and the guide treats the change as one-way. The firmware-reset recovery (reapply Windows UEFI CA 2023 from a recovery USB) is from KB5068008 Q7. Expiry dates from KB5062710’s table (KEK CA 2011 24 June, UEFI CA 2011 27 June, Production PCA 2011 19 October 2026).',
}
