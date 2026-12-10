import type { Scene } from '../../walkthroughs/types'

/** G2 Windows LAPS: Intune sends the policy, devices rotate and back up to Entra ID, a named role recovers. Azure icons. */
export const intuneWindowsLapsScene: Scene = {
  slug: 'guide-intune-windows-laps',
  title: 'Windows LAPS with Intune',
  summary: 'Intune sends a Windows LAPS policy to a device group; each device sets its own random local admin password, backs it up to Microsoft Entra ID and rotates it; only a named role can read it, and every read is audited.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'intune', kind: 'azure:intune', label: 'Intune', sublabel: '{{policyName}}', x: 60, y: 60, w: 190, h: 104 },
    { id: 'devices', kind: 'azure:devices', label: '{{pilotGroup}}', sublabel: 'unique password each', x: 60, y: 300, w: 190, h: 104 },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'LAPS enabled', x: 480, y: 300, w: 200, h: 104 },
    { id: 'helpdesk', kind: 'azure:users', label: 'Desktop support', sublabel: 'password/read role', x: 880, y: 300, w: 200, h: 104, hidden: true },
    { id: 'audit', kind: 'azure:log-analytics', label: 'Audit log', sublabel: 'every recovery', x: 880, y: 60, w: 200, h: 104, hidden: true },
  ],
  edges: [
    { id: 'policy', from: 'intune', to: 'devices', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'LAPS policy' },
    { id: 'backup', from: 'devices', to: 'entra', kind: 'net:flow', route: 'straight', text: 'backup every {{ageDays}} days', hidden: true },
    { id: 'recover', from: 'helpdesk', to: 'entra', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'recover', hidden: true },
    { id: 'log', from: 'entra', to: 'audit', kind: 'net:link', fromSide: 'top', toSide: 'left', hidden: true },
  ],
  steps: [
    { id: 'enable', title: 'LAPS switched on in Entra ID', caption: 'The tenant allows devices to back up local admin passwords to Microsoft Entra ID.', actions: [{ do: 'badge', target: 'entra', text: 'LAPS: Yes', tone: 'ok', sticky: true }] },
    { id: 'policy', title: 'Intune sends the policy', caption: 'A Windows LAPS policy goes to a device group, never a user group: back up to Entra ID, rotate every {{ageDays}} days, {{length}} characters.', actions: [{ do: 'packet', edge: 'policy', label: 'policy' }] },
    { id: 'rotate', title: 'Each device sets and backs up its own password', caption: 'Every device has a different random password, stored in Entra ID and changed on schedule.', actions: [{ do: 'show', target: 'backup' }, { do: 'packet', edge: 'backup', label: 'encrypted', locked: true }, { do: 'badge', target: 'devices', text: 'unique ✓', tone: 'ok', sticky: true, at: 1300 }] },
    { id: 'recover', title: 'Only a named role can read it, and it’s audited', caption: 'Desktop support recovers one device’s password when needed; the read is logged and the password resets after use.', actions: [{ do: 'show', target: ['helpdesk', 'recover', 'audit', 'log'] }, { do: 'packet', edge: 'recover', label: 'recover' }, { do: 'badge', target: 'audit', text: 'logged', tone: 'ok', at: 1200 }] },
  ],
  related: { walkthroughs: ['entra-pim-activation'] },
}
