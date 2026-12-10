import type { Scene } from '../../walkthroughs/types'

/** G2 Azure Bastion: admins reach VMs over HTTPS to Bastion, which connects to their private IPs; VMs lose their public IPs. Azure icons. */
export const azureBastionScene: Scene = {
  slug: 'guide-azure-bastion',
  title: 'Azure Bastion',
  summary: 'Admins connect over HTTPS to the Bastion host’s public IP, from the portal or their own client. Bastion sits in AzureBastionSubnet and opens RDP or SSH to the VM’s private IP. The VM has no public IP, and its NSG only accepts RDP and SSH from the Bastion subnet.',
  category: 'networking',
  notation: 'azure',
  canvas: { w: 1150, h: 540 },
  nodes: [
    { id: 'admin', kind: 'azure:users', label: 'Admins', sublabel: 'portal or az network bastion', x: 40, y: 210, w: 200, h: 104 },
    { id: 'pip', kind: 'azure:public-ip', label: 'pip-{{bastionName}}', sublabel: 'Standard, static', x: 300, y: 210, w: 200, h: 104, hidden: true },
    { id: 'bastion', kind: 'azure:bastion', label: '{{bastionName}}', sublabel: 'Standard · tunnelling', x: 560, y: 210, w: 210, h: 104, hidden: true },
    { id: 'subnet', kind: 'azure:subnet', label: 'AzureBastionSubnet', sublabel: '{{bastionPrefix}}', x: 560, y: 40, w: 210, h: 104, hidden: true },
    { id: 'vm', kind: 'azure:virtual-machine', label: '{{vmName}}', sublabel: 'private IP only', x: 900, y: 210, w: 200, h: 104 },
  ],
  edges: [
    { id: 'direct', from: 'admin', to: 'vm', kind: 'net:flow', route: 'straight', text: 'RDP/SSH from the internet', fromSide: 'bottom', toSide: 'bottom' },
    { id: 'https', from: 'admin', to: 'pip', kind: 'net:flow', route: 'straight', text: 'HTTPS', hidden: true },
    { id: 'toBastion', from: 'pip', to: 'bastion', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'private', from: 'bastion', to: 'vm', kind: 'net:flow', route: 'straight', text: '22 / 3389 private', hidden: true },
    { id: 'inSubnet', from: 'bastion', to: 'subnet', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'before', title: 'Before: VMs on the internet', caption: 'Without Bastion, admins reach {{vmName}} over RDP or SSH straight from the internet, so everyone else can try too.', actions: [{ do: 'packet', edge: 'direct', label: 'RDP' }, { do: 'badge', target: 'vm', text: 'exposed', tone: 'fail', sticky: true }] },
    { id: 'deploy', title: 'Bastion in its own subnet', caption: '{{bastionName}} goes into AzureBastionSubnet ({{bastionPrefix}}) with a Standard static public IP.', actions: [{ do: 'show', target: ['pip', 'bastion', 'subnet', 'toBastion', 'inSubnet'] }] },
    { id: 'connect', title: 'Connect through Bastion', caption: 'Admins connect over HTTPS; Bastion opens RDP or SSH to the VM’s private IP.', actions: [{ do: 'show', target: ['https', 'private'] }, { do: 'packet', edge: 'https', label: 'HTTPS' }, { do: 'packet', edge: 'private', label: 'SSH', colour: 'lime', at: 900 }] },
    { id: 'close', title: 'Close the old way in', caption: 'The VM loses its public IP, and its NSG accepts 22 and 3389 only from the Bastion subnet.', actions: [{ do: 'hide', target: 'direct' }, { do: 'badge', target: 'vm', text: 'private only', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['azure-landing-zone'] },
}
