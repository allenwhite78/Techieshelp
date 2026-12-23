import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: .NET Framework 4.6.2 to 4.8 on Windows servers. Generic notation. */
export const dotnetFramework48Scene: Scene = {
  slug: 'guide-dotnet-framework-48',
  title: '.NET Framework 4.6.2 to 4.8',
  summary: 'Find the servers on 4.6.2, test the applications on a copy, install 4.8 and restart. It replaces the older version, and the applications stay as they are.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'servers', kind: 'net:server', label: 'Your servers', sublabel: '.NET Framework 4.6.2', x: 40, y: 90, w: 290, h: 104 },
    { id: 'v48', kind: 'net:server', label: 'Updated servers', sublabel: '4.8 or 4.8.1', x: 820, y: 90, w: 290, h: 104 },
    { id: 'test', kind: 'net:server', label: 'Test server', sublabel: 'same applications', x: 40, y: 330, w: 290, h: 104 },
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'not rebuilt', x: 820, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 't', from: 'servers', to: 'test', kind: 'net:flow', route: 'straight', text: 'copy' },
    { id: 'i', from: 'servers', to: 'v48', kind: 'net:flow', route: 'straight', text: 'install and restart' },
    { id: 'a', from: 'v48', to: 'apps', kind: 'net:flow', route: 'straight', text: 'run' },
  ],
  steps: [
    { id: 'test', title: 'Test on a copy', caption: 'Install 4.8 on a copy and try every application.', actions: [{ do: 'packet', edge: 't', label: 'copy' }, { do: 'badge', target: 'test', text: 'tested', tone: 'ok', sticky: true }] },
    { id: 'inst', title: 'Install and restart', caption: 'The new version replaces 4.6.2 after a restart.', actions: [{ do: 'packet', edge: 'i', label: '4.8' }, { do: 'badge', target: 'v48', text: '4.8', tone: 'ok', sticky: true }] },
    { id: 'apps', title: 'Check the applications', caption: 'They run without being rebuilt.', actions: [{ do: 'packet', edge: 'a', label: 'start' }, { do: 'badge', target: 'apps', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
