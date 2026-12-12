import type { Scene } from '../../walkthroughs/types'

/** VMware exit guide V1: Proxmox VE reads a powered-off VM's disks straight from the ESXi host through the import wizard; the source stays as the fallback. Network notation. */
export const vmwareToProxmoxScene: Scene = {
  slug: 'guide-vmware-to-proxmox',
  title: 'VMware ESXi to Proxmox VE',
  summary: 'Proxmox VE connects to the VMware ESXi host as an import source, reads the powered-off virtual machine’s configuration and disks, and creates a new VM on its own storage with VirtIO devices. The original VM stays on ESXi, switched off, as the way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 500 },
  nodes: [
    { id: 'esxi', kind: 'net:server', label: 'VMware ESXi host', sublabel: 'source VM · powered off', x: 40, y: 190, w: 300, h: 104 },
    { id: 'pve', kind: 'net:server', label: 'Proxmox VE', sublabel: 'import wizard · VirtIO', x: 810, y: 190, w: 300, h: 104 },
    { id: 'users', kind: 'net:user', label: 'Users', sublabel: 'same IP after cut-over', x: 825, y: 380, w: 270, h: 90 },
  ],
  edges: [
    { id: 'import', from: 'esxi', to: 'pve', kind: 'net:flow', route: 'straight', text: 'disks + config' },
    { id: 'use', from: 'users', to: 'pve', kind: 'net:link', route: 'straight', text: 'app traffic' },
  ],
  steps: [
    { id: 'import', title: 'Import', caption: 'With the source powered off, Proxmox copies its disks and settings.', actions: [{ do: 'packet', edge: 'import', label: 'VMDK → disk' }] },
    { id: 'run', title: 'Run on Proxmox', caption: 'VirtIO drivers, the guest agent and the old IP address; the ESXi copy stays as the fallback.', actions: [{ do: 'packet', edge: 'use', label: 'traffic', colour: 'lime' }, { do: 'badge', target: 'pve', text: 'running', tone: 'ok', sticky: true }, { do: 'badge', target: 'esxi', text: 'fallback', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['vms-containers-serverless'] },
}
