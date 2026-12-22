import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Confluence Data Center 9.2 LTS to 10.2 LTS on one Linux server. Generic notation. */
export const confluence102Scene: Scene = {
  slug: 'guide-confluence-102',
  title: 'Confluence 9.2 LTS to 10.2 LTS',
  summary: 'Back up the database and folders, install Confluence 10.2 in a new folder that uses the same home folder, let it upgrade the database, update the apps and check shared editing. The old installation is kept for going back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 700 },
  nodes: [
    { id: 'old', kind: 'net:server', label: 'Confluence 9.2 LTS', sublabel: 'old folder, kept', x: 40, y: 60, w: 260, h: 104 },
    { id: 'home', kind: 'net:database', label: 'Home folder', sublabel: 'used by both', x: 445, y: 60, w: 270, h: 104 },
    { id: 'new', kind: 'net:server', label: 'Confluence 10.2 LTS', sublabel: 'new folder', x: 860, y: 60, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup', sublabel: 'database and folders', x: 40, y: 290, w: 260, h: 104 },
    { id: 'db', kind: 'net:database', label: 'PostgreSQL 16', sublabel: 'Confluence database', x: 445, y: 290, w: 270, h: 104 },
    { id: 'apps', kind: 'net:cloud', label: 'Your apps', sublabel: 'ready for version 10', x: 860, y: 290, w: 260, h: 104 },
    { id: 'users', kind: 'net:client', label: 'Your users', sublabel: 'after the checks', x: 860, y: 520, w: 260, h: 104 },
  ],
  edges: [
    { id: 'o', from: 'old', to: 'home', kind: 'net:flow', route: 'straight', text: 'reads' },
    { id: 'n', from: 'new', to: 'home', kind: 'net:flow', route: 'straight', text: 'same folder' },
    { id: 'b', from: 'db', to: 'backup', kind: 'net:flow', route: 'straight', text: 'pg_dump' },
    { id: 'd', from: 'new', to: 'db', kind: 'net:flow', route: 'straight', text: 'upgrades' },
    { id: 'a', from: 'apps', to: 'new', kind: 'net:flow', route: 'straight', text: 'update' },
    { id: 'u', from: 'users', to: 'apps', kind: 'net:flow', route: 'straight', text: 'edit and search' },
  ],
  steps: [
    { id: 'backup', title: 'Stop and back up', caption: 'With Confluence stopped, back up the database and both folders.', actions: [{ do: 'packet', edge: 'b', label: 'dump' }, { do: 'badge', target: 'old', text: 'stopped', tone: 'warn', sticky: true }] },
    { id: 'install', title: 'Install beside the old one', caption: 'Unpack the new version into its own folder and point it at the same home folder.', actions: [{ do: 'packet', edge: 'n', label: 'home' }] },
    { id: 'start', title: 'Start and update apps', caption: 'Confluence upgrades its database at the first start. Then update your apps.', actions: [{ do: 'packet', edge: 'd', label: 'upgrade' }, { do: 'packet', edge: 'a', label: 'apps', at: 300 }] },
    { id: 'check', title: 'Check shared editing', caption: 'Synchrony lets people edit together. Test it through your normal web address.', actions: [{ do: 'packet', edge: 'u', label: 'edit' }, { do: 'badge', target: 'new', text: 'Synchrony running', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
