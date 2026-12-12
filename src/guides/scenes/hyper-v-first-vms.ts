import type { Scene } from '../../walkthroughs/types'

/** VMware exit guide V5: a Windows Server Hyper-V host with an external virtual switch on a physical NIC, a Generation 2 VM booting from an ISO, and an optional private lab switch. Network notation. */
export const hyperVFirstVmsScene: Scene = {
  slug: 'guide-hyper-v-first-vms',
  title: 'A Hyper-V host with its first VM',
  summary: 'A Windows Server running Hyper-V connects its virtual machines to the physical network through an external virtual switch bound to one of its network adapters. A Generation 2 VM boots from an installer ISO with Secure Boot, and an optional private switch keeps lab VMs off the real network.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 500 },
  nodes: [
    { id: 'lan', kind: 'net:switch', label: 'Physical network', sublabel: 'office LAN', x: 40, y: 190, w: 260, h: 104 },
    { id: 'switch', kind: 'net:router', label: 'External switch', sublabel: 'bound to the NIC', x: 430, y: 190, w: 260, h: 104 },
    { id: 'host', kind: 'net:server', label: 'Hyper-V host', sublabel: 'Windows Server', x: 430, y: 30, w: 260, h: 104 },
    { id: 'vm', kind: 'net:server', label: 'Generation 2 VM', sublabel: 'UEFI · Secure Boot · vTPM', x: 830, y: 190, w: 280, h: 104 },
    { id: 'lab', kind: 'net:switch', label: 'Private switch', sublabel: 'lab VMs only', x: 830, y: 370, w: 280, h: 90 },
  ],
  edges: [
    { id: 'uplink', from: 'lan', to: 'switch', kind: 'net:link', route: 'straight', text: 'NIC' },
    { id: 'mgmt', from: 'host', to: 'switch', kind: 'net:link', route: 'straight', text: 'management OS' },
    { id: 'vmnet', from: 'switch', to: 'vm', kind: 'net:flow', route: 'straight', text: 'vNIC' },
  ],
  steps: [
    { id: 'switch', title: 'External switch', caption: 'The switch takes over the NIC and shares it with the host.', actions: [{ do: 'packet', edge: 'uplink', label: 'LAN' }, { do: 'packet', edge: 'mgmt', label: 'host', at: 400 }] },
    { id: 'vm', title: 'First VM', caption: 'A Generation 2 VM boots from the ISO with Secure Boot and joins the network.', actions: [{ do: 'packet', edge: 'vmnet', label: 'DHCP', colour: 'lime' }, { do: 'badge', target: 'vm', text: 'running', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['vms-containers-serverless'] },
}
