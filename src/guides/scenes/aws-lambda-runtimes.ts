import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: AWS Lambda functions off old runtimes. Generic notation. */
export const awsLambdaRuntimesScene: Scene = {
  slug: 'guide-aws-lambda-runtimes',
  title: 'AWS Lambda: off an old runtime',
  summary: 'Publish the function as it is, put an alias in front, change the runtime, test, then move traffic to the new version a little at a time.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'callers', kind: 'net:client', label: 'Callers', sublabel: 'API, queues, schedules', x: 40, y: 210, w: 290, h: 104 },
    { id: 'alias', kind: 'net:cloud', label: 'Alias', sublabel: 'callers use this name', x: 430, y: 210, w: 290, h: 104 },
    { id: 'old', kind: 'net:server', label: 'Old version', sublabel: 'old runtime, kept', x: 820, y: 60, w: 290, h: 104 },
    { id: 'fresh', kind: 'net:server', label: 'New version', sublabel: 'new runtime', x: 820, y: 350, w: 290, h: 104 },
  ],
  edges: [
    { id: 'c', from: 'callers', to: 'alias', kind: 'net:flow', route: 'straight', text: 'call' },
    { id: 'o', from: 'alias', to: 'old', kind: 'net:flow', route: 'straight', text: 'all, then less' },
    { id: 'n', from: 'alias', to: 'fresh', kind: 'net:flow', route: 'straight', text: '10%, then all' },
  ],
  steps: [
    { id: 'freeze', title: 'Save what works', caption: 'Publish the current function and point the alias at it.', actions: [{ do: 'packet', edge: 'c', label: 'call' }, { do: 'packet', edge: 'o', label: '100%' }, { do: 'badge', target: 'old', text: 'published', tone: 'ok', sticky: true }] },
    { id: 'test', title: 'Change and test', caption: 'Change the runtime and test it. Callers don’t see it yet.', actions: [{ do: 'badge', target: 'fresh', text: 'tested', tone: 'ok', sticky: true }] },
    { id: 'shift', title: 'Move traffic over', caption: 'Send 10% first, then all of it. To go back, point the alias at the old version.', actions: [{ do: 'packet', edge: 'n', label: '10%' }, { do: 'packet', edge: 'n', label: '100%' }, { do: 'badge', target: 'alias', text: 'on the new version', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
