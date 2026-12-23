import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Azure Database for MySQL 8.0 to 8.4 in place. Generic notation. */
export const azureMysql84Scene: Scene = {
  slug: 'guide-azure-mysql-84',
  title: 'Azure Database for MySQL 8.0 to 8.4',
  summary: 'Fix sign-in methods, validate, rehearse on a restored copy, then upgrade read replicas first and the main server last.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'prod', kind: 'net:server', label: 'MySQL 8.0', sublabel: 'standard support to 31 Jan 2027', x: 40, y: 90, w: 290, h: 104 },
    { id: 'upgraded', kind: 'net:server', label: 'MySQL 8.4', sublabel: 'same server name', x: 820, y: 90, w: 290, h: 104 },
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'caching_sha2_password', x: 820, y: 330, w: 290, h: 104 },
    { id: 'copy', kind: 'net:server', label: 'Test copy', sublabel: 'restored, then upgraded', x: 430, y: 330, w: 290, h: 104 },
    { id: 'replica', kind: 'net:database', label: 'Read replicas', sublabel: 'upgraded first', x: 40, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 'r', from: 'prod', to: 'copy', kind: 'net:flow', route: 'straight', text: 'restore' },
    { id: 'p', from: 'prod', to: 'replica', kind: 'net:flow', route: 'straight', text: 'replicates to' },
    { id: 'u', from: 'prod', to: 'upgraded', kind: 'net:flow', route: 'straight', text: 'upgrade in place' },
    { id: 'a', from: 'apps', to: 'upgraded', kind: 'net:flow', route: 'straight', text: 'sign in' },
  ],
  steps: [
    { id: 'copy', title: 'Rehearse on a copy', caption: 'Restore the server as a new one and upgrade that first.', actions: [{ do: 'packet', edge: 'r', label: 'restore' }, { do: 'badge', target: 'copy', text: 'tested', tone: 'ok', sticky: true }] },
    { id: 'rep', title: 'Replicas first', caption: 'Upgrade every read replica to 8.4 before the main server.', actions: [{ do: 'badge', target: 'replica', text: '8.4', tone: 'ok', sticky: true }] },
    { id: 'up', title: 'Then the main server', caption: 'Take a named backup, then upgrade. The name stays the same.', actions: [{ do: 'packet', edge: 'u', label: '8.4' }, { do: 'badge', target: 'upgraded', text: '8.4', tone: 'ok', sticky: true }] },
    { id: 'apps', title: 'Check sign-ins', caption: 'Every application signs in with a method 8.4 accepts.', actions: [{ do: 'packet', edge: 'a', label: 'sign in' }, { do: 'badge', target: 'apps', text: 'signed in', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
