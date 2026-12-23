import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: RabbitMQ 4.3 to 4.4, rolling. Generic notation. */
export const rabbitmq44Scene: Scene = {
  slug: 'guide-rabbitmq-44',
  title: 'RabbitMQ 4.3 to 4.4, one node at a time',
  summary: 'Back up every node, then drain, upgrade and start each node in turn while the others keep serving. Turn on the new feature flags at the end.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'n1', kind: 'net:server', label: 'Node 1', sublabel: '4.3 to 4.4', x: 40, y: 90, w: 290, h: 104 },
    { id: 'n2', kind: 'net:server', label: 'Node 2', sublabel: '4.3 to 4.4', x: 430, y: 90, w: 290, h: 104 },
    { id: 'n3', kind: 'net:server', label: 'Node 3', sublabel: '4.3 to 4.4', x: 820, y: 90, w: 290, h: 104 },
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'reconnect by themselves', x: 40, y: 330, w: 290, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup', sublabel: 'all nodes, stopped', x: 430, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'n2', to: 'backup', kind: 'net:flow', route: 'straight', text: 'copy' },
    { id: 'a', from: 'apps', to: 'n1', kind: 'net:flow', route: 'straight', text: 'messages' },
    { id: 'c', from: 'n1', to: 'n2', kind: 'net:flow', route: 'straight', text: 'cluster' },
    { id: 'd', from: 'n2', to: 'n3', kind: 'net:flow', route: 'straight', text: 'cluster' },
  ],
  steps: [
    { id: 'backup', title: 'Back up first', caption: 'You can’t downgrade, so copy the data of every node while RabbitMQ is stopped.', actions: [{ do: 'packet', edge: 'b', label: 'data' }, { do: 'badge', target: 'backup', text: 'copied', tone: 'ok', sticky: true }] },
    { id: 'one', title: 'First node', caption: 'Drain it, stop it, upgrade it and start it.', actions: [{ do: 'badge', target: 'n1', text: '4.4', tone: 'ok', sticky: true }] },
    { id: 'two', title: 'Then the others', caption: 'One at a time. The rest keep serving.', actions: [{ do: 'badge', target: 'n2', text: '4.4', tone: 'ok', sticky: true }, { do: 'badge', target: 'n3', text: '4.4', tone: 'ok', sticky: true }] },
    { id: 'apps', title: 'Check the applications', caption: 'Enable the new feature flags, then make sure everything has reconnected.', actions: [{ do: 'packet', edge: 'a', label: 'messages' }, { do: 'badge', target: 'apps', text: 'connected', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
