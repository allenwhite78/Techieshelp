import type { Scene } from '../../walkthroughs/types'

/** G2 Exchange hybrid: on-premises Exchange SE and Exchange Online joined by the wizard; directory sync underneath; a test mailbox moves. */
export const exchangeHybridScene: Scene = {
  slug: 'guide-exchange-hybrid',
  title: 'Exchange hybrid',
  summary: 'On-premises Exchange Server SE and Exchange Online are joined by the Hybrid Configuration wizard: secure mail flow on port 25, free/busy and mailbox moves on 443. Directory sync keeps users in step. A test mailbox moves to Exchange Online; MX stays where it is.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'exchange', kind: 'net:server', label: '{{exchangeServer}}', sublabel: 'Exchange Server SE · {{externalFqdn}}', x: 40, y: 60, w: 290, h: 104 },
    { id: 'sync', kind: 'net:server', label: 'Directory sync', sublabel: 'Entra Connect or Cloud Sync', x: 40, y: 320, w: 290, h: 104 },
    { id: 'exo', kind: 'net:cloud', label: 'Exchange Online', sublabel: 'Microsoft 365', x: 820, y: 60, w: 290, h: 104 },
    { id: 'entra', kind: 'net:cloud', label: 'Microsoft Entra ID', sublabel: 'users and the hybrid app', x: 820, y: 320, w: 290, h: 104 },
  ],
  edges: [
    { id: 'mail', from: 'exchange', to: 'exo', kind: 'net:flow', route: 'straight', text: 'TLS mail · 25' },
    { id: 'move', from: 'exo', to: 'exchange', kind: 'net:flow', route: [[965, 240], [185, 240]], text: 'moves · free/busy · 443' },
    { id: 'users', from: 'sync', to: 'entra', kind: 'net:flow', route: 'straight', text: 'users' },
  ],
  steps: [
    { id: 'sync', title: 'Users in both places', caption: 'Directory sync keeps on-premises users and Microsoft Entra ID in step.', actions: [{ do: 'packet', edge: 'users', label: 'users' }] },
    { id: 'hcw', title: 'The wizard joins them', caption: 'The Hybrid Configuration wizard sets up secure mail flow, OAuth and the organisation relationship on both sides.', actions: [{ do: 'packet', edge: 'mail', label: 'mail', colour: 'lime' }] },
    { id: 'move', title: 'A test mailbox moves', caption: 'A remote move proves the endpoint works. MX still points on-premises.', actions: [{ do: 'packet', edge: 'move', label: 'mailbox' }, { do: 'badge', target: 'exo', text: 'test mailbox', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['kerberos-authentication'] },
}
