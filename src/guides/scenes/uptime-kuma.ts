import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 2: Uptime Kuma on 127.0.0.1 behind Caddy checks sites and services, alerts on failure and serves a status page. Network notation. */
export const uptimeKumaScene: Scene = {
  slug: 'guide-uptime-kuma',
  title: 'Uptime Kuma behind Caddy',
  summary: 'Uptime Kuma runs in Docker on 127.0.0.1:3001 and Caddy publishes it over HTTPS. It checks your websites, TCP services and DNS on a schedule, sends an alert through your chosen channel when one fails, and serves a public status page.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'host', kind: 'trust-boundary', label: '{{serverName}}', x: 300, y: 30, w: 500, h: 420 }],
  nodes: [
    { id: 'internet', kind: 'net:user', label: 'Admins and users', sublabel: 'https://{{statusHost}}', x: 30, y: 180, w: 220, h: 104 },
    { id: 'caddy', kind: 'net:firewall', label: 'Caddy', sublabel: ':443 → 127.0.0.1:3001', x: 340, y: 180, w: 180, h: 104 },
    { id: 'kuma', kind: 'net:server', label: 'Uptime Kuma', sublabel: '127.0.0.1:3001 · ./data', x: 580, y: 180, w: 190, h: 104 },
    { id: 'targets', kind: 'net:server', label: 'Your sites and services', sublabel: 'HTTP · keyword · TCP · DNS', x: 880, y: 60, w: 240, h: 104 },
    { id: 'alert', kind: 'net:cloud', label: 'Email, Teams, Slack…', sublabel: 'notifications', x: 880, y: 320, w: 240, h: 104, hidden: true },
  ],
  edges: [
    { id: 'net-caddy', from: 'internet', to: 'caddy', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS' },
    { id: 'caddy-kuma', from: 'caddy', to: 'kuma', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'WebSocket' },
    { id: 'kuma-targets', from: 'kuma', to: 'targets', kind: 'net:flow', fromSide: 'top', toSide: 'left', route: [[675, 112]], text: 'checks' },
    { id: 'kuma-alert', from: 'kuma', to: 'alert', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', route: [[675, 372]], hidden: true },
  ],
  steps: [
    { id: 'publish', title: 'Published through Caddy', caption: 'Uptime Kuma listens on 127.0.0.1 only; Caddy serves it over HTTPS and passes its WebSocket connection through.', actions: [{ do: 'packet', edge: 'net-caddy', label: 'HTTPS', at: 200 }, { do: 'packet', edge: 'caddy-kuma', label: 'ws', at: 900 }] },
    { id: 'check', title: 'Checks on a schedule', caption: 'Monitors check each site, port and DNS record, and look for a keyword so an error page doesn’t count as up.', actions: [{ do: 'packet', edge: 'kuma-targets', label: 'GET /', at: 300 }, { do: 'badge', target: 'targets', text: 'up', tone: 'ok', at: 1300 }] },
    { id: 'alert', title: 'Alerts when something fails', caption: 'When a check fails, Uptime Kuma sends a notification through your channel and the status page shows the outage.', actions: [{ do: 'badge', target: 'targets', text: 'down', tone: 'fail', at: 200 }, { do: 'show', target: ['alert', 'kuma-alert'], at: 500 }, { do: 'packet', edge: 'kuma-alert', label: 'alert', colour: 'rose', at: 900 }] },
  ],
  related: { walkthroughs: ['slo-error-budget-burn'] },
}
