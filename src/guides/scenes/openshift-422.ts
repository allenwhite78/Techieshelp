import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Red Hat OpenShift 4.20 to 4.22, Control Plane Only. Generic notation. */
export const openshift422Scene: Scene = {
  slug: 'guide-openshift-422',
  title: 'OpenShift 4.20 to 4.22, control plane first',
  summary: 'Back up etcd, pause the workers, take the control plane through 4.21 to 4.22, then unpause so that each worker restarts once.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'control', kind: 'net:server', label: 'Control plane', sublabel: '4.20, 4.21, then 4.22', x: 40, y: 90, w: 290, h: 104 },
    { id: 'workers', kind: 'net:server', label: 'Worker nodes', sublabel: '4.20 straight to 4.22', x: 430, y: 90, w: 290, h: 104 },
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'move between workers', x: 820, y: 90, w: 290, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'etcd backup', sublabel: 'stored elsewhere', x: 40, y: 330, w: 290, h: 104 },
    { id: 'operators', kind: 'net:cloud', label: 'Operators', sublabel: 'updated first', x: 430, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'control', to: 'backup', kind: 'net:flow', route: 'straight', text: 'copy' },
    { id: 'u', from: 'control', to: 'workers', kind: 'net:flow', route: 'straight', text: 'update' },
    { id: 'a', from: 'workers', to: 'apps', kind: 'net:flow', route: 'straight', text: 'run' },
    { id: 'o', from: 'operators', to: 'workers', kind: 'net:flow', route: 'straight', text: 'run on' },
  ],
  steps: [
    { id: 'prep', title: 'Prepare', caption: 'Update the Operators and copy etcd somewhere else.', actions: [{ do: 'packet', edge: 'b', label: 'etcd' }, { do: 'badge', target: 'backup', text: 'copied', tone: 'ok', sticky: true }, { do: 'badge', target: 'operators', text: 'ready', tone: 'ok', sticky: true }] },
    { id: 'control', title: 'Control plane', caption: 'With the workers paused, go to 4.21, then to 4.22.', actions: [{ do: 'badge', target: 'control', text: '4.22', tone: 'ok', sticky: true }] },
    { id: 'workers', title: 'Workers', caption: 'Unpause them. Each one restarts once.', actions: [{ do: 'packet', edge: 'u', label: '4.22' }, { do: 'badge', target: 'workers', text: '4.22', tone: 'ok', sticky: true }] },
    { id: 'apps', title: 'Applications', caption: 'They move to other workers during the restarts.', actions: [{ do: 'packet', edge: 'a', label: 'pods' }, { do: 'badge', target: 'apps', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
