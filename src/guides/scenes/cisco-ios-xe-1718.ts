import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Catalyst 9300 from IOS XE 17.12 to 17.18 with the auto-abort timer. Generic notation, no vendor icons. */
export const ciscoIosXe1718Scene: Scene = {
  slug: 'guide-cisco-ios-xe-1718',
  title: 'IOS XE 17.12 to 17.18 with an undo timer',
  summary: 'Copy the image from a server, add it, then activate it. The switch reloads into 17.18 with a timer running. Test sign-in and traffic, then commit. Without a commit, it goes back to 17.12 by itself.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'server', kind: 'net:server', label: 'SFTP server', sublabel: 'images and backup', x: 40, y: 330, w: 260, h: 104 },
    { id: 'old', kind: 'net:switch', label: '{{hostname}}', sublabel: 'IOS XE 17.12', x: 40, y: 90, w: 260, h: 104 },
    { id: 'new', kind: 'net:switch', label: '{{hostname}}', sublabel: 'IOS XE 17.18', x: 445, y: 90, w: 270, h: 104 },
    { id: 'radius', kind: 'net:server', label: 'RADIUS server', sublabel: 'sends Message-Authenticator', x: 445, y: 330, w: 270, h: 104 },
    { id: 'users', kind: 'net:client', label: 'Devices and users', sublabel: 'offline during the reload', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'i', from: 'server', to: 'old', kind: 'net:flow', route: 'straight', text: 'new image' },
    { id: 'a', from: 'old', to: 'new', kind: 'net:flow', route: 'straight', text: 'activate' },
    { id: 'r', from: 'radius', to: 'new', kind: 'net:flow', route: 'straight', text: 'sign-in' },
    { id: 'u', from: 'users', to: 'new', kind: 'net:flow', route: 'straight', text: 'traffic' },
  ],
  steps: [
    { id: 'copy', title: 'Copy and verify', caption: 'Check your RADIUS servers first, then copy the image and compare its MD5 value.', actions: [{ do: 'packet', edge: 'i', label: '17.18' }] },
    { id: 'activate', title: 'Activate with a timer', caption: 'The switch reloads into 17.18. If you can’t get in, wait: it goes back by itself.', actions: [{ do: 'packet', edge: 'a', label: 'reload' }, { do: 'badge', target: 'new', text: 'not committed', tone: 'warn', sticky: true }] },
    { id: 'commit', title: 'Test, then commit', caption: 'Test sign-in and traffic while the timer runs. Committing makes 17.18 permanent.', actions: [{ do: 'packet', edge: 'r', label: 'sign-in' }, { do: 'packet', edge: 'u', label: 'traffic', at: 300 }, { do: 'badge', target: 'radius', text: 'tested', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
