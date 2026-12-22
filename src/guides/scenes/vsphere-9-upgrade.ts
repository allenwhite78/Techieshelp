import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: vSphere 8 to 9.1, vCenter first and then the hosts. Generic notation. */
export const vsphere9UpgradeScene: Scene = {
  slug: 'guide-vsphere-9-upgrade',
  title: 'vSphere 8 to vSphere 9: vCenter, then the hosts',
  summary: 'Set up licensing, back up vCenter, build the new vCenter appliance and copy the data across, then upgrade the ESX hosts one at a time. The old appliance stays powered off as the way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'oldvc', kind: 'net:server', label: 'Old vCenter', sublabel: '8.0 Update 3', x: 40, y: 90, w: 260, h: 104 },
    { id: 'newvc', kind: 'net:server', label: '{{vcenter}}', sublabel: 'vCenter {{target}}', x: 440, y: 90, w: 290, h: 104 },
    { id: 'ops', kind: 'net:server', label: 'VCF Operations', sublabel: 'and license server', x: 860, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Snapshot and backup', sublabel: 'before you start', x: 40, y: 370, w: 260, h: 104 },
    { id: 'hosts', kind: 'net:server', label: '{{cluster}}', sublabel: 'ESX hosts', x: 440, y: 370, w: 290, h: 104 },
  ],
  edges: [
    { id: 'l', from: 'ops', to: 'newvc', kind: 'net:flow', route: 'straight', text: 'licence' },
    { id: 'b', from: 'oldvc', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up' },
    { id: 'm', from: 'oldvc', to: 'newvc', kind: 'net:flow', route: 'straight', text: 'copy data' },
    { id: 'h', from: 'newvc', to: 'hosts', kind: 'net:flow', route: 'straight', text: 'ESX image' },
  ],
  steps: [
    { id: 'check', title: 'Check the hosts', caption: 'Every server model, processor and I/O device has to be supported on version 9.', actions: [{ do: 'badge', target: 'hosts', text: 'hardware checked', tone: 'ok', sticky: true }] },
    { id: 'backup', title: 'Back up vCenter', caption: 'A snapshot and a file-based backup, taken just before the upgrade.', actions: [{ do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'vcenter', title: 'Move to a new appliance', caption: 'The installer builds a new vCenter, copies the data, takes over the old name and address, and powers off the old one.', actions: [{ do: 'packet', edge: 'm', label: 'data' }, { do: 'badge', target: 'oldvc', text: 'powered off', tone: 'warn', sticky: true }] },
    { id: 'licence', title: 'Assign the licence', caption: 'Version 9 licences come from VCF Operations. The hosts are covered through vCenter.', actions: [{ do: 'packet', edge: 'l', label: 'licence' }] },
    { id: 'hosts', title: 'Upgrade the hosts', caption: 'One host first, then the rest. VMs move off each host before it’s upgraded.', actions: [{ do: 'packet', edge: 'h', label: 'ESX 9.1' }, { do: 'badge', target: 'hosts', text: 'on 9.1', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['vm-live-migration'] },
}
