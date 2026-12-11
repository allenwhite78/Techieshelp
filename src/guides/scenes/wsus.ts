import type { Scene } from '../../walkthroughs/types'

/** G2 WSUS: WSUS syncs a small catalogue from Microsoft Update; pilot computers, pointed at it by Group Policy, install approved updates over HTTPS. */
export const wsusScene: Scene = {
  slug: 'guide-wsus',
  title: 'WSUS with a pilot group',
  summary: 'A WSUS server syncs only the chosen products, classifications and languages from Microsoft Update. Group Policy points pilot computers at it over HTTPS on 8531, and they install only the updates approved for their group.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 460 },
  nodes: [
    { id: 'microsoft', kind: 'net:cloud', label: 'Microsoft Update', sublabel: 'outbound 80 / 443', x: 40, y: 170, w: 250, h: 104 },
    { id: 'wsus', kind: 'net:server', label: '{{wsusServer}}', sublabel: 'WSUS · approvals', x: 440, y: 170, w: 270, h: 104 },
    { id: 'clients', kind: 'net:client', label: 'Pilot computers', sublabel: 'group {{pilotGroup}}', x: 860, y: 170, w: 250, h: 104 },
  ],
  edges: [
    { id: 'sync', from: 'microsoft', to: 'wsus', kind: 'net:flow', route: 'straight', text: 'daily sync' },
    { id: 'updates', from: 'wsus', to: 'clients', kind: 'net:flow', route: 'straight', text: 'HTTPS 8531' },
  ],
  steps: [
    { id: 'sync', title: 'Sync a small catalogue', caption: 'WSUS downloads only the products, classifications and languages you chose.', actions: [{ do: 'packet', edge: 'sync', label: 'metadata' }] },
    { id: 'approve', title: 'Approve to the pilot', caption: 'Updates are approved for the pilot group first.', actions: [{ do: 'badge', target: 'wsus', text: 'approved', tone: 'ok', sticky: true }] },
    { id: 'install', title: 'Pilot installs', caption: 'Group Policy points pilot computers at WSUS over HTTPS; they install what’s approved and report back.', actions: [{ do: 'packet', edge: 'updates', label: 'updates', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['ad-attack-paths-defender-view'] },
}
