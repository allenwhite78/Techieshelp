import type { Scene } from '../types'

/**
 * eBGP path-vector propagation with Gao-Rexford export rules and a type-1 route leak (RFC 7908): a
 * multihomed customer re-advertises a provider-learned route to another provider, which prefers customer
 * routes (higher local preference) over peer routes. Mitigations: customer prefix filters, max-prefix,
 * BGP roles and Only-to-Customer (RFC 9234), ASPA. RPKI ROV checks origin only, so it doesn't stop leaks.
 * Documentation ASNs (RFC 5398) and prefix (RFC 5737).
 */
export const bgpRoutePropagation: Scene = {
  slug: 'bgp-route-propagation',
  title: 'BGP route propagation and a route leak',
  summary: 'How a network announces its addresses to the internet with BGP, how business relationships decide where routes go, and how one misconfigured customer can pull traffic the wrong way.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'origin', kind: 'net:router', label: 'Contoso AS64500', sublabel: '203.0.113.0/24', x: 40, y: 268, w: 180, h: 104 },
    { id: 'a', kind: 'net:cloud', label: 'ISP A AS64501', sublabel: 'transit provider', x: 420, y: 60, w: 180, h: 104 },
    { id: 'b', kind: 'net:cloud', label: 'ISP B AS64502', sublabel: 'transit provider', x: 420, y: 476, w: 180, h: 104 },
    { id: 'c', kind: 'net:router', label: 'Fabrikam AS64503', sublabel: 'customer of A and B', x: 780, y: 268, w: 180, h: 104 },
    { id: 'users', kind: 'net:client', label: 'Users AS64504', sublabel: 'customer of B', x: 1010, y: 476, w: 160, h: 104 },
  ],
  edges: [
    { id: 'o-a', from: 'origin', to: 'a', kind: 'net:link', fromSide: 'top', toSide: 'left', route: [[130, 112]], text: 'transit' },
    { id: 'a-b', from: 'a', to: 'b', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'peering' },
    { id: 'a-c', from: 'a', to: 'c', kind: 'net:link', fromSide: 'right', toSide: 'top', route: [[870, 112]], text: 'transit' },
    { id: 'c-b', from: 'c', to: 'b', kind: 'net:link', fromSide: 'bottom', toSide: 'right', route: [[870, 528]], text: 'transit' },
    { id: 'b-u', from: 'b', to: 'users', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: 24, route: 'straight', text: 'transit' },
  ],
  steps: [
    {
      id: 'ases', title: 'The internet is a network of networks',
      caption: 'Each organisation or ISP is an autonomous system (AS) with its own number. Neighbouring ASes run BGP to tell each other which address ranges they can reach. Contoso owns 203.0.113.0/24.',
      actions: [{ do: 'highlight', target: 'origin' }],
    },
    {
      id: 'announce', title: 'Contoso announces its prefix',
      caption: 'Contoso tells its transit provider, ISP A: “203.0.113.0/24 is reachable through me”, with an AS path of 64500. The AS path lists every network the route has passed through.',
      actions: [{ do: 'packet', edge: 'o-a', label: '203.0.113.0/24 [64500]', colour: 'cyan' }],
    },
    {
      id: 'propagate', title: 'ISP A passes it on',
      caption: 'ISP A adds its own number to the path and advertises the route to its peer, ISP B, and to its customer, Fabrikam: path 64501 64500. Each AS that receives it can now reach Contoso.',
      actions: [
        { do: 'packet', edge: 'a-b', label: '[64501 64500]', colour: 'cyan' },
        { do: 'packet', edge: 'a-c', label: '[64501 64500]', colour: 'cyan', at: 300 },
      ],
    },
    {
      id: 'traffic', title: 'Traffic follows the path back',
      caption: 'ISP B tells its customers, so users in AS64504 learn path 64502 64501 64500. Their traffic to Contoso flows the opposite way to the announcement: through B, across the peering link to A, then to Contoso.',
      actions: [
        { do: 'packet', edge: 'b-u', label: '[64502 64501 64500]', colour: 'cyan' },
        { do: 'packet', edge: 'b-u', label: 'traffic', colour: 'lime', reverse: true, at: 1600 },
        { do: 'packet', edge: 'a-b', label: 'traffic', colour: 'lime', reverse: true, at: 2500 },
        { do: 'packet', edge: 'o-a', label: 'traffic', colour: 'lime', reverse: true, at: 3400 },
      ],
    },
    {
      id: 'policy', title: 'Business rules decide where routes go',
      caption: 'Routes learned from a provider or peer should only be passed to customers, never to other providers or peers. And networks prefer routes from paying customers over peers, and peers over providers, before comparing path length.',
      actions: [{ do: 'highlight', target: ['a', 'b'] }, { do: 'badge', target: 'b', text: 'customer > peer > provider', tone: 'ok', place: 'top-left' }],
    },
    {
      id: 'leak', title: 'The leak',
      caption: 'Fabrikam misconfigures its export filter and re-announces the route it learned from ISP A to ISP B: path 64503 64501 64500. This breaks the rule: a customer is now advertising a provider’s route to another provider.',
      actions: [{ do: 'packet', edge: 'c-b', label: '[64503 64501 64500]', colour: 'rose' }, { do: 'badge', target: 'c', text: 'Route leak', tone: 'fail', sticky: true, at: 1400 }],
    },
    {
      id: 'reroute', title: 'Traffic takes the wrong road',
      caption: 'To ISP B, Fabrikam is a customer, so its longer route still wins over the peer route. B sends Contoso-bound traffic through Fabrikam, whose small links can’t carry it. Packets are delayed or dropped for everyone.',
      actions: [
        { do: 'packet', edge: 'b-u', label: 'traffic', colour: 'rose', reverse: true },
        { do: 'packet', edge: 'c-b', label: 'traffic', colour: 'rose', reverse: true, count: 3, at: 900 },
        { do: 'packet', edge: 'a-c', label: 'traffic', colour: 'rose', reverse: true, count: 3, at: 2200 },
        { do: 'badge', target: 'c', text: 'Links overloaded', tone: 'fail', sticky: true, at: 2200 },
      ],
    },
    {
      id: 'prevent', title: 'Stopping leaks',
      caption: 'Providers should accept only the prefixes each customer is entitled to, with maximum-prefix limits. BGP roles and the Only-to-Customer attribute (RFC 9234) and ASPA catch leaks automatically. RPKI origin checks don’t: the origin here is genuine.',
      actions: [{ do: 'highlight', target: ['b', 'c'], colour: 'lime' }, { do: 'badge', target: 'b', text: 'Filter customer routes', tone: 'ok', place: 'top-left' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner', 'route-summarisation-calculator'], articles: [], walkthroughs: ['dns-resolution', 'vpn-vs-ztna'] },
}
