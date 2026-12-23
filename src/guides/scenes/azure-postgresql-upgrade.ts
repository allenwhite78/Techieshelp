import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Azure Database for PostgreSQL, major version in place. Generic notation. */
export const azurePostgresqlUpgradeScene: Scene = {
  slug: 'guide-azure-postgresql-upgrade',
  title: 'Azure Database for PostgreSQL 14 to a newer version',
  summary: 'Validate the server, rehearse on a restored copy, delete read replicas, upgrade in place, then rebuild statistics. The way back is a restore as a new server.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'prod', kind: 'net:server', label: 'PostgreSQL 14', sublabel: 'standard support to 31 Jan 2027', x: 40, y: 90, w: 290, h: 104 },
    { id: 'upgraded', kind: 'net:server', label: 'PostgreSQL 17', sublabel: 'same server name', x: 820, y: 90, w: 290, h: 104 },
    { id: 'copy', kind: 'net:server', label: 'Test copy', sublabel: 'restored, then upgraded', x: 430, y: 330, w: 290, h: 104 },
    { id: 'replica', kind: 'net:database', label: 'Read replicas', sublabel: 'deleted, then created again', x: 820, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 'r', from: 'prod', to: 'copy', kind: 'net:flow', route: 'straight', text: 'restore' },
    { id: 'u', from: 'prod', to: 'upgraded', kind: 'net:flow', route: 'straight', text: 'upgrade in place' },
    { id: 'n', from: 'upgraded', to: 'replica', kind: 'net:flow', route: 'straight', text: 'create again' },
  ],
  steps: [
    { id: 'copy', title: 'Rehearse on a copy', caption: 'Restore the server as a new one and upgrade that first.', actions: [{ do: 'packet', edge: 'r', label: 'restore' }, { do: 'badge', target: 'copy', text: 'tested', tone: 'ok', sticky: true }] },
    { id: 'up', title: 'Upgrade production', caption: 'Delete read replicas, note the time, then upgrade. The name stays the same.', actions: [{ do: 'packet', edge: 'u', label: '17' }, { do: 'badge', target: 'upgraded', text: '17', tone: 'ok', sticky: true }] },
    { id: 'after', title: 'Put things back', caption: 'Run ANALYZE in every database, then create the replicas again.', actions: [{ do: 'packet', edge: 'n', label: 'data' }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
