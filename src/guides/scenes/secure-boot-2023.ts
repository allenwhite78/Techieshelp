import type { Scene } from '../../walkthroughs/types'

/** Deadline guide D4: Intune turns on the Secure Boot certificate update for one hardware model; a scheduled task writes the 2023 certificates to firmware and the device boots the 2023 boot manager. Network notation. */
export const secureBoot2023Scene: Scene = {
  slug: 'guide-secure-boot-2023',
  title: 'Secure Boot 2023 certificate update',
  summary: 'An Intune Settings catalog profile, filtered to one hardware model, turns on the Secure Boot certificate update. On each device a scheduled task writes the 2023 certificates to the firmware’s DB and KEK, and after a restart the device boots the 2023-signed boot manager and reports Updated.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 340 },
  nodes: [
    { id: 'intune', kind: 'net:cloud', label: 'Microsoft Intune', sublabel: 'Settings catalog · {{model}} filter', x: 40, y: 120, w: 280, h: 104 },
    { id: 'devices', kind: 'net:client', label: 'Windows device', sublabel: 'task every 12 hours', x: 440, y: 120, w: 260, h: 104 },
    { id: 'firmware', kind: 'net:certificate', label: 'UEFI firmware', sublabel: 'DB · KEK · 2023 certificates', x: 840, y: 120, w: 270, h: 104 },
  ],
  edges: [
    { id: 'policy', from: 'intune', to: 'devices', kind: 'net:flow', route: 'straight', text: 'Enable updates' },
    { id: 'write', from: 'devices', to: 'firmware', kind: 'net:flow', route: 'straight', text: '2023 certificates' },
  ],
  steps: [
    { id: 'prepare', title: 'Prepare', caption: 'Secure Boot on, BitLocker recovery keys escrowed, current firmware, a pilot of each model.', actions: [{ do: 'badge', target: 'devices', text: 'keys escrowed', tone: 'ok', sticky: false }] },
    { id: 'policy', title: 'Turn the update on', caption: 'A Settings catalog profile, filtered to one model, sets Enable Secureboot Certificate Updates.', actions: [{ do: 'packet', edge: 'policy', label: 'policy' }] },
    { id: 'write', title: 'Certificates to firmware', caption: 'A scheduled task writes the 2023 certificates to DB and KEK; a restart switches to the 2023 boot manager.', actions: [{ do: 'packet', edge: 'write', label: '2023 CA', colour: 'lime' }, { do: 'badge', target: 'devices', text: 'Updated · 1808', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['windows-laps'] },
}
