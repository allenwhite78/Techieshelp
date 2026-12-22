import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Redis 6.2 to Valkey by replication, onto a new server. Generic notation. */
export const redisValkeyScene: Scene = {
  slug: 'guide-redis-valkey',
  title: 'Redis 6.2 to Valkey by replication',
  summary: 'Start Valkey on a new server as a replica of Redis 6.2 and let it copy the data. Stop the applications writing, promote Valkey and point them at it. The old server stays as it was, in case you need to go back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:database', label: 'Redis 6.2', sublabel: '{{oldHost}}', x: 40, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup', sublabel: 'BGSAVE, copied away', x: 40, y: 330, w: 260, h: 104 },
    { id: 'valkey', kind: 'net:database', label: 'Valkey {{version}}', sublabel: '{{newHost}}', x: 860, y: 90, w: 260, h: 104 },
    { id: 'apps', kind: 'net:server', label: 'Applications', sublabel: 'same client libraries', x: 445, y: 330, w: 270, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'old', to: 'backup', kind: 'net:flow', route: 'straight', text: 'save' },
    { id: 'r', from: 'old', to: 'valkey', kind: 'net:flow', route: 'straight', text: 'replication' },
    { id: 'before', from: 'apps', to: 'old', kind: 'net:flow', route: 'straight', text: 'before' },
    { id: 'after', from: 'apps', to: 'valkey', kind: 'net:flow', route: 'straight', text: 'after' },
  ],
  steps: [
    { id: 'copy', title: 'Copy while you work', caption: 'Valkey copies the data as a replica. Applications still use Redis 6.2.', actions: [{ do: 'packet', edge: 'before', label: 'write' }, { do: 'packet', edge: 'r', label: 'copy', at: 300 }] },
    { id: 'switch', title: 'Switch over', caption: 'Stop writes, check the offsets match, then promote Valkey and change the address.', actions: [{ do: 'badge', target: 'valkey', text: 'primary', tone: 'ok', sticky: true }, { do: 'packet', edge: 'after', label: 'write', at: 300 }] },
    { id: 'keep', title: 'Keep the old server', caption: 'Redis 6.2 can’t read Valkey 9 files, so the old server is only useful if you leave it untouched.', actions: [{ do: 'badge', target: 'old', text: 'stopped', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
