import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * QUIC (RFC 9000) runs over UDP and builds in TLS 1.3 (RFC 9001), so the transport and crypto handshakes share one
 * round trip; HTTP/3 (RFC 9114) maps HTTP onto independent QUIC streams. TCP + TLS 1.3 needs a TCP round trip and a
 * TLS round trip before the first request, and HTTP/2's streams share one TCP byte stream, so one lost segment
 * stalls them all. Clients discover HTTP/3 from Alt-Svc or the HTTPS DNS record and fall back to TCP when UDP 443
 * is blocked. 0-RTT data can be replayed, so it suits only safe requests. Connection IDs allow migration between
 * networks. Hostname fictional.
 */
export const quicHttp3: Scene = {
  slug: 'quic-http3',
  title: 'QUIC and HTTP/3 compared with TCP and TLS',
  summary: 'Why HTTP/3 runs on QUIC over UDP: fewer round trips before the first request, no head-of-line blocking between streams, 0-RTT resumption, connection migration, and what it means for firewalls.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 640 },
  nodes: lifelines([{ id: 'browser', label: 'Browser' }, { id: 'server', label: 'www.contoso.com' }], 1200, { w: 300 }),
  edges: messages([
    ['syn', 'browser', 'server', 'TCP SYN'],
    ['synack', 'server', 'browser', 'TCP SYN-ACK', true],
    ['ch', 'browser', 'server', 'ACK + TLS ClientHello'],
    ['sh', 'server', 'browser', 'TLS ServerHello … Finished (+ Alt-Svc: h3)', true],
    ['h2', 'browser', 'server', 'HTTP/2 GET: first request after 2 round trips'],
    ['qi', 'browser', 'server', 'QUIC Initial: ClientHello (UDP 443)'],
    ['qh', 'server', 'browser', 'QUIC Initial + Handshake: ServerHello … Finished', true],
    ['qget', 'browser', 'server', 'HTTP/3 GET on streams 0, 4, 8: after 1 round trip'],
    ['qresp', 'server', 'browser', 'Responses on separate streams', true],
  ], { y0: 120, step: 54 }),
  steps: [
    {
      id: 'tcp', title: 'TCP and TLS: two round trips',
      caption: 'With HTTP/2, the browser first opens a TCP connection (SYN, SYN-ACK), then runs the TLS 1.3 handshake. Only after two round trips can it send the first request. On a 100 ms mobile link, that’s 200 ms before anything useful happens.',
      actions: [{ do: 'draw', edge: 'syn' }, { do: 'packet', edge: 'syn', label: 'SYN' }, { do: 'draw', edge: 'synack', at: 700 }, { do: 'packet', edge: 'synack', label: 'SYN-ACK', colour: 'violet', at: 700 }, { do: 'draw', edge: 'ch', at: 1400 }, { do: 'packet', edge: 'ch', label: 'ClientHello', at: 1400 }, { do: 'draw', edge: 'sh', at: 2100 }, { do: 'packet', edge: 'sh', label: 'Finished', colour: 'violet', at: 2100 }, { do: 'draw', edge: 'h2', at: 2800 }, { do: 'packet', edge: 'h2', label: 'GET', at: 2800, locked: true }],
    },
    {
      id: 'hol', title: 'Head-of-line blocking',
      caption: 'HTTP/2 runs many requests as streams over one TCP connection. TCP delivers bytes strictly in order, so if one packet is lost, every stream waits for its retransmission, even streams whose data already arrived.',
      actions: [{ do: 'packet', edge: 'h2', label: 'lost packet', colour: 'rose' }, { do: 'badge', target: 'browser', text: 'all streams waiting', tone: 'warn', at: 800 }],
    },
    {
      id: 'discover', title: 'Finding out HTTP/3 is available',
      caption: 'The server advertises HTTP/3 in an Alt-Svc header, or in an HTTPS record in DNS. Next time, the browser tries QUIC on UDP 443, and usually races it against a TCP connection in case UDP is blocked.',
      actions: [{ do: 'highlight', target: 'server', colour: 'violet' }, { do: 'badge', target: 'browser', text: 'Alt-Svc: h3=":443"', tone: 'ok' }],
    },
    {
      id: 'quic', title: 'QUIC: one round trip',
      caption: 'QUIC runs over UDP and carries the TLS 1.3 handshake inside its own first packets, so connection set-up and encryption happen together. The browser can send its request after one round trip instead of two.',
      actions: [{ do: 'draw', edge: 'qi' }, { do: 'packet', edge: 'qi', label: 'Initial' }, { do: 'draw', edge: 'qh', at: 900 }, { do: 'packet', edge: 'qh', label: 'Handshake', colour: 'lime', at: 900 }, { do: 'draw', edge: 'qget', at: 1800 }, { do: 'packet', edge: 'qget', label: 'GET', at: 1800, locked: true }],
    },
    {
      id: 'streams', title: 'Independent streams',
      caption: 'QUIC knows about streams itself, so a lost packet only holds up the stream it belonged to. The other responses carry on. On lossy Wi-Fi and mobile networks this is where HTTP/3 gains most.',
      actions: [{ do: 'draw', edge: 'qresp' }, { do: 'packet', edge: 'qresp', label: 'stream 0', colour: 'lime', locked: true }, { do: 'packet', edge: 'qresp', label: 'stream 4', colour: 'cyan', at: 500, locked: true }, { do: 'badge', target: 'browser', text: 'only stream 8 waits', tone: 'ok', at: 1100 }],
    },
    {
      id: 'zero-rtt', title: '0-RTT on return visits',
      caption: 'A browser that has connected before can send a request in its very first packet (0-RTT). An attacker could replay that packet, so servers should accept only safe requests, like a GET with no side effects, as early data.',
      actions: [{ do: 'packet', edge: 'qi', label: 'Initial + 0-RTT GET', colour: 'amber' }, { do: 'badge', target: 'server', text: 'replayable: GET only', tone: 'warn', at: 900 }],
    },
    {
      id: 'migration', title: 'Moving networks without reconnecting',
      caption: 'A TCP connection is tied to its IP addresses and ports, so switching from Wi-Fi to 4G breaks it. QUIC identifies the connection by connection IDs, so it can carry on from the new address after a quick path check.',
      actions: [{ do: 'badge', target: 'browser', text: 'Wi-Fi → 4G, same connection', tone: 'ok' }, { do: 'packet', edge: 'qget', label: 'new path', colour: 'cyan', locked: true }],
    },
    {
      id: 'ops', title: 'What it means for IT',
      caption: 'Firewalls that block UDP 443 push browsers back to HTTP/2: it works, just without the gains. QUIC encrypts nearly all of its headers, so middleboxes see less. In browser dev tools, the Protocol column shows h3 when it’s in use.',
      actions: [{ do: 'highlight', target: ['browser', 'server'], colour: 'lime' }, { do: 'badge', target: 'server', text: 'UDP 443 open?', tone: 'warn' }],
    },
  ],
  related: { tools: ['http-reference', 'tls-config-generator'], walkthroughs: ['tcp-handshake', 'tls-13-handshake', 'dns-resolution'] },
}
