import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Oracle Database 21c to Oracle AI Database 26ai. Generic notation. */
export const oracle26aiScene: Scene = {
  slug: 'guide-oracle-26ai',
  title: 'Oracle Database 21c to 26ai',
  summary: 'Install 26ai in its own home, back up, analyze until it’s clean, then let AutoUpgrade make a restore point and upgrade the database.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:database', label: '21c database', sublabel: 'supported to 31 Jul 2027', x: 40, y: 90, w: 290, h: 104 },
    { id: 'tool', kind: 'net:server', label: 'AutoUpgrade', sublabel: 'analyze, then deploy', x: 430, y: 90, w: 290, h: 104 },
    { id: 'fresh', kind: 'net:database', label: '26ai database', sublabel: 'same data, new home', x: 820, y: 90, w: 290, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'RMAN backup', sublabel: 'stored elsewhere', x: 40, y: 330, w: 290, h: 104 },
    { id: 'apps', kind: 'net:client', label: 'Applications', sublabel: 'stopped during the upgrade', x: 820, y: 330, w: 290, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'old', to: 'backup', kind: 'net:flow', route: 'straight', text: 'back up' },
    { id: 't', from: 'old', to: 'tool', kind: 'net:flow', route: 'straight', text: 'check' },
    { id: 'd', from: 'tool', to: 'fresh', kind: 'net:flow', route: 'straight', text: 'upgrade' },
    { id: 'a', from: 'apps', to: 'fresh', kind: 'net:flow', route: 'straight', text: 'connect' },
  ],
  steps: [
    { id: 'check', title: 'Analyze and back up', caption: 'Fix what the analysis finds, then back up.', actions: [{ do: 'packet', edge: 't', label: 'analyze' }, { do: 'packet', edge: 'b', label: 'data' }, { do: 'badge', target: 'backup', text: 'copied', tone: 'ok', sticky: true }] },
    { id: 'deploy', title: 'Deploy', caption: 'AutoUpgrade makes a restore point, then upgrades.', actions: [{ do: 'packet', edge: 'd', label: 'deploy' }, { do: 'badge', target: 'fresh', text: '26ai', tone: 'ok', sticky: true }] },
    { id: 'test', title: 'Test, then decide', caption: 'Test the applications. Drop the restore point when you’ve decided to stay.', actions: [{ do: 'packet', edge: 'a', label: 'queries' }, { do: 'badge', target: 'apps', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
