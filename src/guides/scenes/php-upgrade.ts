import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a PHP site moves from PHP 8.2 (Debian 12) to PHP 8.4 (Debian 13); nginx switches FPM pools. Generic notation. */
export const phpUpgradeScene: Scene = {
  slug: 'guide-php-upgrade',
  title: 'PHP 8.2 to PHP 8.4 on Debian',
  summary: 'The site is tested on a PHP 8.4 copy first. The server then moves to Debian 13, which ships PHP 8.4, and nginx’s fastcgi_pass switches from the PHP 8.2 pool to the PHP 8.4 pool.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'nginx', kind: 'net:server', label: 'nginx', sublabel: '{{host}}', x: 40, y: 200, w: 260, h: 104 },
    { id: 'php82', kind: 'net:server', label: 'PHP 8.2 FPM pool', sublabel: 'Debian 12 · ends 31 Dec 2026', x: 445, y: 90, w: 270, h: 104 },
    { id: 'php84', kind: 'net:server', label: 'PHP 8.4 FPM pool', sublabel: 'Debian 13 · to 31 Dec 2028', x: 445, y: 330, w: 270, h: 104 },
    { id: 'app', kind: 'net:client', label: 'Test copy', sublabel: 'errors logged, not shown', x: 860, y: 330, w: 260, h: 104 },
  ],
  edges: [
    { id: 'old', from: 'nginx', to: 'php82', kind: 'net:flow', route: 'straight', text: 'before' },
    { id: 'new', from: 'nginx', to: 'php84', kind: 'net:flow', route: 'straight', text: 'fastcgi_pass' },
    { id: 't', from: 'app', to: 'php84', kind: 'net:flow', route: 'straight', text: 'tested first' },
  ],
  steps: [
    { id: 'test', title: 'Test on PHP 8.4 first', caption: 'A copy of the site runs on PHP 8.4 with every error logged until the log is quiet.', actions: [{ do: 'packet', edge: 't', label: 'tests' }] },
    { id: 'switch', title: 'Switch the pool', caption: 'After the Debian 13 upgrade, nginx’s fastcgi_pass points at the PHP 8.4 pool’s socket; nginx -t, then reload.', actions: [{ do: 'packet', edge: 'new', label: 'requests' }, { do: 'badge', target: 'php84', text: 'supported', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
