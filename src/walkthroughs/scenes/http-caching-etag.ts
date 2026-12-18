import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * HTTP caching (RFC 9111 and RFC 9110): Cache-Control max-age sets freshness; s-maxage applies to shared caches;
 * private keeps responses out of shared caches; no-store forbids storing; no-cache allows storing but requires
 * revalidation; immutable tells the browser not to revalidate while fresh. Validators: ETag with If-None-Match, and
 * Last-Modified with If-Modified-Since; a match returns 304 Not Modified with no body. Vary lists request headers that
 * change the response. The Age header shows time spent in a shared cache. File names fictional.
 */
export const httpCachingEtag: Scene = {
  slug: 'http-caching-etag',
  title: 'HTTP caching with ETags and Cache-Control',
  summary: 'How browsers and CDNs decide whether to reuse a stored response: Cache-Control freshness, conditional requests with ETags and 304 Not Modified, long-lived fingerprinted files, private data, and how to debug caching.',
  category: 'developer',
  notation: 'sequence',
  canvas: { w: 1200, h: 620 },
  nodes: lifelines([{ id: 'browser', label: 'Browser cache' }, { id: 'cdn', label: 'CDN (shared cache)' }, { id: 'origin', label: 'Origin server' }], 1200, { w: 240 }),
  edges: messages([
    ['get1', 'browser', 'cdn', 'GET /app.3f9c1.css'],
    ['miss', 'cdn', 'origin', 'GET (not in cache)'],
    ['r1', 'origin', 'cdn', '200 · Cache-Control: max-age=31536000, immutable', true],
    ['r1b', 'cdn', 'browser', '200 (both caches store it)', true],
    ['get2', 'browser', 'cdn', 'GET /index.html · If-None-Match: "v7"'],
    ['reval', 'cdn', 'origin', 'If-None-Match: "v7"'],
    ['nm', 'origin', 'cdn', '304 Not Modified (no body)', true],
    ['nmb', 'cdn', 'browser', '304 Not Modified', true],
  ], { y0: 130, step: 58 }),
  steps: [
    {
      id: 'first', title: 'The first request fills the caches',
      caption: 'The browser asks for a stylesheet. The CDN doesn’t have it, so it fetches it from the origin. The response travels back through the CDN to the browser, and both can keep a copy, as the response’s headers allow.',
      actions: [{ do: 'draw', edge: 'get1' }, { do: 'packet', edge: 'get1', label: 'GET' }, { do: 'draw', edge: 'miss', at: 700 }, { do: 'packet', edge: 'miss', label: 'miss', colour: 'amber', at: 700 }, { do: 'draw', edge: 'r1', at: 1400 }, { do: 'packet', edge: 'r1', label: '200', colour: 'lime', at: 1400 }, { do: 'draw', edge: 'r1b', at: 2100 }, { do: 'packet', edge: 'r1b', label: '200', colour: 'lime', at: 2100 }],
    },
    {
      id: 'cache-control', title: 'Cache-Control sets the rules',
      caption: 'max-age says how many seconds a copy stays fresh; s-maxage overrides it for shared caches like CDNs. private keeps a response out of shared caches, no-store means never keep it, and no-cache means keep it but check with the server before every use.',
      actions: [{ do: 'badge', target: 'origin', text: 'max-age · private · no-store', tone: 'ok' }, { do: 'highlight', target: 'origin', colour: 'violet' }],
    },
    {
      id: 'fresh', title: 'Fresh copies need no request at all',
      caption: 'While a copy is fresh, the browser uses it without contacting anyone: the fastest request is the one never made. Dev tools show these as “(memory cache)” or “(disk cache)”. The CDN does the same for other visitors.',
      actions: [{ do: 'badge', target: 'browser', text: 'served from disk cache', tone: 'ok' }, { do: 'highlight', target: 'browser', colour: 'lime' }],
    },
    {
      id: 'stale', title: 'Stale copies are checked, not refetched',
      caption: 'When a copy is stale, the browser asks again but sends the copy’s ETag in If-None-Match. The ETag is a version tag the server gave out with the original. The CDN, if its own copy is also stale, passes the question on.',
      actions: [{ do: 'draw', edge: 'get2' }, { do: 'packet', edge: 'get2', label: 'If-None-Match' }, { do: 'draw', edge: 'reval', at: 800 }, { do: 'packet', edge: 'reval', label: 'still "v7"?', at: 800 }],
    },
    {
      id: '304', title: '304 Not Modified',
      caption: 'If the content hasn’t changed, the server answers 304 Not Modified with no body, and each cache marks its copy fresh again. A few hundred bytes instead of the whole file. Last-Modified and If-Modified-Since do the same job with dates.',
      actions: [{ do: 'draw', edge: 'nm' }, { do: 'packet', edge: 'nm', label: '304', colour: 'lime' }, { do: 'draw', edge: 'nmb', at: 800 }, { do: 'packet', edge: 'nmb', label: '304', colour: 'lime', at: 800 }],
    },
    {
      id: 'pattern', title: 'The pattern that works',
      caption: 'Put a content hash in the file names of CSS, JavaScript and images and cache them for a year with immutable: a new version gets a new name, so nothing stale is ever served. Give HTML no-cache, so pages are always checked and point to the latest files.',
      actions: [{ do: 'badge', target: 'cdn', text: 'app.3f9c1.css: 1 year', tone: 'ok' }, { do: 'badge', target: 'browser', text: 'index.html: no-cache', tone: 'ok', at: 500 }],
    },
    {
      id: 'private', title: 'Keep private data out of shared caches',
      caption: 'Pages with personal data must be private or no-store, or a CDN may serve one user’s page to another. Vary tells caches which request headers change the response, such as Accept-Encoding; Vary: Cookie usually makes a page effectively uncacheable.',
      actions: [{ do: 'badge', target: 'cdn', text: 'Cache-Control: private', tone: 'warn' }, { do: 'highlight', target: 'cdn', colour: 'amber' }],
    },
    {
      id: 'debug', title: 'Debugging caching',
      caption: 'In the browser’s Network tab, check the response’s Cache-Control and ETag and whether it came from cache. The Age header shows how long a CDN has held it, and most CDNs add a hit or miss header. After a bad release, purge the CDN rather than waiting.',
      actions: [{ do: 'badge', target: 'cdn', text: 'Age: 3600 · HIT', tone: 'ok' }, { do: 'highlight', target: ['browser', 'cdn'], colour: 'lime' }],
    },
  ],
  related: { tools: ['http-reference', 'security-header-builder'], walkthroughs: ['cdn-cache-hit-miss', 'what-happens-when-you-type-a-url', 'quic-http3'] },
}
