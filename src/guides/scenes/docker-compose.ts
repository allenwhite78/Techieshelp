import type { Scene } from '../../walkthroughs/types'

/** Linux wave: Docker Engine and Compose from Docker's repository; the app is published on 127.0.0.1 only and reached through a reverse proxy, because published ports bypass ufw. Network notation. */
export const dockerComposeScene: Scene = {
  slug: 'guide-docker-compose',
  title: 'Docker and Compose on Ubuntu Server',
  summary: 'Docker Engine and the Compose plugin come from Docker’s apt repository. A Compose app publishes its port on 127.0.0.1 only, so the internet reaches it through a reverse proxy, not directly; logs rotate with the local driver.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'host', kind: 'trust-boundary', label: '{{serverName}}', x: 420, y: 30, w: 710, h: 420 }],
  nodes: [
    { id: 'repo', kind: 'net:cloud', label: 'download.docker.com', sublabel: 'apt repository', x: 40, y: 60, w: 210, h: 104 },
    { id: 'registry', kind: 'net:cloud', label: 'Image registry', sublabel: '{{image}}', x: 40, y: 300, w: 210, h: 104, hidden: true },
    { id: 'engine', kind: 'net:server', label: 'Docker Engine', sublabel: 'Compose · local log driver', x: 460, y: 60, w: 220, h: 104 },
    { id: 'firewall', kind: 'net:firewall', label: 'Reverse proxy', sublabel: ':443 → 127.0.0.1:{{hostPort}}', x: 460, y: 300, w: 220, h: 104, hidden: true },
    { id: 'app', kind: 'net:server', label: '{{project}}', sublabel: '127.0.0.1:{{hostPort}} · unless-stopped', x: 860, y: 180, w: 240, h: 104, hidden: true },
    { id: 'server', kind: 'net:server', label: 'Ubuntu Server', sublabel: 'docker group = root', x: 860, y: 340, w: 240, h: 90, hidden: true },
  ],
  edges: [
    { id: 'repo-engine', from: 'repo', to: 'engine', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'apt install' },
    { id: 'reg-engine', from: 'registry', to: 'engine', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', route: [[330, 352], [330, 200], [570, 200]], text: 'pull', hidden: true },
    { id: 'engine-app', from: 'engine', to: 'app', kind: 'net:link', fromSide: 'right', toSide: 'top', route: [[980, 112]], hidden: true },
    { id: 'proxy-app', from: 'firewall', to: 'app', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[780, 352], [780, 232]], text: 'HTTP', hidden: true },
  ],
  steps: [
    { id: 'install', title: 'From Docker’s repository', caption: 'Docker Engine, the CLI, containerd and the Buildx and Compose plugins come from Docker’s apt repository.', actions: [{ do: 'packet', edge: 'repo-engine', label: 'docker-ce' }] },
    { id: 'root', title: 'The docker group is root', caption: 'Anyone in the docker group has root-level access to the host, so only administrators join it.', actions: [{ do: 'show', target: 'server' }, { do: 'badge', target: 'server', text: 'admins only', tone: 'ok', sticky: true }] },
    { id: 'app', title: 'An app on 127.0.0.1', caption: 'Compose pulls the image and starts the app with a restart policy, publishing its port on 127.0.0.1 only, because published ports bypass ufw.', actions: [{ do: 'show', target: ['registry', 'reg-engine', 'app', 'engine-app'] }, { do: 'packet', edge: 'reg-engine', label: 'image', at: 400 }, { do: 'badge', target: 'app', text: 'Up', tone: 'ok', sticky: true, at: 1500 }] },
    { id: 'proxy', title: 'Reached through a reverse proxy', caption: 'A reverse proxy such as Caddy serves the app over HTTPS from 127.0.0.1.', actions: [{ do: 'show', target: ['firewall', 'proxy-app'] }, { do: 'packet', edge: 'proxy-app', label: 'request', at: 400 }] },
  ],
  related: { walkthroughs: ['container-build-deploy'] },
}
