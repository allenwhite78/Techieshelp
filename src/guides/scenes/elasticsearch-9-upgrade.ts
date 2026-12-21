import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a self-managed Elasticsearch cluster from 8.19 to 9.x, rolling. Generic notation. */
export const elasticsearch9UpgradeScene: Scene = {
  slug: 'guide-elasticsearch-9',
  title: 'Elasticsearch 8.19 to 9, rolling upgrade',
  summary: 'Clear the Upgrade Assistant, take a snapshot, then upgrade data nodes one at a time, master-eligible nodes last, and Kibana after them. Once the first node is on version 9 the cluster can only go forward.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'kibana', kind: 'net:client', label: 'Kibana', sublabel: 'Upgrade Assistant', x: 40, y: 90, w: 260, h: 104 },
    { id: 'data', kind: 'net:database', label: 'Data nodes', sublabel: 'one at a time, first', x: 445, y: 90, w: 260, h: 104 },
    { id: 'masters', kind: 'net:server', label: 'Master-eligible nodes', sublabel: 'last', x: 860, y: 90, w: 260, h: 104 },
    { id: 'snapshot', kind: 'net:cloud', label: 'Snapshot repository', sublabel: '{{repository}}', x: 445, y: 340, w: 260, h: 104 },
  ],
  edges: [
    { id: 'k', from: 'kibana', to: 'data', kind: 'net:flow', route: 'straight', text: 'check' },
    { id: 's', from: 'data', to: 'snapshot', kind: 'net:flow', route: 'straight', text: 'snapshot' },
    { id: 'm', from: 'data', to: 'masters', kind: 'net:flow', route: 'straight', text: 'then masters' },
  ],
  steps: [
    { id: 'prepare', title: 'Clear the critical issues', caption: 'On the latest 8.19 patch, fix everything critical in the Upgrade Assistant, including 7.x indices.', actions: [{ do: 'packet', edge: 'k', label: 'check' }] },
    { id: 'snapshot', title: 'Take a snapshot', caption: 'It’s the only way back once the first node is upgraded.', actions: [{ do: 'packet', edge: 's', label: 'snapshot' }] },
    { id: 'data', title: 'Data nodes first', caption: 'Limit allocation, stop, upgrade, start, set allocation back and wait for green. Then the next node.', actions: [{ do: 'badge', target: 'data', text: '{{target}}', tone: 'ok', sticky: true }] },
    { id: 'masters', title: 'Masters last, then Kibana', caption: 'Upgrade master-eligible nodes one at a time, then Kibana to the same version.', actions: [{ do: 'packet', edge: 'm', label: 'last' }, { do: 'badge', target: 'masters', text: '{{target}}', tone: 'ok', sticky: true }, { do: 'badge', target: 'kibana', text: '{{target}}', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
