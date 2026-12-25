import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Apache Kafka from ZooKeeper to KRaft, then 4.3. Generic notation. */
export const kafka43Scene: Scene = {
  slug: 'guide-kafka-43',
  title: 'Kafka off ZooKeeper and on to 4.3',
  summary: 'New controllers copy the cluster’s settings from ZooKeeper, the brokers switch to them, and then every server moves to 4.3.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'send and read', x: 40, y: 90, w: 270, h: 104 },
    { id: 'brokers', kind: 'net:server', label: 'Brokers', sublabel: 'keep the messages', x: 440, y: 90, w: 270, h: 104 },
    { id: 'ctrl', kind: 'net:server', label: 'Controllers', sublabel: 'three new servers', x: 840, y: 90, w: 270, h: 104 },
    { id: 'zk', kind: 'net:database', label: 'ZooKeeper', sublabel: 'switched off at the end', x: 640, y: 340, w: 270, h: 104 },
  ],
  edges: [
    { id: 'msg', from: 'apps', to: 'brokers', kind: 'net:flow', route: 'straight', text: 'messages' },
    { id: 'old', from: 'brokers', to: 'zk', kind: 'net:flow', route: 'straight', text: 'before' },
    { id: 'copy', from: 'zk', to: 'ctrl', kind: 'net:flow', route: 'straight', text: 'copy' },
    { id: 'new', from: 'ctrl', to: 'brokers', kind: 'net:flow', route: 'straight', text: 'after' },
  ],
  steps: [
    { id: 'bridge', title: 'Get to 3.9', caption: 'It’s the only version that runs with and without ZooKeeper.', actions: [{ do: 'packet', edge: 'old', label: '3.9' }, { do: 'badge', target: 'brokers', text: '3.9', tone: 'ok' }] },
    { id: 'copy', title: 'Copy the settings', caption: 'The controllers read them from ZooKeeper by themselves.', actions: [{ do: 'packet', edge: 'copy', label: 'settings' }, { do: 'badge', target: 'ctrl', text: 'copied', tone: 'ok', sticky: true }] },
    { id: 'switch', title: 'Switch the brokers', caption: 'You can still go back until you finish the migration.', actions: [{ do: 'packet', edge: 'new', label: 'KRaft' }, { do: 'badge', target: 'zk', text: 'no longer used', tone: 'warn', sticky: true }] },
    { id: 'up', title: 'Upgrade to 4.3', caption: 'One server at a time, controllers first.', actions: [{ do: 'badge', target: 'brokers', text: '4.3', tone: 'ok', sticky: true }, { do: 'packet', edge: 'msg', label: 'test' }, { do: 'badge', target: 'apps', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['event-driven-pub-sub'] },
}
