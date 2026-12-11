import type { Scene } from '../../walkthroughs/types'

/** G2 Cloud Sync: an agent on a tier-0 server reads the pilot OU in AD and provisions users into Entra ID over outbound HTTPS. */
export const entraCloudSyncScene: Scene = {
  slug: 'guide-entra-cloud-sync',
  title: 'Microsoft Entra Cloud Sync',
  summary: 'The provisioning agent runs on a tier-0 server, reads users in the configured OU from Active Directory, and creates or updates them in Microsoft Entra ID over outbound HTTPS, including password hashes. More agents add resilience.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'ad', kind: 'net:server', label: '{{adDomain}}', sublabel: 'Active Directory · {{pilotOu}}', x: 40, y: 200, w: 260, h: 104 },
    { id: 'agent', kind: 'net:server', label: '{{agentServer}}', sublabel: 'provisioning agent (gMSA)', x: 450, y: 200, w: 250, h: 104 },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'users and groups', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'read', from: 'ad', to: 'agent', kind: 'net:flow', route: 'straight', text: 'LDAP' },
    { id: 'push', from: 'agent', to: 'entra', kind: 'net:flow', route: 'straight', text: 'HTTPS 443 out' },
  ],
  steps: [
    { id: 'agent', title: 'One outbound agent', caption: 'The agent on {{agentServer}} only makes outbound connections; nothing is opened inbound.', actions: [{ do: 'badge', target: 'agent', text: 'active', tone: 'ok' }] },
    { id: 'pilot', title: 'A pilot OU first', caption: 'Only users in {{pilotOu}} are in scope; one is tested with Provision on demand.', actions: [{ do: 'packet', edge: 'read', label: 'pilot users' }, { do: 'packet', edge: 'push', label: 'provision', at: 700 }] },
    { id: 'synced', title: 'Users appear in Entra', caption: 'With password hash sync, they sign in to cloud apps with their AD password.', actions: [{ do: 'badge', target: 'entra', text: 'synced', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['entra-connect-sync'] },
}
