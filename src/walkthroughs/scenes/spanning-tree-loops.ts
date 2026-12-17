import type { Scene } from '../types'

/**
 * Spanning Tree (IEEE 802.1D, rapid version 802.1w, now in 802.1Q). Ethernet frames have no TTL, so a loop
 * circulates broadcasts forever (a broadcast storm) and makes MAC tables flap. Switches exchange BPDUs (every
 * 2 seconds by default), elect the root bridge with the lowest bridge ID (priority, default 32768, then MAC),
 * pick a root port on every other switch (lowest path cost to the root) and a designated port per link, and
 * block the rest. Classic STP takes 30–50 s to converge (max age 20 s, forward delay 15 s twice); RSTP converges
 * in about a second. Edge ports (PortFast) and BPDU guard protect access ports.
 */
export const spanningTreeLoops: Scene = {
  slug: 'spanning-tree-loops',
  title: 'Spanning Tree: why loops happen and how STP blocks them',
  summary: 'Why a loop between switches causes a broadcast storm, how Spanning Tree elects a root bridge and blocks one port to break the loop, and how it re-opens that port when a link fails.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'sw-a', kind: 'net:switch', label: 'Core A', sublabel: 'priority 4096', x: 515, y: 50, w: 170, h: 104 },
    { id: 'sw-b', kind: 'net:switch', label: 'Access B', sublabel: 'priority 32768', x: 160, y: 420, w: 170, h: 104 },
    { id: 'sw-c', kind: 'net:switch', label: 'Access C', sublabel: 'priority 32768', x: 870, y: 420, w: 170, h: 104 },
    { id: 'pc', kind: 'net:client', label: 'PC', x: 20, y: 250, w: 120, h: 90 },
  ],
  edges: [
    { id: 'ab', from: 'sw-a', to: 'sw-b', kind: 'net:link', fromSide: 'left', toSide: 'top', route: [[245, 102]], text: '10 Gb/s' },
    { id: 'ac', from: 'sw-a', to: 'sw-c', kind: 'net:link', fromSide: 'right', toSide: 'top', route: [[955, 102]], text: '10 Gb/s' },
    { id: 'bc', from: 'sw-b', to: 'sw-c', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: '1 Gb/s' },
    { id: 'pcb', from: 'pc', to: 'sw-b', kind: 'net:link', fromSide: 'bottom', toSide: 'left', route: [[80, 472]] },
  ],
  steps: [
    {
      id: 'redundancy', title: 'Redundant links make a loop',
      caption: 'Three switches cabled in a triangle give every switch two paths, so one failed link doesn’t cut anyone off. But Ethernet has no time-to-live: a frame that goes round a loop never dies.',
      actions: [{ do: 'highlight', target: ['ab', 'ac', 'bc'], colour: 'amber' }],
    },
    {
      id: 'storm', title: 'Without STP: a broadcast storm',
      caption: 'The PC sends one broadcast. Access B floods it to A and C, they flood it on to each other, and copies circle in both directions for ever, multiplying at each switch. Within seconds the links are full and MAC tables flap.',
      actions: [
        { do: 'packet', edge: 'pcb', label: 'broadcast', colour: 'amber' },
        { do: 'packet', edge: 'ab', label: 'copy', colour: 'rose', reverse: true, count: 3, at: 800 },
        { do: 'packet', edge: 'bc', label: 'copy', colour: 'rose', count: 3, at: 800 },
        { do: 'packet', edge: 'ac', label: 'copy', colour: 'rose', count: 3, at: 1600 },
        { do: 'badge', target: 'sw-b', text: 'links at 100%', tone: 'fail', at: 2200 },
      ],
    },
    {
      id: 'bpdu', title: 'Switches swap BPDUs',
      caption: 'With Spanning Tree on, each switch sends BPDUs every two seconds, carrying its bridge ID: a priority, 32768 by default, then its MAC address. Each starts by claiming to be the root.',
      actions: [{ do: 'packet', edge: 'ab', label: 'BPDU', colour: 'violet' }, { do: 'packet', edge: 'ac', label: 'BPDU', colour: 'violet' }, { do: 'packet', edge: 'bc', label: 'BPDU', colour: 'violet' }],
    },
    {
      id: 'root', title: 'Lowest bridge ID becomes root',
      caption: 'Core A was given priority 4096 on purpose, so it has the lowest bridge ID and wins. Set the root by hand on your core switch; otherwise the oldest switch, with the lowest MAC, may win by accident.',
      actions: [{ do: 'badge', target: 'sw-a', text: 'root bridge', tone: 'ok', sticky: true }, { do: 'highlight', target: 'sw-a', colour: 'lime' }],
    },
    {
      id: 'root-ports', title: 'Each switch picks its best path to the root',
      caption: 'B and C each choose a root port: the port with the lowest total path cost to the root. For both, that’s their direct 10 Gb/s uplink to Core A. Every port on the root bridge is designated and forwards.',
      actions: [{ do: 'badge', target: 'sw-b', text: 'root port → A', tone: 'ok', sticky: true }, { do: 'badge', target: 'sw-c', text: 'root port → A', tone: 'ok', sticky: true }],
    },
    {
      id: 'block', title: 'One port is blocked',
      caption: 'On the B–C link one end must be designated and the other blocks. The tie is broken on bridge ID, so C’s port blocks. It still listens for BPDUs but forwards no data, and the loop is gone.',
      actions: [{ do: 'label', edge: 'bc', text: 'blocked at C', pos: 0.85 }, { do: 'highlight', target: 'bc', colour: 'rose' }, { do: 'packet', edge: 'pcb', label: 'broadcast', at: 600 }, { do: 'packet', edge: 'ab', label: 'once', reverse: true, at: 1300 }, { do: 'packet', edge: 'ac', label: 'once', at: 2100 }],
    },
    {
      id: 'failure', title: 'A link fails, the blocked port opens',
      caption: 'If the A–C link fails, C stops hearing BPDUs through it and makes its blocked port toward B its new root port. Classic STP takes 30 to 50 seconds to move it to forwarding; Rapid STP (802.1w) takes about a second.',
      actions: [{ do: 'highlight', target: 'ac', colour: 'rose' }, { do: 'label', edge: 'ac', text: 'failed', pos: 0.5 }, { do: 'highlight', target: 'bc', colour: 'lime', at: 1200 }, { do: 'packet', edge: 'bc', label: 'now forwarding', colour: 'lime', at: 1500 }],
    },
    {
      id: 'edge', title: 'Protect the edge',
      caption: 'Mark PC ports as edge ports (PortFast) so they forward at once, and turn on BPDU guard so a port shuts down if someone plugs in a switch. Run Rapid STP everywhere and set root priorities deliberately.',
      actions: [{ do: 'highlight', target: ['pc', 'pcb'], colour: 'cyan' }, { do: 'badge', target: 'pc', text: 'edge + BPDU guard', tone: 'ok' }],
    },
  ],
  related: { tools: [], walkthroughs: ['vlan-8021q-trunking', 'arp-mac-learning'] },
}
