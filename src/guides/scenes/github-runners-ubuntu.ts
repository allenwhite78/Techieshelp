import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: GitHub Actions hosted runners, ubuntu-22.04 to a newer image. Generic notation. */
export const githubRunnersUbuntuScene: Scene = {
  slug: 'guide-github-runners-ubuntu',
  title: 'GitHub Actions: off ubuntu-22.04',
  summary: 'Find the workflows that use ubuntu-22.04, install missing tools in the workflow, test on a newer runner, and check that compiled programs start on your servers.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'workflows', kind: 'net:client', label: 'Your workflows', sublabel: 'runs-on: ubuntu-22.04', x: 40, y: 90, w: 290, h: 104 },
    { id: 'new', kind: 'net:server', label: 'New runner', sublabel: 'ubuntu-24.04 or 26.04', x: 430, y: 90, w: 290, h: 104 },
    { id: 'servers', kind: 'net:server', label: 'Your servers', sublabel: 'older Ubuntu is common', x: 820, y: 90, w: 290, h: 104 },
    { id: 'tools', kind: 'net:database', label: 'Tools you install', sublabel: 'Terraform and others', x: 430, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 'l', from: 'workflows', to: 'new', kind: 'net:flow', route: 'straight', text: 'new label' },
    { id: 't', from: 'tools', to: 'new', kind: 'net:flow', route: 'straight', text: 'install' },
    { id: 'd', from: 'new', to: 'servers', kind: 'net:flow', route: 'straight', text: 'deploy' },
  ],
  steps: [
    { id: 'tools', title: 'Install what’s missing', caption: 'Some tools aren’t on the newer images. Add a step for each.', actions: [{ do: 'packet', edge: 't', label: 'tools' }, { do: 'badge', target: 'tools', text: 'added', tone: 'ok', sticky: true }] },
    { id: 'label', title: 'Change the label', caption: 'Test it on a branch, then merge.', actions: [{ do: 'packet', edge: 'l', label: '24.04' }, { do: 'badge', target: 'new', text: 'passing', tone: 'ok', sticky: true }] },
    { id: 'deploy', title: 'Check what you deploy', caption: 'Programs compiled on a newer Ubuntu must still start on your servers.', actions: [{ do: 'packet', edge: 'd', label: 'build' }, { do: 'badge', target: 'servers', text: 'starts', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
