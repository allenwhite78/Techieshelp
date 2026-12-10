import type { Scene } from '../../walkthroughs/types'

/** G2 BitLocker: Intune sends a silent disk encryption policy; the device saves its key to Entra ID, then encrypts. Azure icons. */
export const intuneBitlockerScene: Scene = {
  slug: 'guide-intune-bitlocker',
  title: 'Silent BitLocker',
  summary: 'Intune sends the disk encryption policy to the pilot devices. Each device saves its recovery key to Microsoft Entra ID first, then encrypts in the background with TPM-only startup. The helpdesk can read a key when needed, and rotate it afterwards.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'policy', kind: 'azure:intune', label: '{{policyName}}', sublabel: 'Endpoint security · Disk encryption', x: 60, y: 200, w: 240, h: 104 },
    { id: 'devices', kind: 'azure:devices', label: '{{pilotGroup}}', sublabel: 'TPM · UEFI · Secure Boot', x: 460, y: 200, w: 220, h: 104 },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'recovery keys', x: 860, y: 80, w: 220, h: 104, hidden: true },
    { id: 'helpdesk', kind: 'azure:users', label: 'Helpdesk', sublabel: 'reads are audited', x: 860, y: 340, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'push', from: 'policy', to: 'devices', kind: 'net:flow', route: 'straight', text: 'policy' },
    { id: 'escrow', from: 'devices', to: 'entra', kind: 'net:flow', route: 'straight', text: 'key first', hidden: true },
    { id: 'read', from: 'helpdesk', to: 'entra', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'show key', hidden: true },
  ],
  steps: [
    { id: 'policy', title: 'A silent encryption policy', caption: 'Intune sends {{policyName}} to {{pilotGroup}}: encrypt without prompts, TPM-only startup.', actions: [{ do: 'packet', edge: 'push', label: 'policy' }] },
    { id: 'escrow', title: 'Key saved before encryption', caption: 'Each device stores its recovery key in Microsoft Entra ID, and only then starts encrypting.', actions: [{ do: 'show', target: ['entra', 'escrow'] }, { do: 'packet', edge: 'escrow', label: 'key', colour: 'lime' }, { do: 'badge', target: 'devices', text: 'encrypting', tone: 'warn', sticky: true, at: 900 }] },
    { id: 'done', title: 'Encrypted, nobody asked', caption: 'Encryption finishes in the background. The Encryption report shows each device’s status.', actions: [{ do: 'badge', target: 'devices', text: 'encrypted', tone: 'ok', sticky: true }] },
    { id: 'recover', title: 'Recovery, then rotation', caption: 'The helpdesk reads a key when a device needs it (audited), then rotates it so the old one stops working.', actions: [{ do: 'show', target: ['helpdesk', 'read'] }, { do: 'badge', target: 'entra', text: 'rotated', tone: 'ok', at: 1000 }] },
  ],
  related: { walkthroughs: ['intune-compliance-conditional-access'] },
}
