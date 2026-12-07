import type { Scene } from '../types'

/**
 * API gateway request pipeline: TLS termination, authentication (JWT validated against the identity
 * provider's published keys, or an API key), authorisation by scope, rate limiting (429 + Retry-After),
 * routing to a backend, optional response caching, and logging/metrics. Product names deliberately omitted.
 */
export const apiGatewayLifecycle: Scene = {
  slug: 'api-gateway-lifecycle',
  title: 'API gateway request lifecycle',
  summary: 'What an API gateway does to every request before and after it reaches your service: TLS, authentication, rate limits, routing, caching and logging.',
  category: 'data-integration',
  notation: 'c4',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'client', kind: 'c4:container', label: 'Partner app', sublabel: 'API client', x: 40, y: 255, w: 200, h: 110 },
    { id: 'gw', kind: 'c4:container', label: 'API gateway', sublabel: 'policies run in order', x: 360, y: 230, w: 260, h: 160 },
    { id: 'idp', kind: 'c4:external', label: 'Identity provider', sublabel: 'signing keys (JWKS)', x: 380, y: 30, w: 220, h: 110 },
    { id: 'orders', kind: 'c4:container', label: 'Orders API', x: 800, y: 110, w: 220, h: 110 },
    { id: 'products', kind: 'c4:container', label: 'Products API', x: 800, y: 400, w: 220, h: 110 },
    { id: 'logs', kind: 'c4:database', label: 'Logs and metrics', x: 390, y: 460, w: 200, h: 130 },
  ],
  edges: [
    { id: 'req', from: 'client', to: 'gw', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS' },
    { id: 'keys', from: 'gw', to: 'idp', kind: 'c4:rel', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'fetch keys (cached)' },
    { id: 'to-orders', from: 'gw', to: 'orders', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [-30, 0], route: [[710, 280], [710, 165]], text: '/orders/*' },
    { id: 'to-products', from: 'gw', to: 'products', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [30, 0], route: [[710, 340], [710, 455]], text: '/products/*' },
    { id: 'log', from: 'gw', to: 'logs', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  ],
  steps: [
    {
      id: 'front-door', title: 'One front door for many APIs',
      caption: 'Partners call one public host name. The gateway sits in front of the internal APIs and applies the same rules to every request, so each backend team doesn’t have to build security and limits themselves.',
      actions: [{ do: 'highlight', target: 'gw' }],
    },
    {
      id: 'tls', title: 'TLS and the request arrives',
      caption: 'The partner app sends GET /orders/1042 with a bearer token. The gateway terminates TLS, so it can read the request, then runs its policies in order. A request that fails any policy stops there.',
      actions: [{ do: 'packet', edge: 'req', label: 'GET /orders/1042', locked: true }],
    },
    {
      id: 'authn', title: 'Authenticate',
      caption: 'The gateway validates the token’s signature using the identity provider’s published keys, which it caches, then checks issuer, audience and expiry. A missing or bad token gets 401 Unauthorized.',
      actions: [{ do: 'packet', edge: 'keys', label: 'JWKS', reverse: true }, { do: 'badge', target: 'gw', text: 'Token valid', tone: 'ok', at: 1300 }],
    },
    {
      id: 'authz-limits', title: 'Authorise and rate limit',
      caption: 'The token’s scopes must include orders.read for this route, or the answer is 403. Then the partner’s quota is checked: over the limit returns 429 Too Many Requests with a Retry-After header.',
      actions: [{ do: 'badge', target: 'gw', text: 'Scope OK · 412/1000 per min', tone: 'ok' }, { do: 'highlight', target: 'gw', pulse: true }],
    },
    {
      id: 'route', title: 'Route to the right backend',
      caption: 'The path decides the backend: /orders goes to the Orders API. The gateway can also rewrite paths and headers, pass on the caller’s identity, and hide internal host names from the outside world.',
      actions: [{ do: 'packet', edge: 'to-orders', label: 'GET /1042' }, { do: 'packet', edge: 'to-orders', label: '200 JSON', colour: 'lime', reverse: true, at: 1400 }],
    },
    {
      id: 'cache', title: 'Cache what’s safe to cache',
      caption: 'Product details change rarely, so the gateway caches responses for a few minutes. A repeat request for the same product is answered without calling the Products API at all.',
      actions: [{ do: 'packet', edge: 'req', label: 'GET /products/77' }, { do: 'badge', target: 'gw', text: 'Cache hit', tone: 'ok', at: 1200 }, { do: 'packet', edge: 'req', label: '200 (cached)', colour: 'lime', reverse: true, at: 1300 }],
    },
    {
      id: 'observe', title: 'Log and measure every call',
      caption: 'Every request is logged with the caller, route, status and latency, without the token itself. These logs drive dashboards, usage billing for partners and alerts when error rates rise.',
      actions: [{ do: 'packet', edge: 'log', label: 'access log', colour: 'violet' }, { do: 'packet', edge: 'req', label: '200 OK', colour: 'lime', reverse: true, at: 300 }],
    },
    {
      id: 'keep-thin', title: 'Keep the gateway thin',
      caption: 'Put cross-cutting rules in the gateway and business logic in the services. A gateway full of custom code becomes a bottleneck every team has to change, which defeats the point.',
      actions: [{ do: 'highlight', target: ['orders', 'products'], colour: 'lime' }],
    },
  ],
  related: { tools: ['jwt-decoder'], articles: ['rest-graphql-grpc-events-integration-patterns'], walkthroughs: ['oauth2-authorisation-code-pkce', 'event-driven-pub-sub'] },
}
