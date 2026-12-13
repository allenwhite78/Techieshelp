import type { Scene } from '../../walkthroughs/types'

/** Linux wave: WireGuard peer-to-site with an Ubuntu endpoint inside the LAN (Ubuntu's "internal system" design): the router forwards one UDP port; the endpoint routes and answers ARP for the laptops' LAN addresses. Network notation. */
export const wireguardVpnScene: Scene = {
  slug: 'guide-wireguard-vpn',
  title: 'WireGuard remote access through an Ubuntu endpoint',
  summary: 'A remote laptop connects over UDP to your public address. The router forwards that port to an Ubuntu Server on the LAN, which decrypts the traffic, forwards it to the LAN and answers ARP for the laptop’s address, so other devices reply as if the laptop were plugged in.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'lan-grp', kind: 'trust-boundary', label: 'LAN {{lanCidr}}', x: 560, y: 30, w: 570, h: 420 }],
  nodes: [
    { id: 'laptop', kind: 'net:client', label: '{{peerName}}', sublabel: '{{peerIp}} via WireGuard', x: 30, y: 180, w: 190, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet', sublabel: '{{publicName}}', x: 290, y: 180, w: 190, h: 104 },
    { id: 'router', kind: 'net:router', label: 'Router', sublabel: 'UDP {{listenPort}} → {{endpointIp}}', x: 600, y: 180, w: 190, h: 104 },
    { id: 'endpoint', kind: 'net:server', label: 'Ubuntu endpoint', sublabel: 'wg0 · ip_forward · proxy_arp', x: 880, y: 60, w: 220, h: 104 },
    { id: 'lan', kind: 'net:server', label: 'File server', sublabel: 'on the LAN', x: 880, y: 300, w: 220, h: 104 },
  ],
  edges: [
    { id: 'lap-net', from: 'laptop', to: 'internet', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'net-rtr', from: 'internet', to: 'router', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'UDP {{listenPort}}' },
    { id: 'rtr-ep', from: 'router', to: 'endpoint', kind: 'net:flow', fromSide: 'top', toSide: 'left', route: [[695, 112]] },
    { id: 'ep-lan', from: 'endpoint', to: 'lan', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'forwarded' },
  ],
  steps: [
    { id: 'forward', title: 'One port forwarded', caption: 'The router forwards UDP {{listenPort}} to the Ubuntu endpoint; nothing else is open.', actions: [{ do: 'badge', target: 'router', text: 'port forward', tone: 'ok', sticky: true }] },
    { id: 'tunnel', title: 'The laptop connects', caption: 'The laptop sends traffic for the LAN through the tunnel to your public address, keeping it alive every 25 seconds.', actions: [{ do: 'packet', edge: 'lap-net', label: 'encrypted', at: 200 }, { do: 'packet', edge: 'net-rtr', label: 'encrypted', at: 900 }, { do: 'packet', edge: 'rtr-ep', label: 'encrypted', at: 1600 }, { do: 'badge', target: 'endpoint', text: 'handshake', tone: 'ok', at: 2300 }] },
    { id: 'lan', title: 'Into the LAN', caption: 'The endpoint forwards the traffic to the LAN and answers ARP for {{peerIp}}, so the file server replies to the endpoint, which sends it back through the tunnel.', actions: [{ do: 'packet', edge: 'ep-lan', label: 'SMB', at: 200 }, { do: 'packet', edge: 'ep-lan', label: 'reply', reverse: true, colour: 'lime', at: 1200 }] },
  ],
  related: { walkthroughs: ['nat-port-forwarding'] },
}
