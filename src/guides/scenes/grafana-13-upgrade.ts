import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Grafana 12 to 13 in Docker Compose, by way of the last 12.4 patch. Generic notation. */
export const grafana13UpgradeScene: Scene = {
  slug: 'guide-grafana-13',
  title: 'Grafana 12 to 13 by way of the last 12.4 patch',
  summary: 'Copy the Grafana data while it is stopped, move to the last 12.4 patch and update the plugins, then start version 13, which moves dashboards to new storage. Going back needs the copy as well as the old image.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'v12', kind: 'net:server', label: 'Grafana today', sublabel: '{{current}}', x: 40, y: 90, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Data copy', sublabel: 'grafana.db · plugins', x: 40, y: 330, w: 260, h: 104 },
    { id: 'plugins', kind: 'net:server', label: 'Last 12.4 patch', sublabel: '{{patch}}', x: 445, y: 90, w: 260, h: 104 },
    { id: 'v13', kind: 'net:server', label: 'Grafana 13', sublabel: '{{target}}', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'v12', to: 'backup', kind: 'net:flow', route: 'straight', text: 'stop and copy' },
    { id: 'p', from: 'v12', to: 'plugins', kind: 'net:flow', route: 'straight', text: 'patch' },
    { id: 'u', from: 'plugins', to: 'v13', kind: 'net:flow', route: 'straight', text: 'upgrade' },
  ],
  steps: [
    { id: 'backup', title: 'Copy the data', caption: 'Stop Grafana, then copy its database and plugins. Version 12 can’t read what version 13 saves, so this copy is the way back.', actions: [{ do: 'packet', edge: 'b', label: 'data' }] },
    { id: 'patch', title: 'Patch, then update plugins', caption: 'Move to the last 12.4 patch, update every plugin and check they work before the major version.', actions: [{ do: 'packet', edge: 'p', label: '12.4' }, { do: 'badge', target: 'plugins', text: 'plugins updated', tone: 'ok', sticky: true }] },
    { id: 'upgrade', title: 'Start version 13', caption: 'On first start Grafana moves folders and dashboards to new storage. Let it finish.', actions: [{ do: 'packet', edge: 'u', label: '13' }, { do: 'badge', target: 'v13', text: 'database ok', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
