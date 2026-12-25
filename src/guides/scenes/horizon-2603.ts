import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Omnissa Horizon 8 2312 to 2603. Generic notation, no vendor icons. */
export const horizon2603Scene: Scene = {
  slug: 'guide-horizon-2603',
  title: 'Omnissa Horizon 8 2312 to 2603',
  summary: 'Prepare new policies, upgrade the Connection Servers one at a time behind the load balancer, then test one golden image and push it to everyone.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 720 },
  nodes: [
    { id: 'clients', kind: 'net:client', label: 'People', sublabel: 'Horizon Client', x: 40, y: 90, w: 270, h: 104 },
    { id: 'lb', kind: 'net:firewall', label: 'Load balancer', sublabel: 'skips one at a time', x: 440, y: 90, w: 270, h: 104 },
    { id: 'cs', kind: 'net:server', label: 'First Connection Server', sublabel: 'upgraded first', x: 840, y: 90, w: 270, h: 104 },
    { id: 'gpo', kind: 'net:database', label: 'Group policy', sublabel: 'a second, new set', x: 40, y: 310, w: 270, h: 104 },
    { id: 'cs2', kind: 'net:server', label: 'Other servers', sublabel: 'same window', x: 840, y: 310, w: 270, h: 104 },
    { id: 'image', kind: 'net:server', label: 'Golden image', sublabel: 'new agent', x: 240, y: 530, w: 270, h: 104 },
    { id: 'vc', kind: 'net:cloud', label: 'vCenter Server', sublabel: 'check support', x: 640, y: 530, w: 270, h: 104 },
  ],
  edges: [
    { id: 'in', from: 'clients', to: 'lb', kind: 'net:flow', route: 'straight', text: 'sign in' },
    { id: 'a', from: 'lb', to: 'cs', kind: 'net:flow', route: 'straight', text: 'forward' },
    { id: 'b', from: 'lb', to: 'cs2', kind: 'net:flow', route: 'straight', text: 'forward' },
    { id: 'p', from: 'gpo', to: 'image', kind: 'net:flow', route: 'straight', text: 'settings' },
    { id: 'v', from: 'image', to: 'vc', kind: 'net:flow', route: 'straight', text: 'push' },
  ],
  steps: [
    { id: 'names', title: 'Prepare the new names', caption: 'New policies wait beside the old ones.', actions: [{ do: 'badge', target: 'gpo', text: 'ready', tone: 'ok', sticky: true }] },
    { id: 'first', title: 'Upgrade the first server', caption: 'The load balancer sends people to the others.', actions: [{ do: 'packet', edge: 'b', label: 'people' }, { do: 'badge', target: 'cs', text: '2603', tone: 'ok', sticky: true }] },
    { id: 'rest', title: 'Upgrade the others', caption: 'Mixed versions should only last for this window.', actions: [{ do: 'packet', edge: 'a', label: 'people' }, { do: 'badge', target: 'cs2', text: '2603', tone: 'ok', sticky: true }] },
    { id: 'push', title: 'Test and push the image', caption: 'One small pool first, then everyone.', actions: [{ do: 'packet', edge: 'p', label: 'settings' }, { do: 'packet', edge: 'v', label: 'push' }, { do: 'badge', target: 'image', text: 'tested', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
