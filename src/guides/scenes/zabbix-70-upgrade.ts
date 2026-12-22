import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Zabbix 6.0 LTS to 7.0 LTS from packages, server first and then proxies. Generic notation. */
export const zabbix70UpgradeScene: Scene = {
  slug: 'guide-zabbix-70',
  title: 'Zabbix 6.0 LTS to 7.0 LTS',
  summary: 'Stop the server and back up its database, switch apt to the 7.0 repository and upgrade the packages. The server upgrades its own database when it starts. Proxies come next, one at a time, then agents.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 700 },
  nodes: [
    { id: 'repo', kind: 'net:cloud', label: 'repo.zabbix.com', sublabel: '7.0 packages', x: 40, y: 60, w: 260, h: 104 },
    { id: 'server', kind: 'net:server', label: '{{host}}', sublabel: 'server and frontend', x: 445, y: 60, w: 270, h: 104 },
    { id: 'users', kind: 'net:client', label: 'Frontend users', sublabel: 'maintenance page first', x: 860, y: 60, w: 260, h: 104 },
    { id: 'db', kind: 'net:database', label: 'Zabbix database', sublabel: 'upgraded at first start', x: 445, y: 290, w: 270, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Backup', sublabel: 'dump and snapshot', x: 40, y: 290, w: 260, h: 104 },
    { id: 'proxy', kind: 'net:server', label: 'Zabbix proxies', sublabel: 'one at a time', x: 860, y: 290, w: 260, h: 104 },
    { id: 'agents', kind: 'net:client', label: 'Agents', sublabel: 'when it suits you', x: 860, y: 520, w: 260, h: 104 },
  ],
  edges: [
    { id: 'r', from: 'repo', to: 'server', kind: 'net:flow', route: 'straight', text: 'apt install' },
    { id: 'd', from: 'server', to: 'db', kind: 'net:flow', route: 'straight', text: 'upgrades' },
    { id: 'b', from: 'db', to: 'backup', kind: 'net:flow', route: 'straight', text: 'mysqldump' },
    { id: 'u', from: 'users', to: 'server', kind: 'net:flow', route: 'straight', text: 'sign in' },
    { id: 'p', from: 'proxy', to: 'server', kind: 'net:flow', route: 'straight', text: 'data' },
    { id: 'a', from: 'agents', to: 'proxy', kind: 'net:flow', route: 'straight', text: 'checks' },
  ],
  steps: [
    { id: 'backup', title: 'Stop and back up', caption: 'Stop the server, then dump the database. It’s the only way back.', actions: [{ do: 'packet', edge: 'b', label: 'dump' }] },
    { id: 'packages', title: 'Upgrade the packages', caption: 'Install the 7.0 repository package, then upgrade the server, frontend and agent together.', actions: [{ do: 'packet', edge: 'r', label: '7.0' }] },
    { id: 'database', title: 'The database upgrades itself', caption: 'The server does this at its first start. Don’t interrupt it.', actions: [{ do: 'packet', edge: 'd', label: 'upgrade' }, { do: 'badge', target: 'server', text: '7.0', tone: 'ok', sticky: true }] },
    { id: 'proxies', title: 'Proxies, then agents', caption: 'A 6.0 proxy keeps collecting, but gets no configuration changes until it’s upgraded.', actions: [{ do: 'packet', edge: 'p', label: 'data' }, { do: 'badge', target: 'proxy', text: '7.0', tone: 'ok', sticky: true }, { do: 'packet', edge: 'a', label: 'checks', at: 300 }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
