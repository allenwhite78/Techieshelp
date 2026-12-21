import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a MongoDB replica set from 7.0 to 8.0, one member at a time. Generic notation. */
export const mongodb8UpgradeScene: Scene = {
  slug: 'guide-mongodb-8',
  title: 'MongoDB 7.0 to 8.0, one member at a time',
  summary: 'Back up the replica set, upgrade the secondaries one at a time, step the primary down and upgrade it last, then raise the feature compatibility version to 8.0 after a while. Community Edition has no downgrade, so the backup is the way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'app', kind: 'net:client', label: 'Your application', sublabel: 'keeps running', x: 40, y: 90, w: 260, h: 104 },
    { id: 'primary', kind: 'net:database', label: '{{primary}}', sublabel: 'primary · upgraded last', x: 440, y: 90, w: 280, h: 104 },
    { id: 'secondaries', kind: 'net:database', label: 'Secondaries', sublabel: 'one at a time, first', x: 860, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:server', label: 'Backup', sublabel: 'mongodump --oplog', x: 450, y: 340, w: 260, h: 104 },
  ],
  edges: [
    { id: 'a', from: 'app', to: 'primary', kind: 'net:flow', route: 'straight', text: 'reads, writes' },
    { id: 'r', from: 'primary', to: 'secondaries', kind: 'net:flow', route: 'straight', text: 'replication' },
    { id: 'b', from: 'primary', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
  ],
  steps: [
    { id: 'backup', title: 'Back up first', caption: 'Community Edition can’t be downgraded, so a tested backup is the way back to 7.0.', actions: [{ do: 'packet', edge: 'b', label: 'dump' }] },
    { id: 'secondaries', title: 'Secondaries first', caption: 'Stop one, install 8.0, start it and wait for SECONDARY. The others keep a majority, so writes continue.', actions: [{ do: 'packet', edge: 'r', label: 'oplog' }, { do: 'badge', target: 'secondaries', text: '8.0', tone: 'ok', sticky: true }] },
    { id: 'primary', title: 'Then the primary', caption: 'rs.stepDown() hands over to an upgraded member. Then upgrade the old primary.', actions: [{ do: 'packet', edge: 'a', label: 'pause' }, { do: 'badge', target: 'primary', text: '8.0', tone: 'ok', sticky: true }] },
    { id: 'fcv', title: 'Raise the FCV later', caption: 'After a while on 8.0, set the feature compatibility version to 8.0. From then on 7.0 can’t open the data.', actions: [{ do: 'badge', target: 'primary', text: 'FCV 8.0', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
