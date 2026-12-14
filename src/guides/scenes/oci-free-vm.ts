import type { Scene } from '../../walkthroughs/types'

/** G3 OCI Always Free VM: your laptop reaches an A1 VM over SSH, allowed only from your IP; a budget alert watches the tenancy. Generic notation. */
export const ociFreeVmScene: Scene = {
  slug: 'guide-oci-free-vm',
  title: 'OCI Always Free Ampere VM',
  summary: 'An Always Free Ampere A1 VM in the home region sits in a public subnet. The VCN’s security list allows SSH only from your own IP address, and a budget alert emails you if the tenancy starts costing money.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'you', kind: 'net:user', label: 'Your machine', sublabel: '{{myIp}} · your key', x: 40, y: 200, w: 240, h: 104 },
    { id: 'vcn', kind: 'net:firewall', label: 'Security list', sublabel: 'TCP 22 from {{myIp}}/32', x: 390, y: 200, w: 250, h: 104 },
    { id: 'vm', kind: 'net:server', label: '{{vmName}}', sublabel: 'VM.Standard.A1.Flex · 2 OCPU · 12 GB', x: 760, y: 200, w: 330, h: 104 },
    { id: 'region', kind: 'net:cloud', label: 'Home region', sublabel: 'Always Free only here', x: 760, y: 40, w: 330, h: 104 },
    { id: 'budget', kind: 'net:server', label: 'Budget alert', sublabel: '{{email}}', x: 760, y: 370, w: 330, h: 104 },
  ],
  edges: [
    { id: 'ssh', from: 'you', to: 'vcn', kind: 'net:flow', route: 'straight', text: 'SSH' },
    { id: 'in', from: 'vcn', to: 'vm', kind: 'net:flow', route: 'straight', text: 'allowed' },
    { id: 'watch', from: 'vm', to: 'budget', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'region', title: 'Free in the home region', caption: 'Always Free compute only runs in the tenancy’s home region, up to 2 OCPUs and 12 GB on A1.', actions: [{ do: 'badge', target: 'region', text: 'home region', tone: 'ok', sticky: true }] },
    { id: 'ssh', title: 'SSH from your address only', caption: 'The security list’s port 22 rule allows only your IP. Your own key signs you in as opc.', actions: [{ do: 'packet', edge: 'ssh', label: 'SSH' }, { do: 'packet', edge: 'in', label: 'opc', at: 900 }] },
    { id: 'budget', title: 'A budget catches surprises', caption: 'A small monthly budget emails you as soon as anything outside the free limits costs money.', actions: [{ do: 'badge', target: 'budget', text: 'alert at 100%', tone: 'warn' }] },
  ],
  related: { walkthroughs: ['oci-vcn-packet-path'] },
}
