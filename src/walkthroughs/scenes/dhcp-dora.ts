import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * DHCPv4 (RFC 2131) with a relay agent (RFC 3046 context; Cisco "ip helper-address"). Client uses UDP 68,
 * server UDP 67. DISCOVER and REQUEST are broadcast from 0.0.0.0. The relay sets giaddr so the server picks
 * the right scope. Renewal at T1 (50% of the lease) unicast, rebinding at T2 (87.5%) broadcast. Windows
 * Server DHCP default lease is 8 days. No answer: Windows self-assigns 169.254.x.x (APIPA).
 */
export const dhcpDora: Scene = {
  slug: 'dhcp-dora',
  title: 'DHCP DORA',
  summary: 'How a device gets an IP address: Discover, Offer, Request and Acknowledge, how a relay carries them across routers, and how leases renew.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 580 },
  nodes: lifelines([{ id: 'client', label: 'PC01 (no address yet)' }, { id: 'relay', label: 'Router: DHCP relay 192.0.2.1' }, { id: 'server', label: 'DHCP server 198.51.100.5' }], 1200, { w: 230 }),
  edges: messages([
    ['discover', 'client', 'relay', 'DISCOVER (broadcast)'],
    ['discover-fwd', 'relay', 'server', 'DISCOVER, giaddr=192.0.2.1'],
    ['offer', 'server', 'relay', 'OFFER 192.0.2.57', true],
    ['offer-fwd', 'relay', 'client', 'OFFER 192.0.2.57', true],
    ['request', 'client', 'relay', 'REQUEST 192.0.2.57 (broadcast)'],
    ['request-fwd', 'relay', 'server', 'REQUEST'],
    ['ack', 'server', 'relay', 'ACK: lease 8 days', true],
    ['ack-fwd', 'relay', 'client', 'ACK', true],
  ], { y0: 130, step: 52 }),
  steps: [
    {
      id: 'no-address', title: 'A device with no address',
      caption: 'PC01 has just connected and has no IP address, gateway or DNS server. It doesn’t know where a DHCP server is either, so it has to start by shouting to everyone on its local network.',
      actions: [{ do: 'highlight', target: 'client' }, { do: 'badge', target: 'client', text: '0.0.0.0', tone: 'warn', sticky: true }],
    },
    {
      id: 'discover', title: 'D: Discover',
      caption: 'PC01 broadcasts a DHCPDISCOVER from 0.0.0.0 to 255.255.255.255, UDP port 68 to 67, including its MAC address. Every device on the subnet hears it, but only a DHCP server or relay will act on it.',
      actions: [{ do: 'draw', edge: 'discover' }, { do: 'packet', edge: 'discover', label: 'broadcast', at: 300 }],
    },
    {
      id: 'relay', title: 'The relay carries it across',
      caption: 'Routers don’t forward broadcasts, and the server sits on another subnet. The router’s DHCP relay (ip helper) forwards the request as unicast and adds giaddr, its own address on PC01’s subnet, so the server knows which scope to use.',
      actions: [{ do: 'draw', edge: 'discover-fwd' }, { do: 'packet', edge: 'discover-fwd', label: 'unicast + giaddr', colour: 'violet', at: 300 }],
    },
    {
      id: 'offer', title: 'O: Offer',
      caption: 'The server picks a free address from the 192.0.2.0/24 scope and offers it with the subnet mask, default gateway, DNS servers and lease time. Many servers first ping the address to check nobody is already using it.',
      actions: [
        { do: 'draw', edge: 'offer' }, { do: 'packet', edge: 'offer', label: 'OFFER', colour: 'amber', at: 300 },
        { do: 'draw', edge: 'offer-fwd', at: 1400 }, { do: 'packet', edge: 'offer-fwd', label: 'OFFER', colour: 'amber', at: 1700 },
      ],
    },
    {
      id: 'request', title: 'R: Request',
      caption: 'PC01 replies with a DHCPREQUEST for that address, still as a broadcast. Naming the chosen server in the request tells any other DHCP server that made an offer to take it back.',
      actions: [
        { do: 'draw', edge: 'request' }, { do: 'packet', edge: 'request', label: 'REQUEST', at: 300 },
        { do: 'draw', edge: 'request-fwd', at: 1400 }, { do: 'packet', edge: 'request-fwd', label: 'REQUEST', at: 1700 },
      ],
    },
    {
      id: 'ack', title: 'A: Acknowledge',
      caption: 'The server confirms with a DHCPACK and records the lease against PC01’s MAC address. PC01 configures the address, often checks with ARP that no one else has it, and can now talk on the network.',
      actions: [
        { do: 'draw', edge: 'ack' }, { do: 'packet', edge: 'ack', label: 'ACK', colour: 'lime', at: 300 },
        { do: 'draw', edge: 'ack-fwd', at: 1400 }, { do: 'packet', edge: 'ack-fwd', label: 'ACK', colour: 'lime', at: 1700 },
        { do: 'badge', target: 'client', text: '192.0.2.57/24', tone: 'ok', sticky: true, at: 2800 },
      ],
    },
    {
      id: 'renew', title: 'Renewing the lease',
      caption: 'Leases expire. Halfway through, PC01 asks the same server directly to renew. If that fails, at 87.5% of the lease it broadcasts to any server. Only if the lease runs out does it lose the address.',
      actions: [{ do: 'packet', edge: 'request', label: 'renew at 50%', colour: 'cyan' }, { do: 'packet', edge: 'ack-fwd', label: 'ACK', colour: 'lime', reverse: false, at: 1300 }],
    },
    {
      id: 'troubleshoot', title: 'When it goes wrong',
      caption: 'A Windows PC with a 169.254.x.x address got no answer at all. Check the relay is set on the router for that VLAN, the server is reachable on UDP 67 and the scope still has free addresses.',
      actions: [{ do: 'highlight', target: ['relay', 'server'], colour: 'amber' }, { do: 'badge', target: 'client', text: '169.254.x.x = no reply', tone: 'fail' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], articles: ['common-tcp-udp-ports-sysadmins'], walkthroughs: ['dns-resolution', 'nat-port-forwarding'] },
}
