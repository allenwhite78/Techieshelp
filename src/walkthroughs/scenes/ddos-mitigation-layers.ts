import type { Scene } from '../types'

/**
 * No. 131 (handoff part 2 §3.8): DDoS mitigation layers. Volumetric floods absorbed by a provider's anycast network
 * and scrubbing, protocol floods such as SYN floods handled at the edge, application-layer floods handled by WAF rate
 * limits, bot controls and caching, origins accepting only the provider, and a response plan. Based on NCSC
 * denial-of-service guidance; names are fictional and the address is from a documentation range.
 */
const L = { x: 420, w: 300, h: 100 }
export const ddosMitigationLayers: Scene = {
  slug: 'ddos-mitigation-layers',
  title: 'DDoS mitigation layers',
  summary: 'How a website survives a distributed denial-of-service attack: absorbing huge floods in a provider’s network, handling protocol tricks at the edge, rate-limiting application floods, protecting the origin, and having a plan ready.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'bots', kind: 'archimate:business-actor', label: 'Botnet', sublabel: 'thousands of devices', x: 20, y: 100, w: 200, h: 90 },
    { id: 'users', kind: 'archimate:business-actor', label: 'Real customers', x: 20, y: 420, w: 200, h: 90 },
    { id: 'net', kind: 'archimate:communication-network', label: 'Layer 3/4: provider network', sublabel: 'anycast, scrubbing', ...L, y: 30 },
    { id: 'edge', kind: 'archimate:technology-service', label: 'Edge: TCP and TLS', sublabel: 'SYN flood handling', ...L, y: 180 },
    { id: 'waf', kind: 'archimate:application-function', label: 'Layer 7: WAF and CDN', sublabel: 'rate limits, bot checks, cache', ...L, y: 330 },
    { id: 'origin', kind: 'archimate:node', label: 'Origin servers', sublabel: 'only accept the CDN', ...L, y: 490 },
    { id: 'plan', kind: 'archimate:constraint', label: 'Response plan', sublabel: 'contacts, runbook, comms', x: 900, y: 260, w: 260, h: 100, hidden: true },
  ],
  edges: [
    { id: 'b-n', from: 'bots', to: 'net', kind: 'archimate:flow', fromSide: 'right', toSide: 'left' },
    { id: 'u-n', from: 'users', to: 'net', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 30] },
    { id: 'n-e', from: 'net', to: 'edge', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'e-w', from: 'edge', to: 'waf', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'w-o', from: 'waf', to: 'origin', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  ],
  steps: [
    {
      id: 'what', title: 'Too much traffic, on purpose',
      caption: 'A distributed denial-of-service (DDoS) attack floods a service from many machines at once so real users can’t get through. Attacks differ by layer, so defences are layered too.',
      actions: [{ do: 'packet', edge: 'b-n', label: 'flood', colour: 'rose', count: 3 }, { do: 'packet', edge: 'u-n', label: 'customer', colour: 'lime', at: 600 }],
    },
    {
      id: 'volumetric', title: 'Volumetric floods: absorb them',
      caption: 'Huge floods of packets can fill your internet link before anything else matters. A large provider’s anycast network spreads the flood across many locations and scrubs it, far from your servers.',
      actions: [{ do: 'highlight', target: 'net', colour: 'cyan', pulse: true }, { do: 'badge', target: 'net', text: 'Flood absorbed', tone: 'ok', at: 800 }],
    },
    {
      id: 'protocol', title: 'Protocol floods: handle them at the edge',
      caption: 'Protocol attacks such as SYN floods try to exhaust connection tables with half-open connections. Edge proxies and load balancers use techniques like SYN cookies so only completed handshakes cost anything.',
      actions: [{ do: 'packet', edge: 'n-e', label: 'SYN, SYN, SYN', colour: 'rose' }, { do: 'badge', target: 'edge', text: 'Half-open dropped', tone: 'ok', at: 900 }],
    },
    {
      id: 'app', title: 'Application floods: look like users',
      caption: 'Layer 7 attacks send valid-looking requests, like endless searches. A WAF rate-limits per client, challenges suspected bots, and the CDN serves cached pages so most requests never reach the origin.',
      actions: [{ do: 'packet', edge: 'e-w', label: 'GET /search', colour: 'rose', count: 3 }, { do: 'badge', target: 'waf', text: 'Rate limited', tone: 'ok', at: 1000 }],
    },
    {
      id: 'origin', title: 'Don’t let them go around',
      caption: 'If attackers find the origin’s real address, they can skip every layer. The origin should accept traffic only from the CDN or protection provider, and its address shouldn’t be published.',
      actions: [{ do: 'packet', edge: 'w-o', label: 'clean traffic', colour: 'lime' }, { do: 'badge', target: 'origin', text: 'Only from the CDN', tone: 'ok', at: 900 }],
    },
    {
      id: 'scale', title: 'Scaling helps, at a price',
      caption: 'Autoscaling can ride out some load, but scaling to meet an attack can run up a large bill. Set limits and alerts so a flood doesn’t become a financial denial of service.',
      actions: [{ do: 'highlight', target: 'origin', colour: 'amber' }],
    },
    {
      id: 'plan', title: 'Have a plan before you need it',
      caption: 'The NCSC advises understanding your service’s weak points, agreeing with providers what they will do, and rehearsing: who to call, how to switch on stricter rules, and how to tell customers.',
      actions: [{ do: 'show', target: 'plan' }, { do: 'highlight', target: 'plan', colour: 'violet', at: 400 }],
    },
  ],
  transcript: 'Denial-of-service mitigation by layer, following the UK NCSC’s denial of service guidance: volumetric attacks absorbed by anycast and scrubbing networks, protocol attacks such as SYN floods handled with techniques like SYN cookies, application-layer attacks handled with WAF rate limiting, bot management and caching, origin protection, cost controls on autoscaling, and preparing a response plan. Explained in our own words; names are fictional.',
  related: { tools: ['security-header-builder', 'load-balancer-health-check-planner'], articles: ['http-status-codes-troubleshooting-502-504'], walkthroughs: ['aws-cloudfront-s3-oac', 'azure-front-door-app-gateway', 'what-happens-when-you-type-a-url'] },
}
