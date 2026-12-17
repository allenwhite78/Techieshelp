import type { Scene } from '../types'

/**
 * Wi-Fi roaming within one ESS. The client decides when to roam. 802.11k (radio measurement) neighbour reports
 * shorten the scan to known channels; 802.11v BSS Transition Management lets the network suggest a better AP
 * (Query, Request, Response); 802.11r Fast BSS Transition reuses keys derived at the first association within a
 * mobility domain, over the air or over the distribution system, so a WPA2/WPA3-Enterprise client needn't redo
 * the full 802.1X/EAP exchange and 4-way handshake. Sources: Microsoft Learn "Fast roaming with 802.11k, 802.11v,
 * and 802.11r"; Cisco's 802.11r, 802.11k and 802.11v articles.
 */
export const wifiRoaming80211rkv: Scene = {
  slug: 'wifi-roaming-80211rkv',
  title: 'Wi-Fi roaming between access points (802.11r/k/v)',
  summary: 'How a laptop moves from one access point to another without dropping a call: when it decides to roam, how 802.11k and 802.11v help it choose, and how 802.11r cuts the time it is off the network.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'ess', kind: 'zone', label: 'SSID “Contoso” · one mobility domain', x: 20, y: 300, w: 1160, h: 290 }],
  nodes: [
    { id: 'radius', kind: 'net:server', label: 'RADIUS server', sublabel: '802.1X / EAP', x: 280, y: 60, w: 170, h: 104 },
    { id: 'controller', kind: 'net:switch', label: 'Wireless controller', sublabel: 'or cloud-managed APs', x: 750, y: 60, w: 190, h: 104 },
    { id: 'ap1', kind: 'net:router', label: 'AP 1', sublabel: 'channel 36', x: 120, y: 360, w: 150, h: 104 },
    { id: 'ap2', kind: 'net:router', label: 'AP 2', sublabel: 'channel 100', x: 930, y: 360, w: 150, h: 104 },
    { id: 'laptop', kind: 'net:client', label: 'Laptop on a call', sublabel: 'WPA3-Enterprise', x: 330, y: 470, w: 170, h: 100 },
  ],
  edges: [
    { id: 'c1', from: 'laptop', to: 'ap1', kind: 'net:link', fromSide: 'left', toSide: 'bottom', route: [[195, 520]], text: 'Wi-Fi' },
    { id: 'c2', from: 'laptop', to: 'ap2', kind: 'net:link', fromSide: 'right', toSide: 'bottom', route: [[1005, 520]], hidden: true, text: 'Wi-Fi' },
    { id: 'u1', from: 'ap1', to: 'controller', kind: 'net:link', fromSide: 'top', toSide: 'left', route: [[195, 240], [700, 240], [700, 112]] },
    { id: 'u2', from: 'ap2', to: 'controller', kind: 'net:link', fromSide: 'top', toSide: 'right', route: [[1005, 112]] },
    { id: 'r', from: 'controller', to: 'radius', kind: 'net:link', fromSide: 'left', toSide: 'right', offset: [-20, -20], route: 'straight' },
  ],
  steps: [
    {
      id: 'first', title: 'The first connection is the slow one',
      caption: 'When the laptop first joins AP 1, it does the full WPA3-Enterprise sequence: 802.1X with the RADIUS server, then the 4-way handshake for its keys. That can take a noticeable fraction of a second, which is fine once.',
      actions: [{ do: 'packet', edge: 'c1', label: 'associate', colour: 'violet' }, { do: 'packet', edge: 'u1', label: 'EAP', colour: 'violet', at: 800 }, { do: 'packet', edge: 'r', label: 'RADIUS', colour: 'violet', at: 1700 }],
    },
    {
      id: 'walk', title: 'The signal fades',
      caption: 'The user walks towards AP 2 and AP 1’s signal drops. The client, not the access point, decides when to roam, usually when the signal falls below its own threshold. Some clients hold on too long: a “sticky client”.',
      actions: [{ do: 'move', target: 'laptop', to: { x: 520 } }, { do: 'badge', target: 'laptop', text: 'AP 1 at −75 dBm', tone: 'warn', at: 900 }],
    },
    {
      id: 'k', title: '802.11k: where else could I go?',
      caption: 'Without help the laptop scans every channel to find candidates, which takes time and can interrupt audio. With 802.11k it asks AP 1 for a neighbour report, a short list of nearby APs and their channels, and scans only those.',
      actions: [{ do: 'packet', edge: 'c1', label: 'neighbour report?' }, { do: 'packet', edge: 'c1', label: 'AP 2 on ch 100', colour: 'lime', reverse: true, at: 1000 }],
    },
    {
      id: 'v', title: '802.11v: the network makes a suggestion',
      caption: 'With 802.11v the network can send a BSS Transition Management request: “AP 2 would serve you better”, perhaps because AP 1 is busy. It’s advice; the client can accept or decline, and replies saying which.',
      actions: [{ do: 'packet', edge: 'c1', label: 'BTM request: try AP 2', colour: 'amber', reverse: true }, { do: 'highlight', target: 'ap2', colour: 'lime', at: 900 }],
    },
    {
      id: 'slow-roam', title: 'Without 802.11r: start again',
      caption: 'Without fast transition the laptop must repeat the whole 802.1X exchange with the RADIUS server through AP 2, then the 4-way handshake, before any data flows. On a call that gap can be heard as a drop-out.',
      actions: [{ do: 'show', target: 'c2' }, { do: 'packet', edge: 'u2', label: 'EAP again', colour: 'rose' }, { do: 'packet', edge: 'r', label: 'RADIUS again', colour: 'rose', at: 900 }],
    },
    {
      id: 'r', title: '802.11r: keys ready in advance',
      caption: 'With fast BSS transition, keys derived during the first connection are reused within the mobility domain. The laptop authenticates to AP 2 in the same few frames as the reassociation, without the RADIUS round trip or a separate 4-way handshake.',
      actions: [{ do: 'packet', edge: 'c2', label: 'FT auth + reassociate', colour: 'lime' }, { do: 'hide', target: 'c1', at: 900 }, { do: 'move', target: 'laptop', to: { x: 700 }, at: 900 }, { do: 'badge', target: 'laptop', text: 'on AP 2, call intact', tone: 'ok', at: 1400 }],
    },
    {
      id: 'over-ds', title: 'Over the air or over the wire',
      caption: 'Fast transition can run over the air, straight to the target AP, or over the distribution system, through the current AP and the wired network. Both end with the client associated to the new AP and its traffic flowing there.',
      actions: [{ do: 'highlight', target: ['u1', 'u2'], colour: 'cyan' }],
    },
    {
      id: 'tips', title: 'Making roaming work',
      caption: 'Turn on 11k and 11v, and 11r where your clients support it (some older ones fail to connect to FT-only networks, so use the vendor’s mixed or adaptive mode). Plan cell overlap so a better AP is always nearby, and avoid very high minimum transmit power.',
      actions: [{ do: 'highlight', target: ['ap1', 'ap2', 'controller'], colour: 'lime' }],
    },
  ],
  related: { tools: ['wifi-planner'], walkthroughs: ['dot1x-radius', 'vlan-8021q-trunking'] },
}
