import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: HAProxy 2.6 to 3.2. Generic notation. */
export const haproxy32Scene: Scene = {
  slug: 'guide-haproxy-32',
  title: 'HAProxy 2.6 to 3.2',
  summary: 'Fix the configuration while 2.6 is still running, check it with the new version without installing it, then upgrade and test every site.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'clients', kind: 'net:client', label: 'Visitors', sublabel: 'browsers and apps', x: 40, y: 90, w: 270, h: 104 },
    { id: 'hap', kind: 'net:server', label: 'HAProxy', sublabel: '2.6, then 3.2', x: 440, y: 90, w: 270, h: 104 },
    { id: 'web', kind: 'net:server', label: 'Web servers', sublabel: 'not changed', x: 840, y: 90, w: 270, h: 104 },
    { id: 'cfg', kind: 'net:database', label: 'Configuration', sublabel: 'works on both', x: 240, y: 340, w: 270, h: 104 },
    { id: 'repo', kind: 'net:cloud', label: 'Packages', sublabel: '3.2 LTS', x: 640, y: 340, w: 270, h: 104 },
  ],
  edges: [
    { id: 'in', from: 'clients', to: 'hap', kind: 'net:flow', route: 'straight', text: 'requests' },
    { id: 'out', from: 'hap', to: 'web', kind: 'net:flow', route: 'straight', text: 'forward' },
    { id: 'test', from: 'repo', to: 'cfg', kind: 'net:flow', route: 'straight', text: 'check' },
    { id: 'inst', from: 'repo', to: 'hap', kind: 'net:flow', route: 'straight', text: 'install' },
  ],
  steps: [
    { id: 'fix', title: 'Fix the configuration', caption: 'The corrected lines work on 2.6 as well.', actions: [{ do: 'badge', target: 'cfg', text: 'corrected', tone: 'ok', sticky: true }] },
    { id: 'check', title: 'Check it with 3.2', caption: 'The new version reads it without being installed.', actions: [{ do: 'packet', edge: 'test', label: 'check' }] },
    { id: 'up', title: 'Install 3.2', caption: 'HAProxy restarts, so a few requests drop.', actions: [{ do: 'packet', edge: 'inst', label: '3.2' }, { do: 'badge', target: 'hap', text: '3.2', tone: 'ok', sticky: true }] },
    { id: 'sites', title: 'Test every site', caption: 'Real traffic shows what a check can’t.', actions: [{ do: 'packet', edge: 'in', label: 'visit' }, { do: 'packet', edge: 'out', label: 'visit' }, { do: 'badge', target: 'web', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
