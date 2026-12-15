import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: MySQL 8.0 to 8.4 LTS in place with the MySQL APT repository, checker and backup first. Generic notation. */
export const mysqlUpgradeScene: Scene = {
  slug: 'guide-mysql-upgrade',
  title: 'MySQL 8.0 to MySQL 8.4 LTS in place',
  summary: 'Back up and run the MySQL Shell upgrade checker against the 8.0 server, switch the MySQL APT repository to the 8.4 LTS series and upgrade the packages. The 8.4 server upgrades its data dictionary when it starts, and applications reconnect.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'shell', kind: 'net:client', label: 'MySQL Shell', sublabel: 'upgrade checker', x: 40, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'dump.sql + snapshot', sublabel: 'before you start', x: 40, y: 330, w: 260, h: 104 },
    { id: 'mysql80', kind: 'net:database', label: '{{host}}', sublabel: 'MySQL 8.0', x: 445, y: 90, w: 270, h: 104 },
    { id: 'repo', kind: 'net:cloud', label: 'MySQL APT repository', sublabel: '8.4 LTS series', x: 445, y: 330, w: 270, h: 104 },
    { id: 'mysql84', kind: 'net:database', label: '{{host}}', sublabel: 'MySQL 8.4 LTS', x: 860, y: 90, w: 260, h: 104 },
    { id: 'apps', kind: 'net:server', label: 'Applications', sublabel: 'caching_sha2_password', x: 860, y: 330, w: 260, h: 104 },
  ],
  edges: [
    { id: 'c', from: 'shell', to: 'mysql80', kind: 'net:flow', route: 'straight', text: 'check' },
    { id: 'b', from: 'mysql80', to: 'backup', kind: 'net:flow', route: 'straight', text: 'mysqldump' },
    { id: 'r', from: 'repo', to: 'mysql80', kind: 'net:flow', route: 'straight', text: 'apt-get install' },
    { id: 'u', from: 'mysql80', to: 'mysql84', kind: 'net:flow', route: 'straight', text: 'restart' },
    { id: 'a', from: 'apps', to: 'mysql84', kind: 'net:flow', route: 'straight', text: 'sign in' },
  ],
  steps: [
    { id: 'prepare', title: 'Back up and check', caption: 'Dump everything, then run the upgrade checker and fix every error.', actions: [{ do: 'packet', edge: 'b', label: 'dump' }, { do: 'packet', edge: 'c', label: 'check', at: 300 }] },
    { id: 'upgrade', title: 'Upgrade the packages', caption: 'Choose the 8.4 LTS series in mysql-apt-config and install mysql-server; the server upgrades itself on restart.', actions: [{ do: 'packet', edge: 'r', label: '8.4' }, { do: 'packet', edge: 'u', label: 'upgrade', at: 300 }] },
    { id: 'apps', title: 'Applications back in', caption: 'Accounts on mysql_native_password need moving, or the plugin turned on, before they can sign in.', actions: [{ do: 'packet', edge: 'a', label: 'login' }, { do: 'badge', target: 'mysql84', text: 'LTS', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
