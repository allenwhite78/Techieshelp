import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * TCP connection setup and teardown (RFC 9293). Initial sequence numbers are random; SYN and FIN each
 * consume one sequence number. Active closer enters TIME_WAIT for 2×MSL. A SYN to a closed port gets RST;
 * a firewall that drops the SYN causes retransmissions and a timeout. Numbers are illustrative.
 */
export const tcpHandshake: Scene = {
  slug: 'tcp-handshake',
  title: 'TCP three-way handshake and teardown',
  summary: 'How TCP opens a reliable connection with SYN, SYN-ACK and ACK, how data is acknowledged, and how FIN and TIME_WAIT close it cleanly.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 620 },
  nodes: lifelines([{ id: 'client', label: 'Client 198.51.100.20:51544' }, { id: 'server', label: 'Server 203.0.113.10:443' }], 1200, { w: 240 }),
  edges: messages([
    ['syn', 'client', 'server', 'SYN  seq=1000'],
    ['synack', 'server', 'client', 'SYN-ACK  seq=5000 ack=1001'],
    ['ack', 'client', 'server', 'ACK  ack=5001'],
    ['data', 'client', 'server', 'data: 500 bytes  seq=1001'],
    ['data-ack', 'server', 'client', 'ACK  ack=1501'],
    ['fin1', 'client', 'server', 'FIN  seq=1501'],
    ['fin1-ack', 'server', 'client', 'ACK  ack=1502'],
    ['fin2', 'server', 'client', 'FIN  seq=5001'],
    ['fin2-ack', 'client', 'server', 'ACK  ack=5002'],
  ], { y0: 125, step: 52 }),
  steps: [
    {
      id: 'listen', title: 'A server listening on a port',
      caption: 'The web server is listening on TCP port 443. The client picks a random high source port. Before any data moves, both sides must agree starting sequence numbers so every byte can be tracked and acknowledged.',
      actions: [{ do: 'badge', target: 'server', text: 'LISTEN', tone: 'ok', sticky: true }, { do: 'highlight', target: ['client', 'server'] }],
    },
    {
      id: 'syn', title: 'SYN',
      caption: 'The client sends a SYN with a random initial sequence number (here 1000) and options such as maximum segment size and window scaling. Random numbers make it hard for an attacker to inject fake packets.',
      actions: [{ do: 'draw', edge: 'syn' }, { do: 'packet', edge: 'syn', label: 'SYN', at: 300 }, { do: 'badge', target: 'client', text: 'SYN-SENT', tone: 'ok', sticky: true, at: 300 }],
    },
    {
      id: 'synack', title: 'SYN-ACK',
      caption: 'The server answers with its own SYN and random sequence number (5000), and acknowledges the client’s with ack=1001, the next byte it expects. A SYN counts as one byte of sequence space.',
      actions: [{ do: 'draw', edge: 'synack' }, { do: 'packet', edge: 'synack', label: 'SYN-ACK', at: 300 }, { do: 'badge', target: 'server', text: 'SYN-RECEIVED', tone: 'ok', sticky: true, at: 300 }],
    },
    {
      id: 'ack', title: 'ACK: established',
      caption: 'The client acknowledges the server’s SYN with ack=5001. Both sides now know the other can send and receive, and the connection is ESTABLISHED. That took one and a half round trips before any data.',
      actions: [
        { do: 'draw', edge: 'ack' }, { do: 'packet', edge: 'ack', label: 'ACK', at: 300 },
        { do: 'badge', target: 'client', text: 'ESTABLISHED', tone: 'ok', sticky: true, at: 300 }, { do: 'badge', target: 'server', text: 'ESTABLISHED', tone: 'ok', sticky: true, at: 1700 },
      ],
    },
    {
      id: 'data', title: 'Data and acknowledgements',
      caption: 'The client sends 500 bytes starting at 1001. The server acknowledges with ack=1501: everything up to 1500 arrived. If no ACK comes back in time, the sender retransmits. That is what makes TCP reliable.',
      actions: [
        { do: 'draw', edge: 'data' }, { do: 'packet', edge: 'data', label: '500 bytes', colour: 'lime', at: 300 },
        { do: 'draw', edge: 'data-ack', at: 1400 }, { do: 'packet', edge: 'data-ack', label: 'ACK 1501', at: 1700 },
      ],
    },
    {
      id: 'fin1', title: 'FIN: the client is done sending',
      caption: 'Closing takes four messages because each direction closes on its own. The client sends FIN and the server acknowledges it. The server can still send data until it is ready to close its side too.',
      actions: [
        { do: 'draw', edge: 'fin1' }, { do: 'packet', edge: 'fin1', label: 'FIN', colour: 'amber', at: 300 }, { do: 'badge', target: 'client', text: 'FIN-WAIT', tone: 'warn', sticky: true, at: 300 },
        { do: 'draw', edge: 'fin1-ack', at: 1400 }, { do: 'packet', edge: 'fin1-ack', label: 'ACK', at: 1700 }, { do: 'badge', target: 'server', text: 'CLOSE-WAIT', tone: 'warn', sticky: true, at: 1700 },
      ],
    },
    {
      id: 'fin2', title: 'FIN from the server, then TIME_WAIT',
      caption: 'The server sends its own FIN and the client acknowledges it. The client then waits in TIME_WAIT for twice the maximum segment lifetime, so stray old packets can’t be mistaken for a new connection on the same ports.',
      actions: [
        { do: 'draw', edge: 'fin2' }, { do: 'packet', edge: 'fin2', label: 'FIN', colour: 'amber', at: 300 }, { do: 'badge', target: 'server', text: 'LAST-ACK', tone: 'warn', sticky: true, at: 300 },
        { do: 'draw', edge: 'fin2-ack', at: 1400 }, { do: 'packet', edge: 'fin2-ack', label: 'ACK', at: 1700 },
        { do: 'badge', target: 'client', text: 'TIME_WAIT', tone: 'warn', sticky: true, at: 1700 }, { do: 'badge', target: 'server', text: 'CLOSED', tone: 'ok', sticky: true, at: 2600 },
      ],
    },
    {
      id: 'failures', title: 'Reading failed connections',
      caption: 'A SYN to a closed port gets an immediate RST, so you see “connection refused”. If a firewall silently drops the SYN, the client retries with growing gaps and finally times out. A capture of the SYN tells you which.',
      actions: [{ do: 'packet', edge: 'syn', label: 'SYN', colour: 'rose' }, { do: 'packet', edge: 'synack', label: 'RST', colour: 'rose', at: 1300 }, { do: 'badge', target: 'client', text: 'Refused or timed out', tone: 'fail', at: 2400 }],
    },
  ],
  related: { tools: ['port-lookup', 'packet-capture-filter-builder', 'latency-throughput-calculator', 'mtu-mss-calculator'], articles: ['common-tcp-udp-ports-sysadmins', 'tcpdump-and-wireshark-filters', 'latency-and-tcp-throughput'], walkthroughs: ['tls-13-handshake', 'what-happens-when-you-type-a-url'] },
}
