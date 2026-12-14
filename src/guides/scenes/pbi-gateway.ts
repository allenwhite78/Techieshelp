import type { Scene } from '../../walkthroughs/types'

/** G8 Power BI gateway: two-member cluster connects out to the Power BI service and queries SQL Server. Generic notation. */
export const pbiGatewayScene: Scene = {
  slug: 'guide-pbi-gateway',
  title: 'Power BI on-premises data gateway cluster',
  summary: 'Two gateway members on dedicated servers connect outbound to the Power BI service, with no inbound ports. They query SQL Server with a read-only login on behalf of reports shared to the authors group.',
  category: 'data-integration',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'sql', kind: 'net:database', label: 'SQL Server', sublabel: '{{sqlServer}} · read-only login', x: 40, y: 200, w: 280, h: 104 },
    { id: 'gw1', kind: 'net:server', label: '{{gw1}}', sublabel: 'gateway member 1', x: 440, y: 90, w: 260, h: 104 },
    { id: 'gw2', kind: 'net:server', label: '{{gw2}}', sublabel: 'gateway member 2', x: 440, y: 310, w: 260, h: 104 },
    { id: 'service', kind: 'net:cloud', label: 'Power BI service', sublabel: '{{clusterName}}', x: 860, y: 200, w: 250, h: 104 },
    { id: 'authors', kind: 'net:user', label: 'Report authors', sublabel: '{{authors}} · User', x: 860, y: 380, w: 250, h: 104 },
  ],
  edges: [
    { id: 'q1', from: 'gw1', to: 'sql', kind: 'net:flow', route: 'straight', text: 'query' },
    { id: 'q2', from: 'gw2', to: 'sql', kind: 'net:flow', route: 'straight' },
    { id: 'o1', from: 'gw1', to: 'service', kind: 'net:flow', route: 'straight', text: 'outbound 443' },
    { id: 'o2', from: 'gw2', to: 'service', kind: 'net:flow', route: 'straight' },
    { id: 'use', from: 'authors', to: 'service', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'out', title: 'Outbound only', caption: 'Both members connect out to the service; no inbound firewall rules.', actions: [{ do: 'packet', edge: 'o1', label: 'HTTPS' }, { do: 'packet', edge: 'o2', label: 'HTTPS', at: 300 }] },
    { id: 'cluster', title: 'Two members, one gateway', caption: 'If one server is down, the other keeps refreshes running.', actions: [{ do: 'badge', target: 'gw2', text: 'cluster', tone: 'ok', sticky: true }] },
    { id: 'query', title: 'Read-only queries', caption: 'The connection uses a read-only SQL login and is shared to authors as User.', actions: [{ do: 'packet', edge: 'q1', label: 'SELECT' }] },
  ],
  related: { walkthroughs: ['integration-styles-evolution'] },
}
