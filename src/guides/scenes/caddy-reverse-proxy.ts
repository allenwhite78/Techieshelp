import type { Scene } from '../../walkthroughs/types'

/** G1 #9 Caddy: DNS points at the server, Caddy gets a certificate over ACME and proxies HTTPS to a local app. Network notation. */
export const caddyReverseProxyScene: Scene = {
  slug: 'guide-caddy-reverse-proxy',
  title: 'Caddy reverse proxy with automatic HTTPS',
  summary: 'Visitors reach Caddy on ports 80 and 443; Caddy gets a certificate from an ACME CA, redirects HTTP to HTTPS and proxies requests to an app that only listens on the server.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 600 },
  groups: [{ id: 'server', kind: 'zone', label: 'Server {{serverIp}}', x: 520, y: 140, w: 610, h: 300 }],
  nodes: [
    { id: 'user', kind: 'net:user', label: 'Visitor', sublabel: 'https://{{domain}}', x: 40, y: 230, w: 170, h: 104 },
    { id: 'dns', kind: 'net:dns', label: 'DNS', sublabel: '{{domain}} → {{serverIp}}', x: 40, y: 440, w: 190, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet', sublabel: 'TCP 80 · 443', x: 290, y: 230, w: 160, h: 104 },
    { id: 'acme', kind: 'net:certificate', label: 'ACME CA', sublabel: 'Let’s Encrypt · ZeroSSL', x: 560, y: 20, w: 200, h: 100, hidden: true },
    { id: 'caddy', kind: 'net:load-balancer', label: 'Caddy', sublabel: '/etc/caddy/Caddyfile', x: 580, y: 230, w: 180, h: 104 },
    { id: 'app', kind: 'net:server', label: 'Your app', sublabel: '{{upstream}}', x: 900, y: 230, w: 180, h: 104 },
  ],
  edges: [
    { id: 'user-net', from: 'user', to: 'internet', kind: 'net:flow', route: 'straight' },
    { id: 'net-caddy', from: 'internet', to: 'caddy', kind: 'net:flow', route: 'straight' },
    { id: 'caddy-acme', from: 'caddy', to: 'acme', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'certificate', hidden: true },
    { id: 'caddy-app', from: 'caddy', to: 'app', kind: 'net:flow', route: 'straight', text: 'HTTP on localhost' },
    { id: 'user-dns', from: 'user', to: 'dns', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'lookup' },
  ],
  steps: [
    { id: 'dns', title: 'DNS points at the server', caption: 'An A record sends {{domain}} to {{serverIp}}, and ports 80 and 443 are open to it.', actions: [{ do: 'packet', edge: 'user-dns', label: '{{domain}}?' }] },
    { id: 'cert', title: 'Caddy gets a certificate', caption: 'Caddy proves it controls the domain to an ACME CA (staging first, then production) and stores the certificate in its data directory.', actions: [{ do: 'show', target: ['acme', 'caddy-acme'] }, { do: 'packet', edge: 'caddy-acme', label: 'ACME challenge', colour: 'amber' }, { do: 'badge', target: 'caddy', text: 'TLS ✓', tone: 'ok', sticky: true, at: 1500 }] },
    { id: 'https', title: 'HTTPS in, plain HTTP out to the app', caption: 'Visitors connect over HTTPS (HTTP is redirected); Caddy adds security headers and proxies to the app on localhost.', actions: [{ do: 'packet', edge: 'user-net', label: 'HTTPS', locked: true }, { do: 'packet', edge: 'net-caddy', label: 'HTTPS', locked: true, at: 700 }, { do: 'packet', edge: 'caddy-app', label: 'X-Forwarded-*', colour: 'lime', at: 1500 }] },
    { id: 'private', title: 'The app stays private', caption: 'The app listens only on 127.0.0.1, so the only way in is through Caddy; a health check stops traffic going to it while it’s down.', actions: [{ do: 'badge', target: 'app', text: '127.0.0.1 only', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['acme-certificate-automation'] },
}
