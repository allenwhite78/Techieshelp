import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * WireGuard (wireguard.com/protocol and the whitepaper): Noise_IKpsk2 handshake over UDP, one round trip:
 * Handshake Initiation (148 bytes) and Handshake Response (92 bytes), then transport data with ChaCha20-Poly1305.
 * Peers are configured with each other's public keys; the server does not answer unauthenticated packets.
 * Cryptokey routing: AllowedIPs selects the peer for outgoing packets and is checked against the inner source of
 * incoming ones. The endpoint is updated from the latest authenticated packet (roaming). Timers: REKEY_AFTER_TIME
 * 120 s, REJECT_AFTER_TIME 180 s, REKEY_TIMEOUT 5 s; PersistentKeepalive is off by default, 25 s is the usual value
 * behind NAT. wg-quick's default MTU is 1420. Addresses: 203.0.113.0/24 (RFC 5737) and RFC 1918.
 */
export const wireguardHandshake: Scene = {
  slug: 'wireguard-handshake',
  title: 'WireGuard: the handshake and the tunnel',
  summary: 'How two WireGuard peers set up a tunnel: public keys in the config, a one-round-trip handshake, cryptokey routing with AllowedIPs, roaming, keepalives behind NAT and the two-minute rekey.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 600 },
  nodes: lifelines([{ id: 'laptop', label: 'Laptop peer · tunnel 10.8.0.2' }, { id: 'server', label: 'Server peer · 203.0.113.10:51820' }], 1200, { w: 300 }),
  edges: messages([
    ['init', 'laptop', 'server', 'Handshake Initiation (148 bytes)'],
    ['resp', 'server', 'laptop', 'Handshake Response (92 bytes)', true],
    ['data1', 'laptop', 'server', 'Transport data: ping 10.8.0.1 (encrypted)'],
    ['data2', 'server', 'laptop', 'Transport data: reply', true],
    ['ka', 'laptop', 'server', 'Keepalive (empty, every 25 s if set)'],
    ['rekey', 'laptop', 'server', 'New Handshake Initiation (keys older than 2 min)'],
  ], { y0: 140, step: 64 }),
  steps: [
    {
      id: 'keys', title: 'Keys in the config, not a login',
      caption: 'Each peer has a key pair. You copy the other side’s public key into its [Peer] section, with AllowedIPs (which tunnel addresses belong to that peer) and, on the laptop, the server’s Endpoint. Nothing is sent until there is traffic to send.',
      actions: [{ do: 'badge', target: 'laptop', text: '[Peer] server public key' }, { do: 'badge', target: 'server', text: '[Peer] laptop public key', at: 500 }],
    },
    {
      id: 'silent', title: 'The server stays silent to strangers',
      caption: 'WireGuard doesn’t answer packets it can’t authenticate. A port scan of UDP 51820 gets no reply, so the server is effectively invisible to anyone who doesn’t hold a configured key.',
      actions: [{ do: 'highlight', target: 'server', colour: 'violet' }, { do: 'badge', target: 'server', text: 'no reply to unknown keys', tone: 'ok', at: 400 }],
    },
    {
      id: 'init', title: 'Handshake initiation',
      caption: 'When the laptop first sends to 10.8.0.1, it starts the handshake: a fresh ephemeral key, its own public key encrypted, and a timestamp so an old initiation can’t be replayed. It’s one 148-byte UDP packet.',
      actions: [{ do: 'draw', edge: 'init' }, { do: 'packet', edge: 'init', label: 'Initiation' }],
    },
    {
      id: 'resp', title: 'One round trip and both have keys',
      caption: 'The server checks the laptop’s key is configured, replies with its own ephemeral key, and both derive the same session keys. That’s the whole handshake: one round trip, with no cipher negotiation and no certificates.',
      actions: [{ do: 'draw', edge: 'resp' }, { do: 'packet', edge: 'resp', label: 'Response', colour: 'lime' }, { do: 'badge', target: 'laptop', text: 'session keys ready', tone: 'ok', at: 900 }],
    },
    {
      id: 'routing', title: 'Cryptokey routing',
      caption: 'Outgoing, the destination address picks the peer whose AllowedIPs contain it. Incoming, a decrypted packet is dropped unless its inner source is in that peer’s AllowedIPs. AllowedIPs is both the route and the access rule.',
      actions: [{ do: 'draw', edge: 'data1' }, { do: 'packet', edge: 'data1', label: 'encrypted', locked: true }, { do: 'draw', edge: 'data2', at: 900 }, { do: 'packet', edge: 'data2', label: 'encrypted', colour: 'violet', at: 900, locked: true }],
    },
    {
      id: 'roaming', title: 'Roaming and keepalives',
      caption: 'The server notes the outer address of the latest authenticated packet, so the laptop can move from Wi-Fi to 4G without reconnecting. Behind NAT, PersistentKeepalive = 25 sends an empty packet so the NAT mapping stays open.',
      actions: [{ do: 'draw', edge: 'ka' }, { do: 'packet', edge: 'ka', label: 'keepalive', colour: 'cyan' }, { do: 'badge', target: 'server', text: 'endpoint updated', tone: 'ok', at: 900 }],
    },
    {
      id: 'rekey', title: 'Fresh keys every two minutes',
      caption: 'Session keys are replaced with a new handshake once they are two minutes old, and keys older than three minutes are refused. Old keys are wiped, so recording traffic today doesn’t help decrypt it after a key leaks later.',
      actions: [{ do: 'draw', edge: 'rekey' }, { do: 'packet', edge: 'rekey', label: 'rekey', colour: 'amber' }],
    },
    {
      id: 'troubleshoot', title: 'Reading wg show',
      caption: 'No “latest handshake” means UDP isn’t getting through, or a key or endpoint is wrong. A handshake with no traffic usually means AllowedIPs, routing or firewall rules. Large transfers hanging points to MTU: wg-quick defaults to 1420.',
      actions: [{ do: 'badge', target: 'laptop', text: 'latest handshake: 12 s ago', tone: 'ok' }, { do: 'highlight', target: ['laptop', 'server'], colour: 'lime' }],
    },
  ],
  related: { tools: ['vpn-tunnel-builder', 'mtu-mss-calculator'], walkthroughs: ['nat-traversal-cgnat', 'vpn-vs-ztna', 'tls-13-handshake'] },
}
