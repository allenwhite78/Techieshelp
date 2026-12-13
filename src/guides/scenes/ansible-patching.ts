import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 4: an Ansible control node patches Ubuntu servers over SSH one at a time and reboots only those that need it. Network notation. */
export const ansiblePatchingScene: Scene = {
  slug: 'guide-ansible-patching',
  title: 'Ansible patching Ubuntu servers one at a time',
  summary: 'The Ansible control node connects to each server in the inventory over SSH with your key. The playbook patches one server at a time, installs the baseline packages, and reboots a server only when Ubuntu says it needs one.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'fleet', kind: 'trust-boundary', label: 'ubuntu_servers', x: 560, y: 30, w: 560, h: 420 }],
  nodes: [
    { id: 'control', kind: 'net:client', label: 'Control node', sublabel: 'Ansible · Linux or WSL', x: 60, y: 180, w: 220, h: 104 },
    { id: 'servers', kind: 'net:server', label: '{{host1}}', sublabel: 'batch 1 of 2', x: 700, y: 80, w: 220, h: 104 },
    { id: 'server2', kind: 'net:server', label: '{{host2}}', sublabel: 'batch 2 of 2', x: 700, y: 300, w: 220, h: 104 },
  ],
  edges: [
    { id: 'c-s1', from: 'control', to: 'servers', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[480, 232], [480, 132]], text: 'SSH' },
    { id: 'c-s2', from: 'control', to: 'server2', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[480, 232], [480, 352]] },
  ],
  steps: [
    { id: 'dry', title: 'Dry run first', caption: 'Check mode on one server shows what would change without changing anything.', actions: [{ do: 'packet', edge: 'c-s1', label: '--check', at: 300 }, { do: 'badge', target: 'servers', text: 'no changes made', tone: 'ok', at: 1300 }] },
    { id: 'first', title: 'One server at a time', caption: 'With serial: 1 the first server is patched, and rebooted only if Ubuntu asks, before the next one starts.', actions: [{ do: 'packet', edge: 'c-s1', label: 'patch', at: 300 }, { do: 'badge', target: 'servers', text: 'patched', tone: 'ok', at: 1300 }] },
    { id: 'next', title: 'Then the next', caption: 'The second server follows, so only one is ever down for a reboot.', actions: [{ do: 'packet', edge: 'c-s2', label: 'patch', at: 300 }, { do: 'badge', target: 'server2', text: 'patched', tone: 'ok', at: 1300 }] },
  ],
  related: { walkthroughs: ['vulnerability-management-lifecycle'] },
}
