import type { Scene } from '../types'

/**
 * Typing https://www.contoso.com: URL parsing and HSTS, DNS resolution, TCP (or QUIC for HTTP/3) and a TLS 1.3
 * handshake, an HTTP request to a CDN edge, cache miss to origin, server-side rendering with a database query,
 * the response, then parsing, sub-resource fetches and rendering. RFC 5737 addresses.
 */
export const whatHappensWhenYouTypeAUrl: Scene = {
  slug: 'what-happens-when-you-type-a-url',
  title: 'What happens when you type a URL',
  summary: 'The classic interview question, step by step: from pressing Enter to a rendered page, through DNS, TCP, TLS, HTTP, a CDN, the server and the browser’s rendering engine.',
  category: 'developer',
  notation: 'network',
  canvas: { w: 1200, h: 560 },
  nodes: [
    { id: 'browser', kind: 'net:client', label: 'Browser', x: 40, y: 270, w: 140, h: 104 },
    { id: 'dns', kind: 'net:dns', label: 'DNS resolver', x: 330, y: 60, w: 170, h: 104 },
    { id: 'cdn', kind: 'net:server', label: 'CDN edge', sublabel: '203.0.113.10', x: 480, y: 270, w: 170, h: 104 },
    { id: 'web', kind: 'net:server', label: 'Web server', sublabel: 'origin', x: 780, y: 270, w: 170, h: 104 },
    { id: 'db', kind: 'net:database', label: 'Database', x: 1040, y: 270, w: 140, h: 104 },
  ],
  edges: [
    { id: 'lookup', from: 'browser', to: 'dns', kind: 'net:flow', fromSide: 'top', toSide: 'left', route: [[110, 112]] },
    { id: 'conn', from: 'browser', to: 'cdn', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'origin', from: 'cdn', to: 'web', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'query', from: 'web', to: 'db', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    {
      id: 'enter', title: 'You press Enter',
      caption: 'You type www.contoso.com and press Enter. The browser works out it’s a URL, not a search, adds https:// (HSTS may force HTTPS) and checks whether it already has a fresh copy in its cache.',
      actions: [{ do: 'highlight', target: 'browser', pulse: true }],
    },
    {
      id: 'dns', title: 'Find the address: DNS',
      caption: 'The browser needs an IP address. It checks its own and the operating system’s DNS caches, then asks the resolver, which may walk the DNS hierarchy. The answer: 203.0.113.10, a CDN edge server nearby.',
      actions: [{ do: 'packet', edge: 'lookup', label: 'www.contoso.com?' }, { do: 'packet', edge: 'lookup', label: '203.0.113.10', reverse: true, colour: 'lime', at: 1300 }],
    },
    {
      id: 'connect', title: 'Open a connection: TCP',
      caption: 'The browser opens a TCP connection to port 443 with the SYN, SYN-ACK, ACK handshake. With HTTP/3 it uses QUIC over UDP instead, which combines this step with the next.',
      actions: [{ do: 'packet', edge: 'conn', label: 'SYN' }, { do: 'packet', edge: 'conn', label: 'SYN-ACK', reverse: true, at: 900 }, { do: 'packet', edge: 'conn', label: 'ACK', at: 1800 }],
    },
    {
      id: 'tls', title: 'Secure it: TLS',
      caption: 'A TLS 1.3 handshake agrees encryption keys and proves the server’s identity with a certificate for www.contoso.com that chains to a trusted root. Now everything is encrypted.',
      actions: [{ do: 'packet', edge: 'conn', label: 'ClientHello' }, { do: 'packet', edge: 'conn', label: 'ServerHello + cert', reverse: true, locked: true, at: 900 }, { do: 'badge', target: 'browser', text: 'Padlock', tone: 'ok', sticky: true, at: 2000 }],
    },
    {
      id: 'request', title: 'Ask for the page: HTTP',
      caption: 'The browser sends GET / with headers such as cookies and accepted formats, usually over HTTP/2 or HTTP/3. The CDN edge doesn’t have this page cached, so it forwards the request to the origin.',
      actions: [{ do: 'packet', edge: 'conn', label: 'GET /', locked: true }, { do: 'badge', target: 'cdn', text: 'MISS', tone: 'warn', at: 1100 }, { do: 'packet', edge: 'origin', label: 'GET /', at: 1200 }],
    },
    {
      id: 'server', title: 'The server builds the response',
      caption: 'The web server routes the request to application code, which queries the database for content, renders HTML, and returns it with a status code (200 OK) and caching headers.',
      actions: [{ do: 'packet', edge: 'query', label: 'SELECT' }, { do: 'packet', edge: 'query', label: 'rows', reverse: true, colour: 'lime', at: 1000 }, { do: 'packet', edge: 'origin', label: '200 OK + HTML', reverse: true, colour: 'lime', at: 2000 }],
    },
    {
      id: 'response', title: 'Back to the browser',
      caption: 'The edge passes the HTML back to the browser, caching it if the headers allow. Total so far: often a couple of hundred milliseconds, much of it waiting on round trips.',
      actions: [{ do: 'packet', edge: 'conn', label: 'HTML', reverse: true, colour: 'lime', locked: true }],
    },
    {
      id: 'render', title: 'Parse, fetch more, render',
      caption: 'The browser parses the HTML into a DOM and finds CSS, JavaScript and images to fetch, reusing the same connection. It builds the layout, paints pixels and runs the scripts. A typical page makes dozens of requests.',
      actions: [{ do: 'packet', edge: 'conn', label: 'CSS, JS, images', count: 4 }, { do: 'packet', edge: 'conn', label: 'cached at edge', reverse: true, colour: 'lime', count: 4, at: 1400 }, { do: 'badge', target: 'browser', text: 'Page rendered', tone: 'ok', sticky: true, at: 3000 }],
    },
  ],
  related: { tools: ['dns-record-generator', 'tls-config-generator'], articles: ['dns-records-explained', 'latency-and-tcp-throughput'], walkthroughs: ['dns-resolution', 'tcp-handshake', 'tls-13-handshake', 'cdn-cache-hit-miss'] },
}
