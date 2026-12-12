import type { Scene } from '../types'

/**
 * Azure Private Endpoint DNS: the public name CNAMEs to <name>.privatelink.blob.core.windows.net; a private DNS
 * zone privatelink.blob.core.windows.net linked to the VNet answers with the private IP via Azure DNS
 * (168.63.129.16). On-premises DNS needs a conditional forwarder for the public zone (blob.core.windows.net)
 * to an Azure DNS Private Resolver inbound endpoint. Addresses are illustrative RFC 1918.
 */
export const privateEndpointDns: Scene = {
  slug: 'private-endpoint-dns',
  title: 'Private endpoint DNS resolution',
  summary: 'Why an Azure private endpoint depends on DNS: how the same storage name resolves to a private IP inside Azure, why on-premises clients get the public IP, and how a DNS forwarder fixes it.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'onprem', kind: 'zone', label: 'On-premises', x: 20, y: 20, w: 340, h: 420 },
    { id: 'vnet', kind: 'azure:virtual-network', label: 'Azure virtual network', x: 400, y: 20, w: 780, h: 420 },
  ],
  nodes: [
    { id: 'pc', kind: 'net:client', label: 'Office PC', x: 110, y: 60, w: 160, h: 104 },
    { id: 'ondns', kind: 'net:dns', label: 'On-prem DNS', x: 110, y: 300, w: 160, h: 104 },
    { id: 'resolver', kind: 'azure:dns-private-resolver', label: 'Inbound endpoint', sublabel: '10.0.0.4', x: 450, y: 300, w: 150, h: 104 },
    { id: 'azdns', kind: 'net:dns', label: 'Azure DNS', sublabel: '168.63.129.16', x: 700, y: 60, w: 170, h: 104 },
    { id: 'zone', kind: 'azure:dns-zone', label: 'Private DNS zone', sublabel: 'privatelink.blob…', x: 985, y: 60, w: 150, h: 104 },
    { id: 'vm', kind: 'azure:virtual-machine', label: 'App VM', sublabel: '10.1.1.4', x: 710, y: 300, w: 150, h: 104 },
    { id: 'pe', kind: 'azure:private-endpoint', label: 'Private endpoint', sublabel: '10.1.2.5', x: 985, y: 300, w: 150, h: 104 },
    { id: 'storage', kind: 'azure:storage-account', label: 'contoso', sublabel: 'public access off', x: 985, y: 540, w: 150, h: 104 },
    { id: 'public', kind: 'net:dns', label: 'Public DNS', x: 440, y: 540, w: 170, h: 104 },
  ],
  edges: [
    { id: 'vm-az', from: 'vm', to: 'azdns', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'az-zone', from: 'azdns', to: 'zone', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'vm-pe', from: 'vm', to: 'pe', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'pe-st', from: 'pe', to: 'storage', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'Private Link' },
    { id: 'pc-dns', from: 'pc', to: 'ondns', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'on-pub', from: 'ondns', to: 'public', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', route: [[190, 592]], hidden: true },
    { id: 'fwd', from: 'ondns', to: 'resolver', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'forward', hidden: true },
    { id: 'res-az', from: 'resolver', to: 'azdns', kind: 'net:flow', fromSide: 'top', toSide: 'left', route: [[525, 112]], hidden: true },
  ],
  steps: [
    {
      id: 'endpoint', title: 'A private address for a public service',
      caption: 'The storage account contoso.blob.core.windows.net has public access turned off. A private endpoint gives it a private IP, 10.1.2.5, inside the virtual network. But apps still connect by name, so DNS decides which address they use.',
      actions: [{ do: 'highlight', target: ['pe', 'storage'] }],
    },
    {
      id: 'cname', title: 'The public name points to a privatelink name',
      caption: 'Once a private endpoint exists, public DNS answers contoso.blob.core.windows.net with a CNAME to contoso.privatelink.blob.core.windows.net. Whoever answers that second name decides between public and private.',
      actions: [{ do: 'badge', target: 'zone', text: 'contoso → 10.1.2.5', tone: 'ok', sticky: true }, { do: 'highlight', target: 'zone', pulse: true }],
    },
    {
      id: 'inside', title: 'Inside Azure: the private zone answers',
      caption: 'The app VM asks Azure DNS at 168.63.129.16. A private DNS zone for privatelink.blob.core.windows.net is linked to this network, so Azure DNS follows the CNAME into it and returns 10.1.2.5.',
      actions: [
        { do: 'draw', edge: 'vm-az' }, { do: 'packet', edge: 'vm-az', label: 'contoso.blob…?', at: 300 },
        { do: 'draw', edge: 'az-zone', at: 1300 }, { do: 'packet', edge: 'az-zone', label: 'privatelink', at: 1600 },
        { do: 'packet', edge: 'vm-az', label: '10.1.2.5', colour: 'lime', reverse: true, at: 2900 },
      ],
    },
    {
      id: 'connect', title: 'Traffic stays private',
      caption: 'The VM connects to 10.1.2.5 and Private Link carries the traffic to the storage account over Microsoft’s network. TLS still uses the normal name, so the certificate matches and the app needs no changes.',
      actions: [{ do: 'draw', edge: 'vm-pe' }, { do: 'packet', edge: 'vm-pe', label: 'HTTPS', colour: 'lime', locked: true, at: 300 }, { do: 'packet', edge: 'pe-st', label: 'HTTPS', colour: 'lime', locked: true, at: 1400 }],
    },
    {
      id: 'onprem-wrong', title: 'On-premises gets the wrong answer',
      caption: 'An office PC asks the on-premises DNS server, which asks public DNS. Public DNS knows nothing about the private zone, so it returns the public IP. Public access is off, so the connection is refused.',
      actions: [
        { do: 'draw', edge: 'pc-dns' }, { do: 'packet', edge: 'pc-dns', label: 'contoso.blob…?', at: 300 },
        { do: 'draw', edge: 'on-pub', at: 1300 }, { do: 'packet', edge: 'on-pub', label: 'public IP', colour: 'rose', reverse: true, at: 1600 },
        { do: 'badge', target: 'pc', text: '403: public access off', tone: 'fail', at: 2900 },
      ],
    },
    {
      id: 'forwarder', title: 'Fix: forward to Azure',
      caption: 'Add a conditional forwarder on the on-premises DNS for blob.core.windows.net, the public zone name, pointing to the Azure DNS Private Resolver’s inbound endpoint. The resolver asks Azure DNS, which uses the linked private zone.',
      actions: [
        { do: 'hide', target: 'on-pub' },
        { do: 'draw', edge: 'fwd', at: 300 }, { do: 'packet', edge: 'fwd', label: 'blob.core…', at: 600 },
        { do: 'draw', edge: 'res-az', at: 1700 }, { do: 'packet', edge: 'res-az', label: 'query', at: 2000 },
      ],
    },
    {
      id: 'onprem-right', title: 'On-premises gets the private IP',
      caption: 'The answer comes back as 10.1.2.5, and the PC reaches the private endpoint over the VPN or ExpressRoute. Forward the public zone rather than privatelink, so names without a private endpoint still resolve normally.',
      actions: [
        { do: 'packet', edge: 'res-az', label: '10.1.2.5', colour: 'lime', reverse: true },
        { do: 'packet', edge: 'fwd', label: '10.1.2.5', colour: 'lime', reverse: true, at: 1100 },
        { do: 'packet', edge: 'pc-dns', label: '10.1.2.5', colour: 'lime', reverse: true, at: 2200 },
        { do: 'badge', target: 'pc', text: 'Private IP', tone: 'ok', at: 3300 },
      ],
    },
    {
      id: 'checklist', title: 'Checklist',
      caption: 'One privatelink zone per service type, linked to every network that resolves it. Never add the private IP to public DNS. To test, nslookup should show the privatelink CNAME and a 10.x address.',
      actions: [{ do: 'highlight', target: ['zone', 'resolver', 'ondns'], colour: 'amber' }],
    },
  ],
  related: { tools: ['dns-record-generator', 'dns-lookup'], articles: ['dns-records-explained'], walkthroughs: ['dns-resolution', 'azure-hub-spoke-packet-path'] },
}
