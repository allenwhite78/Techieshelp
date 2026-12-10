import type { Scene } from '../../walkthroughs/types'

/** G2 private endpoint + DNS: a spoke client resolves the normal blob name to the private endpoint's IP via a hub privatelink zone; on-premises forwards through a resolver. Azure icons. */
export const azurePrivateEndpointScene: Scene = {
  slug: 'guide-azure-private-endpoint',
  title: 'Private endpoint and private DNS',
  summary: 'The storage account gets a private endpoint in the hub. A privatelink.blob.core.windows.net zone, linked to the hub and spoke, answers the normal name with the private IP. On-premises DNS forwards blob.core.windows.net to a resolver in a linked VNet. Public access is then switched off.',
  category: 'networking',
  notation: 'azure',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'spoke', kind: 'azure:virtual-network', label: 'Spoke VNet', sublabel: 'app clients', x: 40, y: 60, w: 210, h: 104 },
    { id: 'hub', kind: 'azure:virtual-network', label: '{{vnetName}}', sublabel: 'hub', x: 40, y: 300, w: 210, h: 104 },
    { id: 'zone', kind: 'azure:dns-zone', label: 'privatelink.blob.core.windows.net', sublabel: 'linked to hub + spoke', x: 420, y: 60, w: 260, h: 104 },
    { id: 'pe', kind: 'azure:private-endpoint', label: 'pe-{{storageName}}-blob', sublabel: '{{peSubnet}}', x: 420, y: 300, w: 260, h: 104, hidden: true },
    { id: 'storage', kind: 'azure:storage-account', label: '{{storageName}}', sublabel: 'blob', x: 880, y: 300, w: 220, h: 104, hidden: true },
    { id: 'resolver', kind: 'azure:dns-private-resolver', label: 'DNS Private Resolver', sublabel: 'inbound endpoint', x: 420, y: 450, w: 260, h: 90, hidden: true },
    { id: 'onprem', kind: 'net:server', label: 'On-premises DNS', sublabel: 'forward blob.core.windows.net', x: 880, y: 450, w: 220, h: 90, hidden: true },
  ],
  edges: [
    { id: 'lookup', from: 'spoke', to: 'zone', kind: 'net:flow', route: 'straight', text: 'resolve name' },
    { id: 'linkHub', from: 'hub', to: 'zone', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'record', from: 'zone', to: 'pe', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'A record', hidden: true },
    { id: 'private', from: 'pe', to: 'storage', kind: 'net:flow', route: 'straight', text: 'private IP', hidden: true },
    { id: 'forward', from: 'onprem', to: 'resolver', kind: 'net:flow', route: 'straight', text: 'conditional forward', hidden: true },
  ],
  steps: [
    { id: 'zone', title: 'One zone, linked to the VNets', caption: 'privatelink.blob.core.windows.net is created once and linked to the hub and each spoke with clients.', actions: [{ do: 'show', target: 'linkHub' }, { do: 'packet', edge: 'lookup', label: '{{storageName}}.blob…' }] },
    { id: 'endpoint', title: 'A private endpoint with a zone group', caption: 'The endpoint gets a private IP in {{peSubnet}}, and its zone group writes the A record.', actions: [{ do: 'show', target: ['pe', 'storage', 'record', 'private'] }, { do: 'packet', edge: 'private', label: 'private IP', colour: 'lime' }] },
    { id: 'onprem', title: 'On-premises forwards the public name', caption: 'On-premises DNS forwards blob.core.windows.net (not privatelink) to a resolver in a linked VNet.', actions: [{ do: 'show', target: ['resolver', 'onprem', 'forward'] }, { do: 'packet', edge: 'forward', label: 'query' }] },
    { id: 'public-off', title: 'Public access off', caption: 'With every client on the private path, public network access to {{storageName}} is disabled.', actions: [{ do: 'badge', target: 'storage', text: 'public off', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['private-endpoint-dns'] },
}
