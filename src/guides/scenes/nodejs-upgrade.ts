import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a Node.js app moves from Node.js 20 or 22 to Node.js 26 LTS, tested first. Generic notation. */
export const nodejsUpgradeScene: Scene = {
  slug: 'guide-nodejs-upgrade',
  title: 'Node.js 20 or 22 to Node.js 26 LTS',
  summary: 'The app’s tests run with Node’s deprecation flags to find deprecated API use, Node.js 26 is downloaded and checked against its signed checksums, the tests pass on 26, and then each environment moves over.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:server', label: 'Node.js 20 or 22', sublabel: '20 end of life · 22 to 30 Apr 2027', x: 40, y: 200, w: 270, h: 104 },
    { id: 'app', kind: 'net:client', label: '{{app}}', sublabel: 'tests with --trace-deprecation', x: 445, y: 90, w: 270, h: 104 },
    { id: 'dist', kind: 'net:cloud', label: 'nodejs.org', sublabel: 'SHASUMS256.txt.asc', x: 445, y: 330, w: 270, h: 104 },
    { id: 'new', kind: 'net:server', label: 'Node.js 26 LTS', sublabel: 'Lithium', x: 860, y: 200, w: 260, h: 104 },
  ],
  edges: [
    { id: 't', from: 'app', to: 'old', kind: 'net:flow', route: 'straight', text: 'find deprecations' },
    { id: 'v', from: 'dist', to: 'new', kind: 'net:flow', route: 'straight', text: 'verified download' },
    { id: 'm', from: 'app', to: 'new', kind: 'net:flow', route: 'straight', text: 'tests pass' },
  ],
  steps: [
    { id: 'find', title: 'Find deprecated APIs', caption: 'Run the tests with --trace-deprecation on the current version and fix every warning.', actions: [{ do: 'packet', edge: 't', label: 'tests' }] },
    { id: 'verify', title: 'Verify the download', caption: 'Check SHASUMS256.txt.asc with gpgv and the release keyring, then shasum --check your file.', actions: [{ do: 'packet', edge: 'v', label: 'checked' }] },
    { id: 'move', title: 'Move to 26', caption: 'With the tests passing on Node.js 26, roll it out one environment at a time.', actions: [{ do: 'packet', edge: 'm', label: 'deploy' }, { do: 'badge', target: 'new', text: 'LTS', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
