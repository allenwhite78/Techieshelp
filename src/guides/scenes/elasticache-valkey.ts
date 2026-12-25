import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: ElastiCache for Redis OSS 6 to Valkey 7.2. Generic notation. */
export const elasticacheValkeyScene: Scene = {
  slug: 'guide-elasticache-valkey',
  title: 'ElastiCache: Redis 6 to Valkey',
  summary: 'Back up the cache, prepare matching settings, then switch the engine in place. The address stays the same, and Valkey 7.2 keeps a way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'same address', x: 40, y: 90, w: 270, h: 104 },
    { id: 'redis', kind: 'net:database', label: 'ElastiCache', sublabel: 'Redis OSS 6', x: 440, y: 90, w: 270, h: 104 },
    { id: 'valkey', kind: 'net:database', label: 'ElastiCache', sublabel: 'Valkey 7.2', x: 840, y: 90, w: 270, h: 104 },
    { id: 'backup', kind: 'net:cloud', label: 'Backup', sublabel: 'before the switch', x: 440, y: 340, w: 270, h: 104 },
    { id: 'params', kind: 'net:server', label: 'Parameter group', sublabel: 'matching settings', x: 840, y: 340, w: 270, h: 104 },
  ],
  edges: [
    { id: 'use', from: 'apps', to: 'redis', kind: 'net:flow', route: 'straight', text: 'read and write' },
    { id: 'save', from: 'redis', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up' },
    { id: 'set', from: 'params', to: 'valkey', kind: 'net:flow', route: 'straight', text: 'settings' },
    { id: 'up', from: 'redis', to: 'valkey', kind: 'net:flow', route: 'straight', text: 'switch' },
  ],
  steps: [
    { id: 'back', title: 'Back up', caption: 'The backup is the way back to version 6.', actions: [{ do: 'packet', edge: 'save', label: 'data' }, { do: 'badge', target: 'backup', text: 'saved', tone: 'ok', sticky: true }] },
    { id: 'params', title: 'Match the settings', caption: 'Only needed if you use your own parameter group.', actions: [{ do: 'packet', edge: 'set', label: 'settings' }] },
    { id: 'switch', title: 'Switch the engine', caption: 'Writes stop for a few seconds during failover.', actions: [{ do: 'packet', edge: 'up', label: 'engine' }, { do: 'badge', target: 'valkey', text: '7.2', tone: 'ok', sticky: true }] },
    { id: 'apps', title: 'Check the applications', caption: 'They connect to the same name as before.', actions: [{ do: 'badge', target: 'apps', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
