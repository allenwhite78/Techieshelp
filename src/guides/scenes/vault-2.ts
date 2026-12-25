import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: HashiCorp Vault 1.x to 2.2. Generic notation. */
export const vault2Scene: Scene = {
  slug: 'guide-vault-2',
  title: 'HashiCorp Vault 1.x to 2.2',
  summary: 'Fix policies and settings first, take a snapshot and rehearse on an isolated copy, then upgrade the standby nodes before the active one.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'read secrets', x: 40, y: 90, w: 270, h: 104 },
    { id: 'active', kind: 'net:server', label: 'Active node', sublabel: 'upgraded last', x: 440, y: 90, w: 270, h: 104 },
    { id: 'standby', kind: 'net:server', label: 'Standby nodes', sublabel: 'upgraded first', x: 840, y: 90, w: 270, h: 104 },
    { id: 'policy', kind: 'net:database', label: 'Policies', sublabel: 'names in lower case', x: 40, y: 340, w: 270, h: 104 },
    { id: 'snap', kind: 'net:database', label: 'Snapshot', sublabel: 'the way back', x: 440, y: 340, w: 270, h: 104 },
    { id: 'test', kind: 'net:server', label: 'Isolated copy', sublabel: 'for the rehearsal', x: 840, y: 340, w: 270, h: 104 },
  ],
  edges: [
    { id: 'use', from: 'apps', to: 'active', kind: 'net:flow', route: 'straight', text: 'secrets' },
    { id: 'rep', from: 'active', to: 'standby', kind: 'net:flow', route: 'straight', text: 'copy' },
    { id: 'save', from: 'active', to: 'snap', kind: 'net:flow', route: 'straight', text: 'save' },
    { id: 'res', from: 'snap', to: 'test', kind: 'net:flow', route: 'straight', text: 'restore' },
  ],
  steps: [
    { id: 'fix', title: 'Fix policies and settings', caption: 'Newer versions are stricter, so correct them on 1.x.', actions: [{ do: 'badge', target: 'policy', text: 'corrected', tone: 'ok', sticky: true }] },
    { id: 'try', title: 'Save and rehearse', caption: 'Restoring on an isolated copy proves the way back.', actions: [{ do: 'packet', edge: 'save', label: 'save' }, { do: 'packet', edge: 'res', label: 'restore' }, { do: 'badge', target: 'test', text: 'rehearsed', tone: 'ok', sticky: true }] },
    { id: 'stand', title: 'Upgrade the standby nodes', caption: 'One at a time, while the active node keeps working.', actions: [{ do: 'badge', target: 'standby', text: '2.2', tone: 'ok', sticky: true }] },
    { id: 'act', title: 'Then the active node', caption: 'An upgraded node takes over when this one stops.', actions: [{ do: 'badge', target: 'active', text: '2.2', tone: 'ok', sticky: true }, { do: 'packet', edge: 'use', label: 'test' }, { do: 'badge', target: 'apps', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['secrets-management-rotation'] },
}
