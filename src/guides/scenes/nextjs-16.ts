import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a Next.js app from 15 to 16 on a branch. Generic notation. */
export const nextjs16Scene: Scene = {
  slug: 'guide-nextjs-16',
  title: 'Next.js 15 to 16 on a branch',
  summary: 'Update to the last version 15, install 16, run the codemods, clear the build errors, then check images, sign-in and linting before you deploy. The live site stays on 15 until then.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'v15', kind: 'net:server', label: 'Your app', sublabel: 'latest Next.js 15', x: 40, y: 90, w: 260, h: 104 },
    { id: 'v16', kind: 'net:server', label: 'Branch', sublabel: 'Next.js 16', x: 445, y: 90, w: 270, h: 104 },
    { id: 'build', kind: 'net:server', label: 'Build and lint', sublabel: 'Turbopack · ESLint', x: 860, y: 90, w: 260, h: 104 },
    { id: 'codemods', kind: 'net:client', label: 'Codemods', sublabel: 'three automatic fixes', x: 445, y: 330, w: 270, h: 104 },
    { id: 'checks', kind: 'net:client', label: 'Test site', sublabel: 'images · sign-in · redirects', x: 860, y: 330, w: 260, h: 104 },
    { id: 'live', kind: 'net:cloud', label: 'Live site', sublabel: 'on 15 until you deploy', x: 40, y: 330, w: 260, h: 104 },
  ],
  edges: [
    { id: 'i', from: 'v15', to: 'v16', kind: 'net:flow', route: 'straight', text: 'install 16' },
    { id: 'c', from: 'codemods', to: 'v16', kind: 'net:flow', route: 'straight', text: 'rewrite' },
    { id: 'b', from: 'v16', to: 'build', kind: 'net:flow', route: 'straight', text: 'build' },
    { id: 't', from: 'build', to: 'checks', kind: 'net:flow', route: 'straight', text: 'deploy to test' },
  ],
  steps: [
    { id: 'install', title: 'Install on a branch', caption: 'Start from the newest version 15, then install 16 with React.', actions: [{ do: 'packet', edge: 'i', label: '16' }] },
    { id: 'codemods', title: 'Run the codemods', caption: 'They rename middleware, make request functions asynchronous and replace next lint.', actions: [{ do: 'packet', edge: 'c', label: 'fixes' }] },
    { id: 'build', title: 'Clear the build errors', caption: 'Fix one, build again, repeat.', actions: [{ do: 'packet', edge: 'b', label: 'build' }, { do: 'badge', target: 'build', text: 'passes', tone: 'ok', sticky: true }] },
    { id: 'check', title: 'Check, then deploy', caption: 'Some changes don’t cause errors, such as image quality. Test before you go live.', actions: [{ do: 'packet', edge: 't', label: 'test' }, { do: 'badge', target: 'checks', text: 'tested', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
