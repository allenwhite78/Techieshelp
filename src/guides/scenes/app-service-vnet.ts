import type { Scene } from '../../walkthroughs/types'

/** G2 App Service VNet integration: outbound calls leave through a delegated subnet to a private endpoint; optionally all traffic via the firewall. Azure icons. */
export const appServiceVnetScene: Scene = {
  slug: 'guide-app-service-vnet',
  title: 'App Service VNet integration',
  summary: 'The web app’s outbound calls leave through a dedicated subnet delegated to App Service. Private names resolve through the VNet’s private DNS zones to private endpoints. With route-all on, internet traffic goes through the firewall too. Inbound traffic is unaffected.',
  category: 'networking',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'app', kind: 'azure:app-service', label: '{{appName}}', sublabel: 'outbound only', x: 40, y: 200, w: 220, h: 104 },
    { id: 'subnet', kind: 'azure:subnet', label: 'snet-appsvc-int', sublabel: '{{intPrefix}} · delegated', x: 330, y: 200, w: 230, h: 104 },
    { id: 'dns', kind: 'azure:dns-zone', label: 'Private DNS zones', sublabel: 'linked to {{vnetName}}', x: 330, y: 30, w: 230, h: 104, hidden: true },
    { id: 'db', kind: 'azure:private-endpoint', label: 'Database', sublabel: 'private endpoint', x: 660, y: 200, w: 220, h: 104 },
    { id: 'firewall', kind: 'azure:firewall', label: 'Firewall', sublabel: 'route all (optional)', x: 660, y: 380, w: 220, h: 104, hidden: true },
    { id: 'internet', kind: 'net:cloud', label: 'Internet', x: 940, y: 380, w: 170, h: 104, hidden: true },
  ],
  edges: [
    { id: 'out', from: 'app', to: 'subnet', kind: 'net:flow', route: 'straight' },
    { id: 'private', from: 'subnet', to: 'db', kind: 'net:flow', route: 'straight', text: 'private IP' },
    { id: 'resolve', from: 'subnet', to: 'dns', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'resolve', hidden: true },
    { id: 'toFw', from: 'subnet', to: 'firewall', kind: 'net:flow', route: 'straight', hidden: true },
    { id: 'egress', from: 'firewall', to: 'internet', kind: 'net:flow', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'integrate', title: 'Outbound through a delegated subnet', caption: '{{appName}} sends its private outbound calls through snet-appsvc-int.', actions: [{ do: 'packet', edge: 'out', label: 'call' }, { do: 'packet', edge: 'private', label: 'SQL', at: 600 }] },
    { id: 'dns', title: 'Private names resolve privately', caption: 'The app uses the VNet’s DNS, so the database name resolves through the linked private zone.', actions: [{ do: 'show', target: ['dns', 'resolve'] }, { do: 'badge', target: 'db', text: 'private IP', tone: 'ok' }] },
    { id: 'route-all', title: 'Optional: everything through the firewall', caption: 'With route-all on, internet calls go through the firewall as well, which must allow the app’s dependencies.', actions: [{ do: 'show', target: ['firewall', 'internet', 'toFw', 'egress'] }, { do: 'packet', edge: 'toFw', label: 'HTTPS' }, { do: 'packet', edge: 'egress', label: 'HTTPS', at: 600 }] },
  ],
  related: { walkthroughs: ['private-endpoint-dns'] },
}
