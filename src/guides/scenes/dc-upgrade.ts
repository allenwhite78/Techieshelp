import type { Scene } from '../../walkthroughs/types'

/** G2 DC upgrade: promote new DC, replicate, transfer FSMO, repoint DNS clients, demote the old DC. */
export const dcUpgradeScene: Scene = {
  slug: 'guide-dc-upgrade',
  title: 'Domain controller upgrade',
  summary: 'A new domain controller on the newer Windows Server is promoted beside the old one and replicates the directory. The FSMO roles move across, clients are repointed to it for DNS, and the old domain controller is demoted cleanly.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:server', label: '{{oldDc}}', sublabel: 'old DC', x: 40, y: 200, w: 250, h: 104 },
    { id: 'new', kind: 'net:server', label: '{{newDc}}', sublabel: '{{newDcIp}} · new DC', x: 440, y: 200, w: 270, h: 104 },
    { id: 'clients', kind: 'net:client', label: 'Clients and servers', sublabel: 'DNS → new DCs', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'replicate', from: 'old', to: 'new', kind: 'net:flow', route: 'straight', text: 'replication' },
    { id: 'dns', from: 'clients', to: 'new', kind: 'net:flow', route: 'straight', text: 'DNS + sign-in' },
  ],
  steps: [
    { id: 'promote', title: 'Promote beside the old DC', caption: 'The new server becomes a domain controller and replicates a full copy of the directory.', actions: [{ do: 'packet', edge: 'replicate', label: 'directory' }] },
    { id: 'fsmo', title: 'Move the FSMO roles', caption: 'All five operations master roles are transferred to the new DC.', actions: [{ do: 'badge', target: 'new', text: 'FSMO', tone: 'ok', sticky: true }] },
    { id: 'dns', title: 'Repoint clients', caption: 'Clients and servers use the new DCs for DNS.', actions: [{ do: 'packet', edge: 'dns', label: 'lookup', colour: 'lime' }] },
    { id: 'demote', title: 'Demote the old DC', caption: 'Once nothing depends on it, the old domain controller is demoted cleanly.', actions: [{ do: 'badge', target: 'old', text: 'demoted', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['kerberos-authentication'] },
}
