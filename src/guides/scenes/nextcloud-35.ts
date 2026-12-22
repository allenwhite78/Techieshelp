import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Nextcloud 33 to 34 to 35 with its own updater. Generic notation. */
export const nextcloud35Scene: Scene = {
  slug: 'guide-nextcloud-35',
  title: 'Nextcloud 33 to 34 to 35',
  summary: 'Turn off third-party apps and back up, then run the updater once for each major version, with the background jobs in between. Versions can’t be skipped, and the backup is the only way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'v33', kind: 'net:server', label: 'Nextcloud 33', sublabel: 'fixes end February 2027', x: 40, y: 90, w: 260, h: 104 },
    { id: 'v34', kind: 'net:server', label: 'Nextcloud 34', sublabel: 'a stop on the way', x: 445, y: 90, w: 270, h: 104 },
    { id: 'v35', kind: 'net:server', label: 'Nextcloud 35', sublabel: 'PHP 8.3 or later', x: 860, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup', sublabel: 'folders and database', x: 40, y: 330, w: 260, h: 104 },
    { id: 'apps', kind: 'net:cloud', label: 'Third-party apps', sublabel: 'off, then back on', x: 860, y: 330, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'v33', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up first' },
    { id: 'u1', from: 'v33', to: 'v34', kind: 'net:flow', route: 'straight', text: 'updater' },
    { id: 'u2', from: 'v34', to: 'v35', kind: 'net:flow', route: 'straight', text: 'updater' },
    { id: 'a', from: 'apps', to: 'v35', kind: 'net:flow', route: 'straight', text: 'turn back on' },
  ],
  steps: [
    { id: 'backup', title: 'Back up first', caption: 'Turn off third-party apps, then copy the folders and the database in maintenance mode.', actions: [{ do: 'packet', edge: 'b', label: 'backup' }] },
    { id: 'to34', title: 'Go to 34', caption: 'Run the updater, then the background jobs, so 34 finishes its work.', actions: [{ do: 'packet', edge: 'u1', label: '34' }, { do: 'badge', target: 'v34', text: 'jobs done', tone: 'ok', sticky: true }] },
    { id: 'to35', title: 'Go to 35', caption: 'Run the updater again. You can’t skip a version.', actions: [{ do: 'packet', edge: 'u2', label: '35' }, { do: 'badge', target: 'v35', text: '35', tone: 'ok', sticky: true }] },
    { id: 'apps', title: 'Turn apps back on', caption: 'One at a time, so you can spot one that causes trouble.', actions: [{ do: 'packet', edge: 'a', label: 'apps' }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
