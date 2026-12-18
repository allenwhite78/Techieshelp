import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a PostgreSQL major-version upgrade on Ubuntu with pg_upgradecluster, backup first. Generic notation. */
export const postgresqlUpgradeScene: Scene = {
  slug: 'guide-postgresql-upgrade',
  title: 'PostgreSQL major upgrade with pg_upgradecluster',
  summary: 'Back up, install the new server, let pg_upgradecluster copy the cluster across, then the new cluster takes port 5432 and the old one waits on a spare port until you drop it.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'old', kind: 'net:database', label: 'PostgreSQL {{oldVer}}', sublabel: '{{cluster}} · 5432 → spare port', x: 445, y: 90, w: 270, h: 104 },
    { id: 'backup', kind: 'net:server', label: 'Dumps', sublabel: 'pg_dumpall · pg_dump -Fc', x: 40, y: 90, w: 260, h: 104 },
    { id: 'new', kind: 'net:database', label: 'PostgreSQL {{newVer}}', sublabel: '{{cluster}} · port 5432', x: 860, y: 90, w: 260, h: 104 },
    { id: 'apps', kind: 'net:server', label: 'Applications', sublabel: 'connect to 5432', x: 860, y: 320, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'old', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'u', from: 'old', to: 'new', kind: 'net:flow', route: 'straight', text: 'pg_upgradecluster' },
    { id: 'c', from: 'apps', to: 'new', kind: 'net:flow', route: 'straight', text: 'same port' },
  ],
  steps: [
    { id: 'backup', title: 'Back up', caption: 'Dump the roles and every database before you touch anything.', actions: [{ do: 'packet', edge: 'b', label: 'dump' }] },
    { id: 'upgrade', title: 'Upgrade the cluster', caption: 'pg_upgradecluster builds the new cluster, copies the configuration and moves the data across.', actions: [{ do: 'packet', edge: 'u', label: 'data' }] },
    { id: 'switch', title: 'New cluster on 5432', caption: 'The new cluster takes the original port, so applications connect without changes. The old one stays until you drop it.', actions: [{ do: 'packet', edge: 'c', label: 'SQL' }, { do: 'badge', target: 'new', text: 'online', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
