import type { Scene } from '../types'

/**
 * Recursive vs iterative DNS resolution (RFC 1034/1035). The stub resolver sends one recursive query (RD set);
 * the recursive resolver walks root → TLD → authoritative with iterative queries, following referrals
 * (NS records plus glue). Answers and referrals are cached for their TTL; NXDOMAIN is cached negatively
 * (RFC 2308, SOA minimum). Addresses are from RFC 5737 documentation ranges.
 */
export const dnsResolution: Scene = {
  slug: 'dns-resolution',
  title: 'DNS resolution: recursive vs iterative, caching and TTL',
  summary: 'What happens when a computer looks up a name: one recursive question to a resolver, which then walks the root, top-level domain and authoritative servers, and caches every answer for its TTL.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'client', kind: 'net:client', label: 'PC01', sublabel: 'stub resolver', x: 40, y: 270, w: 160, h: 104 },
    { id: 'resolver', kind: 'net:dns', label: 'Recursive resolver', sublabel: '192.0.2.53', x: 400, y: 270, w: 170, h: 104 },
    { id: 'root', kind: 'net:dns', label: 'Root server', sublabel: 'root zone (.)', x: 920, y: 40, w: 200, h: 104 },
    { id: 'tld', kind: 'net:dns', label: '.com TLD server', x: 920, y: 270, w: 200, h: 104 },
    { id: 'auth', kind: 'net:dns', label: 'Authoritative server', sublabel: 'contoso.com', x: 920, y: 500, w: 200, h: 104 },
  ],
  edges: [
    { id: 'q', from: 'client', to: 'resolver', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: -14, route: 'straight', hidden: true },
    { id: 'a', from: 'resolver', to: 'client', kind: 'net:flow', fromSide: 'left', toSide: 'right', offset: 14, route: 'straight', hidden: true },
    { id: 'q-root', from: 'resolver', to: 'root', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [-36, -12], route: 'straight', hidden: true },
    { id: 'r-root', from: 'root', to: 'resolver', kind: 'net:flow', fromSide: 'left', toSide: 'right', offset: [12, -18], route: 'straight', hidden: true },
    { id: 'q-tld', from: 'resolver', to: 'tld', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: -6, route: 'straight', hidden: true },
    { id: 'r-tld', from: 'tld', to: 'resolver', kind: 'net:flow', fromSide: 'left', toSide: 'right', offset: 6, route: 'straight', hidden: true },
    { id: 'q-auth', from: 'resolver', to: 'auth', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [18, -12], route: 'straight', hidden: true },
    { id: 'r-auth', from: 'auth', to: 'resolver', kind: 'net:flow', fromSide: 'left', toSide: 'right', offset: [12, 36], route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'ask', title: 'One recursive question',
      caption: 'Alex browses to www.contoso.com. PC01 checks its own cache first, then its stub resolver sends one query to the configured DNS server with “recursion desired” set: please find the full answer for me.',
      actions: [{ do: 'draw', edge: 'q' }, { do: 'packet', edge: 'q', label: 'A www.contoso.com?', at: 400 }, { do: 'highlight', target: 'resolver', at: 1800 }],
    },
    {
      id: 'root', title: 'Ask a root server',
      caption: 'The resolver’s cache is empty, so it starts at the top. A root server doesn’t know the answer, but it does know who runs .com, so it replies with a referral: the .com name servers and their addresses.',
      actions: [
        { do: 'draw', edge: 'q-root' }, { do: 'packet', edge: 'q-root', label: 'www.contoso.com?', at: 300 },
        { do: 'draw', edge: 'r-root', at: 1500 }, { do: 'packet', edge: 'r-root', label: 'referral: .com NS', colour: 'amber', at: 1800 },
      ],
    },
    {
      id: 'tld', title: 'Ask the .com servers',
      caption: 'The resolver asks a .com server the same question. It doesn’t know the address either, but returns another referral: the name servers that are authoritative for contoso.com.',
      actions: [
        { do: 'draw', edge: 'q-tld' }, { do: 'packet', edge: 'q-tld', label: 'www.contoso.com?', at: 300 },
        { do: 'draw', edge: 'r-tld', at: 1500 }, { do: 'packet', edge: 'r-tld', label: 'referral: contoso.com NS', colour: 'amber', at: 1800 },
      ],
    },
    {
      id: 'auth', title: 'The authoritative answer',
      caption: 'The contoso.com server holds the zone, so it answers with authority: www.contoso.com is 203.0.113.10, with a TTL of 3,600 seconds. These step-by-step queries from the resolver are called iterative resolution.',
      actions: [
        { do: 'draw', edge: 'q-auth' }, { do: 'packet', edge: 'q-auth', label: 'www.contoso.com?', at: 300 },
        { do: 'draw', edge: 'r-auth', at: 1500 }, { do: 'packet', edge: 'r-auth', label: 'A 203.0.113.10, TTL 3600', colour: 'lime', at: 1800 },
        { do: 'badge', target: 'auth', text: 'Authoritative', tone: 'ok', at: 1500 },
      ],
    },
    {
      id: 'reply', title: 'Cache it and reply',
      caption: 'The resolver stores the answer and both referrals, each for its own TTL, and returns the address to PC01, which caches it too. The browser can now open a connection to 203.0.113.10.',
      actions: [{ do: 'badge', target: 'resolver', text: 'Cached for 3600 s', tone: 'ok', sticky: true }, { do: 'draw', edge: 'a', at: 400 }, { do: 'packet', edge: 'a', label: '203.0.113.10', colour: 'lime', at: 700 }],
    },
    {
      id: 'cached', title: 'The next lookup comes from cache',
      caption: 'When another PC asks for the same name a few minutes later, the resolver answers straight from its cache with the remaining TTL. No root, TLD or authoritative server is contacted, which is why DNS scales.',
      actions: [
        { do: 'packet', edge: 'q', label: 'A www.contoso.com?' }, { do: 'packet', edge: 'a', label: 'cached: TTL 3412', colour: 'lime', at: 1300 },
        { do: 'dim', except: ['client', 'resolver', 'q', 'a'] },
      ],
    },
    {
      id: 'ttl', title: 'TTL decides how fast changes spread',
      caption: 'Caches keep an answer until its TTL runs out, so a changed record can take up to the old TTL to reach everyone. Lower the TTL a day before a planned move. Failed lookups (NXDOMAIN) are cached for a while too.',
      actions: [{ do: 'highlight', target: ['resolver', 'auth'], colour: 'amber' }, { do: 'badge', target: 'auth', text: 'Lower TTL before changes', tone: 'warn' }],
    },
    {
      id: 'secure', title: 'Making it trustworthy and private',
      caption: 'Plain DNS isn’t encrypted or authenticated. DNSSEC lets the resolver check that answers were signed by the zone owner, and DNS over HTTPS or TLS hides the client’s queries from anyone watching the network.',
      actions: [{ do: 'packet', edge: 'q', label: 'DoH / DoT', colour: 'violet', locked: true }, { do: 'packet', edge: 'r-auth', label: 'DNSSEC signed', colour: 'violet', at: 600 }],
    },
  ],
  related: { tools: ['dns-record-generator', 'dns-lookup', 'dns-propagation-checker', 'reverse-dns-checker'], articles: ['dns-records-explained'], walkthroughs: ['what-happens-when-you-type-a-url', 'private-endpoint-dns'] },
}
