import type { Scene } from '../types'

/**
 * Carrier-grade NAT: the ISP translates many customers behind shared public addresses, and numbers the link to the
 * customer router from 100.64.0.0/10 (Shared Address Space, RFC 6598). A port forward on the home router then has no
 * effect from the internet, because the CGNAT holds no mapping for unsolicited inbound traffic. Outbound flows
 * create mappings, which hole punching (STUN, RFC 8489) and coordination servers exploit; endpoint-dependent
 * ("symmetric") mappings defeat it, so traffic falls back to a relay (TURN, RFC 8656, or a vendor relay).
 * Addresses: RFC 1918, RFC 6598 and RFC 5737 documentation ranges.
 */
export const natTraversalCgnat: Scene = {
  slug: 'nat-traversal-cgnat',
  title: 'NAT traversal and why VPNs fail behind CGNAT',
  summary: 'Why port forwarding stops working when your ISP uses carrier-grade NAT, how outbound connections and hole punching get through, when a relay is needed, and the fixes that work.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 560 },
  groups: [
    { id: 'home', kind: 'zone', label: 'Home network', x: 20, y: 220, w: 440, h: 200 },
    { id: 'isp', kind: 'zone', label: 'ISP', x: 480, y: 220, w: 220, h: 200 },
  ],
  nodes: [
    { id: 'nas', kind: 'net:server', label: 'Home NAS', sublabel: '192.168.1.20', x: 40, y: 270, w: 170, h: 104 },
    { id: 'homer', kind: 'net:router', label: 'Home router', sublabel: 'WAN 100.72.14.9', x: 270, y: 270, w: 170, h: 104 },
    { id: 'cgnat', kind: 'net:firewall', label: 'ISP CGNAT', sublabel: 'public 198.51.100.7', x: 505, y: 270, w: 170, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Internet', x: 760, y: 270, w: 170, h: 104 },
    { id: 'phone', kind: 'net:client', label: 'Phone on 4G', sublabel: '203.0.113.88', x: 1000, y: 270, w: 170, h: 104 },
    { id: 'relay', kind: 'net:server', label: 'Coordination / relay', sublabel: 'cloud server', x: 760, y: 50, w: 170, h: 104 },
  ],
  edges: [
    { id: 'e1', from: 'nas', to: 'homer', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e2', from: 'homer', to: 'cgnat', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e3', from: 'cgnat', to: 'internet', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e4', from: 'internet', to: 'phone', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r1', from: 'internet', to: 'relay', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'normal', title: 'Normal NAT and a port forward',
      caption: 'Usually your router holds the public address. A port forward says “send anything arriving on UDP 51820 to the NAS”, so a phone on 4G can connect in. That only works if the router’s WAN address really is public.',
      actions: [{ do: 'highlight', target: ['nas', 'homer'] }, { do: 'badge', target: 'homer', text: 'forward 51820 → NAS', tone: 'ok' }],
    },
    {
      id: 'cgnat', title: 'Carrier-grade NAT adds a second NAT',
      caption: 'Many ISPs, especially on fibre, 4G and 5G home broadband, now share public IPv4 addresses between customers. Your router’s WAN address comes from 100.64.0.0/10, and the ISP’s CGNAT translates it again to a public address shared with others.',
      actions: [{ do: 'highlight', target: 'cgnat', colour: 'amber' }, { do: 'badge', target: 'homer', text: 'WAN in 100.64.0.0/10', tone: 'warn' }],
    },
    {
      id: 'blocked', title: 'Inbound connections hit a wall',
      caption: 'The phone sends to 198.51.100.7:51820. The CGNAT has no idea which of its customers that is for, so it drops the packet. Your port forward never sees it, and there is nothing you can configure at home to change that.',
      actions: [{ do: 'packet', edge: 'e4', label: 'to 198.51.100.7', reverse: true }, { do: 'packet', edge: 'e3', label: 'dropped', colour: 'rose', reverse: true, at: 900 }, { do: 'badge', target: 'cgnat', text: 'no mapping: dropped', tone: 'fail', at: 1600 }],
    },
    {
      id: 'outbound', title: 'Outbound always works',
      caption: 'When the NAS connects out, each NAT creates a mapping for that flow and replies come back through it. That’s why browsing works fine behind CGNAT. Every fix below relies on the home side connecting out first.',
      actions: [{ do: 'packet', edge: 'e1', label: 'out' }, { do: 'packet', edge: 'e2', label: 'out', at: 600 }, { do: 'packet', edge: 'e3', label: 'out', at: 1200 }, { do: 'badge', target: 'cgnat', text: 'mapping created', tone: 'ok', at: 1800 }],
    },
    {
      id: 'punch', title: 'Hole punching',
      caption: 'Tools such as Tailscale have both ends connect out to a coordination server, which tells each side the public address and port the other appeared from. Both then send to each other at once, so each NAT sees an outgoing flow and lets the replies in.',
      actions: [{ do: 'show', target: 'r1' }, { do: 'packet', edge: 'r1', label: 'my address?' }, { do: 'packet', edge: 'e4', label: 'punch', colour: 'lime', at: 1000 }, { do: 'packet', edge: 'e3', label: 'punch', colour: 'lime', reverse: true, at: 1000 }],
    },
    {
      id: 'relay', title: 'When punching fails: relay',
      caption: 'Some NATs give every destination a different outside port (endpoint-dependent or “symmetric” mapping), so the address the server saw is useless to the peer. Then traffic goes through a relay in the cloud: it works, with extra delay.',
      actions: [{ do: 'packet', edge: 'r1', label: 'via relay', colour: 'amber' }, { do: 'badge', target: 'relay', text: 'relayed: slower', tone: 'warn', at: 600 }],
    },
    {
      id: 'fixes', title: 'Fixes that work',
      caption: 'Ask the ISP for a public IPv4 address (sometimes free, sometimes a paid static IP). Use IPv6, which usually has no CGNAT. Or connect out to something reachable: a mesh VPN, Cloudflare Tunnel, or a WireGuard server on a small cloud VM.',
      actions: [{ do: 'highlight', target: ['relay', 'nas'], colour: 'lime' }, { do: 'dim', except: ['nas', 'homer', 'cgnat', 'internet', 'relay', 'e1', 'e2', 'e3', 'r1'] }],
    },
    {
      id: 'check', title: 'How to tell you’re behind CGNAT',
      caption: 'Compare the WAN address on your router with what a “what is my IP” site shows. If they differ, or the WAN address starts 100.64 to 100.127, you’re behind CGNAT. A traceroute often shows the extra hop just after your router.',
      actions: [{ do: 'badge', target: 'homer', text: 'WAN ≠ public IP?', tone: 'warn' }, { do: 'highlight', target: ['homer', 'cgnat'], colour: 'amber' }],
    },
  ],
  related: { tools: ['vpn-tunnel-builder', 'cidr-subnet-planner'], walkthroughs: ['nat-port-forwarding', 'wireguard-handshake', 'vpn-vs-ztna'] },
}
