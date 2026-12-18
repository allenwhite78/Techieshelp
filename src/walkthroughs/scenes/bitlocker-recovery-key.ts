import type { Scene } from '../types'

/**
 * BitLocker recovery (Microsoft Learn: BitLocker recovery overview, recovery process, preboot recovery screen): the
 * TPM releases the key only when the measured boot matches; changes such as firmware updates, boot order or Secure
 * Boot changes, a cleared TPM or too many PIN attempts trigger recovery. The preboot screen shows the recovery key ID
 * and asks for the 48-digit recovery password. Keys are backed up to Microsoft Entra ID (Entra joined or hybrid
 * joined devices; not Entra registered), AD DS (domain joined), a Microsoft account (personal devices), or printed or
 * saved. Users can view keys for devices they own at myaccount.microsoft.com unless the tenant restricts it; admins
 * use the Intune admin centre or Entra ID; Intune or Configuration Manager can rotate the password on demand.
 */
export const bitlockerRecoveryKey: Scene = {
  slug: 'bitlocker-recovery-key',
  title: 'BitLocker recovery: where the key lives and how it’s retrieved',
  summary: 'Why a PC suddenly asks for its BitLocker recovery key, how the key ID on the screen finds the right key, where keys are stored (Entra ID, Active Directory, a Microsoft account), self-service and helpdesk retrieval, and rotation.',
  category: 'windows',
  notation: 'network',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'laptop', kind: 'net:client', label: 'Laptop', sublabel: 'BitLocker on C:', x: 40, y: 230, w: 200, h: 110 },
    { id: 'tpm', kind: 'net:certificate', label: 'TPM', sublabel: 'holds the unlock key', x: 40, y: 30, w: 200, h: 100 },
    { id: 'entra', kind: 'net:cloud', label: 'Microsoft Entra ID', sublabel: 'keys for joined devices', x: 520, y: 70, w: 240, h: 110 },
    { id: 'ad', kind: 'net:server', label: 'Active Directory', sublabel: 'keys for domain PCs', x: 520, y: 400, w: 240, h: 110 },
    { id: 'user', kind: 'net:user', label: 'User', sublabel: 'on another device', x: 940, y: 70, w: 210, h: 110 },
    { id: 'helpdesk', kind: 'net:user', label: 'Helpdesk', sublabel: 'Intune admin centre', x: 940, y: 240, w: 210, h: 110 },
  ],
  edges: [
    { id: 'unlock', from: 'tpm', to: 'laptop', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'escrow', from: 'laptop', to: 'entra', kind: 'net:link', fromSide: 'right', toSide: 'left' },
    { id: 'escrow-ad', from: 'laptop', to: 'ad', kind: 'net:link', fromSide: 'right', toSide: 'left' },
    { id: 'self', from: 'user', to: 'entra', kind: 'net:link', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'hd', from: 'helpdesk', to: 'entra', kind: 'net:link', fromSide: 'left', toSide: 'bottom' },
    { id: 'hd-ad', from: 'helpdesk', to: 'ad', kind: 'net:link', fromSide: 'bottom', toSide: 'right' },
  ],
  steps: [
    {
      id: 'normal', title: 'A normal start: the TPM unlocks it',
      caption: 'The TPM holds the drive’s unlock key and releases it only if the start-up looks exactly as it did before: same firmware, settings and boot files. On a normal day that happens silently, and nobody sees BitLocker at all.',
      actions: [{ do: 'packet', edge: 'unlock', label: 'boot matches ✓', colour: 'lime', locked: true }],
    },
    {
      id: 'escrow', title: 'The key is backed up when BitLocker turns on',
      caption: 'When BitLocker is switched on, a 48-digit recovery password is created and backed up: to Entra ID for Entra-joined or hybrid-joined PCs, to Active Directory for domain PCs. Intune can refuse to encrypt until the backup has worked.',
      actions: [{ do: 'packet', edge: 'escrow', label: 'recovery password' }, { do: 'packet', edge: 'escrow-ad', label: 'recovery password', at: 600 }],
    },
    {
      id: 'trigger', title: 'Something changed: recovery mode',
      caption: 'A firmware update, a changed boot order or Secure Boot setting, a cleared TPM, or too many wrong PINs makes the start-up look different. The TPM keeps the key to itself, and the PC stops at the blue BitLocker recovery screen.',
      actions: [{ do: 'packet', edge: 'unlock', label: 'boot changed ✗', colour: 'rose' }, { do: 'badge', target: 'laptop', text: 'BitLocker recovery', tone: 'fail', at: 900 }],
    },
    {
      id: 'keyid', title: 'The key ID finds the right key',
      caption: 'The screen shows a recovery key ID, and often says where the key was saved. A device can have several keys over time, so matching the ID, or its first eight characters, is how you find the one that opens this drive.',
      actions: [{ do: 'badge', target: 'laptop', text: 'Key ID: 4290B6C0-…', tone: 'warn' }, { do: 'highlight', target: 'laptop', colour: 'amber' }],
    },
    {
      id: 'self', title: 'Self-service from another device',
      caption: 'On a phone or another PC, the user signs in at myaccount.microsoft.com, opens Devices, picks the laptop and chooses View BitLocker Keys. This is allowed by default for devices they own; the tenant can turn it off.',
      actions: [{ do: 'packet', edge: 'self', label: 'View BitLocker Keys' }, { do: 'packet', edge: 'self', label: '48 digits', colour: 'lime', reverse: true, at: 900, locked: true }],
    },
    {
      id: 'helpdesk', title: 'Helpdesk retrieval',
      caption: 'Support staff find the device in the Intune admin centre or Entra ID and open its recovery keys, or use Active Directory for domain PCs. Check who is asking before reading out a key: it unlocks everything on the drive. Reads are audited.',
      actions: [{ do: 'packet', edge: 'hd', label: 'recovery keys' }, { do: 'packet', edge: 'hd-ad', label: 'domain PC', at: 700 }, { do: 'badge', target: 'helpdesk', text: 'verify identity first', tone: 'warn', at: 1200 }],
    },
    {
      id: 'rotate', title: 'Use it once, then rotate it',
      caption: 'Once a recovery password has been read out or typed in, treat it as used. Intune or Configuration Manager can rotate it, creating a new one and backing it up. Before planned firmware updates, suspend BitLocker so the next start doesn’t trigger recovery.',
      actions: [{ do: 'packet', edge: 'escrow', label: 'new password', colour: 'violet' }, { do: 'badge', target: 'laptop', text: 'rotated ✓', tone: 'ok', at: 900 }],
    },
    {
      id: 'missing', title: 'When there’s no key to find',
      caption: 'Personal (Entra-registered) devices don’t back keys up to Entra ID; check the user’s Microsoft account instead. Look for older duplicate device records too. Without the key or a backup of the data, the drive can’t be read: that’s the point of encryption.',
      actions: [{ do: 'badge', target: 'entra', text: 'registered ≠ joined', tone: 'warn' }, { do: 'highlight', target: ['entra', 'laptop'], colour: 'amber' }],
    },
  ],
  related: { tools: ['intune-compliance-baseline', 'windows-event-id-lookup'], walkthroughs: ['secure-boot-2023-certificates', 'windows-laps', 'intune-compliance-conditional-access'] },
}
