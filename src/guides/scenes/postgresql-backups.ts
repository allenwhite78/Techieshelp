import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 3: a systemd timer runs pg_dump nightly into a mode-700 folder, a restore test proves a dump, and copies go off the server to S3. Network notation. */
export const postgresqlBackupsScene: Scene = {
  slug: 'guide-postgresql-backups',
  title: 'PostgreSQL with nightly, tested backups',
  summary: 'The application connects to PostgreSQL on localhost as its own role. Each night a systemd timer runs pg_dump and pg_dumpall into /var/backups/postgresql, you restore a dump into a scratch database to prove it, and the dumps are copied to an S3 bucket off the server.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'host', kind: 'trust-boundary', label: '{{serverName}}', x: 30, y: 30, w: 760, h: 420 }],
  nodes: [
    { id: 'app', kind: 'net:server', label: 'Application', sublabel: 'as {{appRole}}', x: 70, y: 80, w: 190, h: 104 },
    { id: 'pg', kind: 'net:database', label: 'PostgreSQL', sublabel: 'localhost:5432 · {{appDb}}', x: 330, y: 80, w: 210, h: 104 },
    { id: 'timer', kind: 'net:server', label: 'pg-backup.timer', sublabel: 'nightly {{backupTime}}', x: 70, y: 300, w: 190, h: 104 },
    { id: 'backups', kind: 'net:server', label: '/var/backups/postgresql', sublabel: 'mode 700 · {{keepDays}} days', x: 330, y: 300, w: 230, h: 104 },
    { id: 'offsite', kind: 'net:cloud', label: '{{offsiteBucket}}', sublabel: 'off the server', x: 880, y: 300, w: 240, h: 104 },
  ],
  edges: [
    { id: 'app-pg', from: 'app', to: 'pg', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'SQL' },
    { id: 'timer-backups', from: 'timer', to: 'backups', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'run' },
    { id: 'pg-backups', from: 'pg', to: 'backups', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'pg_dump -Fc' },
    { id: 'backups-offsite', from: 'backups', to: 'offsite', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 's3 sync' },
  ],
  steps: [
    { id: 'local', title: 'Local only', caption: 'PostgreSQL listens on localhost, and the application connects as its own role rather than as postgres.', actions: [{ do: 'packet', edge: 'app-pg', label: 'SQL', at: 300 }] },
    { id: 'dump', title: 'Nightly dumps', caption: 'The timer runs the script as postgres: the roles with pg_dumpall --globals-only, then a compressed pg_dump of each database.', actions: [{ do: 'packet', edge: 'timer-backups', label: 'start', at: 200 }, { do: 'packet', edge: 'pg-backups', label: 'dump', at: 900 }] },
    { id: 'restore', title: 'A restore proves it', caption: 'Restoring the newest dump into a scratch database with --exit-on-error shows the backup really works.', actions: [{ do: 'badge', target: 'backups', text: 'restore tested', tone: 'ok', at: 300 }] },
    { id: 'offsite', title: 'A copy off the server', caption: 'The dumps are copied to a bucket elsewhere, so losing the server doesn’t lose the backups.', actions: [{ do: 'packet', edge: 'backups-offsite', label: 'copy', at: 300 }] },
  ],
  related: { walkthroughs: ['backup-3-2-1-restore'] },
}
