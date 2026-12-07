import type { Scene } from '../types'

/**
 * CDN request flow: users routed to a nearby edge (anycast or DNS steering); miss goes to origin, optionally
 * through an origin shield; Cache-Control max-age/s-maxage sets freshness; revalidation with If-None-Match
 * returns 304; private/no-store responses aren't cached; cache key normally host + path + query.
 */
export const cdnCacheHitMiss: Scene = {
  slug: 'cdn-cache-hit-miss',
  title: 'CDN cache hit vs miss',
  summary: 'What a content delivery network does with a request: serve it from a nearby edge cache when it can, fetch from the origin when it can’t, and keep content fresh using cache headers.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'u1', kind: 'net:user', label: 'Alex', sublabel: 'first visitor', x: 40, y: 90, w: 150, h: 104 },
    { id: 'u2', kind: 'net:user', label: 'Sam', sublabel: 'ten minutes later', x: 40, y: 420, w: 150, h: 104 },
    { id: 'edge', kind: 'net:server', label: 'CDN edge', sublabel: 'nearby PoP', x: 400, y: 255, w: 170, h: 104 },
    { id: 'shield', kind: 'net:server', label: 'Origin shield', sublabel: 'regional cache', x: 690, y: 255, w: 170, h: 104 },
    { id: 'origin', kind: 'net:server', label: 'Origin', sublabel: 'www.contoso.com', x: 990, y: 255, w: 170, h: 104 },
  ],
  edges: [
    { id: 'u1-e', from: 'u1', to: 'edge', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, -22], route: [[300, 142], [300, 285]] },
    { id: 'u2-e', from: 'u2', to: 'edge', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, 22], route: [[300, 472], [300, 329]] },
    { id: 'e-s', from: 'edge', to: 'shield', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 's-o', from: 'shield', to: 'origin', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    {
      id: 'request', title: 'A request goes to the nearest edge',
      caption: 'Alex loads /img/hero.jpg from www.contoso.com. The CDN’s DNS or anycast routing sends the request to a nearby edge location instead of the origin server, which may be on another continent.',
      actions: [{ do: 'packet', edge: 'u1-e', label: 'GET /img/hero.jpg' }, { do: 'highlight', target: 'edge', at: 1200 }],
    },
    {
      id: 'miss', title: 'Cache miss',
      caption: 'The edge looks up its cache key, usually host, path and query string. Nobody nearby has asked for this file yet, so it’s a miss. The edge asks the origin shield, a regional cache that protects the origin from every edge asking at once.',
      actions: [
        { do: 'badge', target: 'edge', text: 'MISS', tone: 'warn' },
        { do: 'packet', edge: 'e-s', label: 'GET', at: 400 }, { do: 'badge', target: 'shield', text: 'MISS', tone: 'warn', at: 1700 },
        { do: 'packet', edge: 's-o', label: 'GET', at: 1900 },
      ],
    },
    {
      id: 'origin', title: 'The origin answers with cache rules',
      caption: 'The origin returns the image with Cache-Control: public, max-age=86400 and an ETag. Those headers tell every cache on the way that it may keep this response for a day.',
      actions: [
        { do: 'packet', edge: 's-o', label: '200 + max-age=86400', colour: 'lime', reverse: true },
        { do: 'packet', edge: 'e-s', label: '200', colour: 'lime', reverse: true, at: 1200 },
        { do: 'badge', target: 'shield', text: 'Stored', tone: 'ok', sticky: true, at: 1200 },
      ],
    },
    {
      id: 'store', title: 'Store and serve',
      caption: 'The edge stores a copy and sends the image to Alex. This first request was slower than going straight to the origin, because it made the extra hops. Every later request near this edge benefits.',
      actions: [
        { do: 'badge', target: 'edge', text: 'Stored', tone: 'ok', sticky: true },
        { do: 'packet', edge: 'u1-e', label: '200 (X-Cache: MISS)', colour: 'lime', reverse: true, at: 300 },
      ],
    },
    {
      id: 'hit', title: 'Cache hit',
      caption: 'Ten minutes later Sam asks for the same file. The edge has a fresh copy, so it answers immediately. No traffic reaches the shield or the origin. Faster for Sam, and cheaper and calmer for the origin.',
      actions: [
        { do: 'packet', edge: 'u2-e', label: 'GET /img/hero.jpg' },
        { do: 'badge', target: 'edge', text: 'HIT', tone: 'ok', at: 1200 },
        { do: 'packet', edge: 'u2-e', label: '200 (HIT)', colour: 'lime', reverse: true, at: 1400 },
        { do: 'dim', except: ['u2', 'edge', 'u2-e'], at: 400 },
      ],
    },
    {
      id: 'revalidate', title: 'Stale? Revalidate',
      caption: 'After a day the copy is stale. Instead of downloading it again, the edge asks the origin with If-None-Match and the ETag. If the file hasn’t changed, the origin replies 304 Not Modified and the copy is good for another day.',
      actions: [
        { do: 'packet', edge: 'e-s', label: 'If-None-Match' }, { do: 'packet', edge: 's-o', label: 'If-None-Match', at: 1000 },
        { do: 'packet', edge: 's-o', label: '304', colour: 'lime', reverse: true, at: 2100 }, { do: 'packet', edge: 'e-s', label: '304', colour: 'lime', reverse: true, at: 3100 },
      ],
    },
    {
      id: 'private', title: 'What must not be cached',
      caption: 'Pages that differ per user, such as an account page, must be sent with Cache-Control: private or no-store. Otherwise one user’s page could be served to the next. Watch cookies and query strings in the cache key too.',
      actions: [{ do: 'packet', edge: 'u1-e', label: 'GET /account', colour: 'amber' }, { do: 'badge', target: 'edge', text: 'private: pass through', tone: 'warn', at: 1200 }, { do: 'packet', edge: 'e-s', label: '/account', colour: 'amber', at: 1300 }, { do: 'packet', edge: 's-o', label: '/account', colour: 'amber', at: 2300 }],
    },
    {
      id: 'purge', title: 'Deploying changes',
      caption: 'After a release, purge changed paths from the CDN, or better, give static files versioned names such as hero.3f9a2c.jpg. A new name is a new cache key, so files can be cached for a year with no risk of serving old content.',
      actions: [{ do: 'highlight', target: ['edge', 'shield'], colour: 'amber' }, { do: 'badge', target: 'origin', text: 'Versioned file names', tone: 'ok' }],
    },
  ],
  related: { tools: ['dns-record-generator'], articles: ['latency-and-tcp-throughput'], walkthroughs: ['load-balancer-backend-choice', 'what-happens-when-you-type-a-url'] },
}
