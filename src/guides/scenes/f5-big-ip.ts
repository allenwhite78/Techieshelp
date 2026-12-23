import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: F5 BIG-IP high availability pair. Generic notation. */
export const f5BigIpScene: Scene = {
  slug: 'guide-f5-big-ip-upgrade',
  title: 'F5 BIG-IP pair: off 17.1',
  summary: 'Reactivate the licence and back up both units, upgrade the standby on a new volume, fail over and test, then upgrade the other one.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'unitA', kind: 'net:firewall', label: 'Unit A', sublabel: 'active, 17.1', x: 40, y: 90, w: 290, h: 104 },
    { id: 'unitB', kind: 'net:firewall', label: 'Unit B', sublabel: 'standby, upgraded first', x: 820, y: 90, w: 290, h: 104 },
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'served by the active unit', x: 430, y: 330, w: 290, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Archives', sublabel: 'stored somewhere else', x: 40, y: 330, w: 290, h: 104 },
    { id: 'f5', kind: 'net:cloud', label: 'F5 licence server', sublabel: 'reactivate first', x: 820, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 's', from: 'unitA', to: 'unitB', kind: 'net:flow', route: 'straight', text: 'fail over' },
    { id: 'k', from: 'unitA', to: 'backup', kind: 'net:flow', route: 'straight', text: 'archive' },
    { id: 'l', from: 'unitB', to: 'f5', kind: 'net:flow', route: 'straight', text: 'reactivate' },
    { id: 't', from: 'apps', to: 'unitB', kind: 'net:flow', route: 'straight', text: 'traffic' },
  ],
  steps: [
    { id: 'prep', title: 'Licence and backup', caption: 'Reactivate the licence and download an archive from each unit.', actions: [{ do: 'packet', edge: 'l', label: 'licence' }, { do: 'packet', edge: 'k', label: 'archive' }, { do: 'badge', target: 'backup', text: 'stored', tone: 'ok', sticky: true }] },
    { id: 'standby', title: 'Upgrade the standby', caption: 'Install to a new volume and restart. Unit A keeps serving.', actions: [{ do: 'badge', target: 'unitB', text: 'new version', tone: 'ok', sticky: true }] },
    { id: 'fail', title: 'Fail over and test', caption: 'Traffic moves to the upgraded unit.', actions: [{ do: 'packet', edge: 's', label: 'fail over' }, { do: 'packet', edge: 't', label: 'traffic' }, { do: 'badge', target: 'apps', text: 'working', tone: 'ok', sticky: true }] },
    { id: 'second', title: 'Then the other unit', caption: 'Upgrade unit A, sync, and turn automatic sync back on.', actions: [{ do: 'badge', target: 'unitA', text: 'new version', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
