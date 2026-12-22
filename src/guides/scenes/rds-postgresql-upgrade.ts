import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Amazon RDS for PostgreSQL major version, rehearsed on a restored copy first. Generic notation. */
export const rdsPostgresqlUpgradeScene: Scene = {
  slug: 'guide-rds-postgresql-upgrade',
  title: 'Amazon RDS for PostgreSQL major version upgrade',
  summary: 'Snapshot the instance, restore the snapshot as a test copy and upgrade that first. Then upgrade production in place with a parameter group for the new version, run ANALYZE and let the applications back in.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'prod', kind: 'net:database', label: '{{instance}}', sublabel: 'PostgreSQL {{fromVersion}}', x: 40, y: 90, w: 260, h: 104 },
    { id: 'snapshot', kind: 'net:database', label: 'Snapshot', sublabel: 'before you start', x: 40, y: 330, w: 260, h: 104 },
    { id: 'params', kind: 'net:cloud', label: 'Parameter group', sublabel: '{{family}}', x: 445, y: 90, w: 270, h: 104 },
    { id: 'copy', kind: 'net:database', label: '{{instance}}-test', sublabel: 'rehearse here first', x: 445, y: 330, w: 270, h: 104 },
    { id: 'upgraded', kind: 'net:database', label: '{{instance}}', sublabel: 'PostgreSQL {{toVersion}}', x: 860, y: 90, w: 260, h: 104 },
    { id: 'apps', kind: 'net:server', label: 'Applications', sublabel: 'same endpoint', x: 860, y: 330, w: 260, h: 104 },
  ],
  edges: [
    { id: 's', from: 'prod', to: 'snapshot', kind: 'net:flow', route: 'straight', text: 'snapshot' },
    { id: 'r', from: 'snapshot', to: 'copy', kind: 'net:flow', route: 'straight', text: 'restore' },
    { id: 'p', from: 'prod', to: 'params', kind: 'net:flow', route: 'straight', text: 'upgrade' },
    { id: 'u', from: 'params', to: 'upgraded', kind: 'net:flow', route: 'straight', text: 'new version' },
    { id: 'a', from: 'apps', to: 'upgraded', kind: 'net:flow', route: 'straight', text: 'reconnect' },
  ],
  steps: [
    { id: 'rehearse', title: 'Rehearse', caption: 'Restore a snapshot as a test copy, upgrade it, time it and test the application.', actions: [{ do: 'packet', edge: 's', label: 'snapshot' }, { do: 'packet', edge: 'r', label: 'restore', at: 300 }] },
    { id: 'upgrade', title: 'Upgrade production', caption: 'The instance is unavailable while RDS upgrades it. There’s no going back in place.', actions: [{ do: 'packet', edge: 'p', label: 'modify' }, { do: 'packet', edge: 'u', label: 'upgrade', at: 300 }] },
    { id: 'after', title: 'ANALYZE, then open up', caption: 'Rebuild statistics in every database before the applications come back.', actions: [{ do: 'badge', target: 'upgraded', text: 'ANALYZE', tone: 'ok', sticky: true }, { do: 'packet', edge: 'a', label: 'connect', at: 300 }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
