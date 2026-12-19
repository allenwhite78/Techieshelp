import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: an app from .NET 8 to .NET 10 LTS: SDK and project first, then images, CI and server runtimes. Generic notation. */
export const dotnetUpgradeScene: Scene = {
  slug: 'guide-dotnet-upgrade',
  title: '.NET 8 to .NET 10 LTS',
  summary: 'Build the app with the .NET 10 SDK and net10.0, then give every server and image the .NET 10 runtime before deploying.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'net8', kind: 'net:server', label: '{{project}}', sublabel: 'net8.0 · out of support', x: 40, y: 90, w: 270, h: 104 },
    { id: 'sdk', kind: 'net:server', label: 'Build', sublabel: '.NET 10 SDK · global.json', x: 445, y: 90, w: 270, h: 104 },
    { id: 'net10', kind: 'net:server', label: '{{project}}', sublabel: 'net10.0 · LTS to Nov 2028', x: 860, y: 90, w: 260, h: 104 },
    { id: 'server', kind: 'net:server', label: 'Servers and images', sublabel: '.NET 10 runtime', x: 860, y: 320, w: 260, h: 104 },
  ],
  edges: [
    { id: 's', from: 'net8', to: 'sdk', kind: 'net:flow', route: 'straight', text: 'TargetFramework' },
    { id: 'b', from: 'sdk', to: 'net10', kind: 'net:flow', route: 'straight', text: 'build and test' },
    { id: 'd', from: 'net10', to: 'server', kind: 'net:flow', route: 'straight', text: 'deploy' },
  ],
  steps: [
    { id: 'retarget', title: 'Retarget the project', caption: 'Pin the .NET 10 SDK and change net8.0 to net10.0, with the Microsoft packages on 10.0.', actions: [{ do: 'packet', edge: 's', label: 'net10.0' }] },
    { id: 'build', title: 'Build and test', caption: 'Fix what the compiler reports, and read the .NET 9 and 10 breaking changes.', actions: [{ do: 'packet', edge: 'b', label: 'build' }] },
    { id: 'deploy', title: 'Runtime first, then deploy', caption: 'A net10.0 app won’t start on a server with only the .NET 8 runtime.', actions: [{ do: 'packet', edge: 'd', label: 'publish' }, { do: 'badge', target: 'server', text: '.NET 10', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
