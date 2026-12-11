/**
 * How the catch-all route treats a URL that isn't a page on the new site (mostly old blog URLs).
 * Pure functions, so the rules are unit-tested without a database. See `[...legacy]/route.ts`.
 *
 *   junk   → quick 404, not logged (scanners probing for config files, other CMSs, secrets)
 *   feed   → 301 to /feed.xml (old RSS readers still poll /feed)
 *   gone   → 410 Gone, logged (old feeds of single posts' comments, /comments/feed)
 *   lookup → look the path up in SEO → Redirects; if nothing matches, 410 Gone with a helpful page
 */

/** File types a scanner asks for; the new site serves none of these through this route. */
const JUNK_EXT = /\.(php\d?|asp|aspx|axd|jsp|cgi|env|git|sql|bak|zip|gz|tar|tgz|ini|log|json|js|mjs|ts|yml|yaml|toml|ico|png|reg|exe|save|old|xml|txt|conf|cnf|cfg|pem|key|md|properties|tfstate|tfvars|py|sh)$/i

/** Folder probes: other CMSs, server internals and scanner favourites. */
const JUNK_PREFIX =
  /^\/(wp-|wp\/|wordpress\/|blog\/|test\/|sites\/|new\/|old\/|xmlrpc|cgi-bin|cgi-sys|search\/|ipfs\/|etc\/|var\/|static\/|media\/|webroot\/|_next\/|_profiler|_environment|_ignition|___proxy|actuator|telescope|yoast\/|administrator\/|catalog\/|order\/|user_data\/|js\/|assets\/|template\/|templates\/cn\/|themes\/|plug\/|sitecore\/|core\/|config\/|conf\/|backup\/|helm\/|k8s\/|chart\/|ansible\/|terraform\/|prometheus\/|redis\/|group_vars\/|host_vars\/|run\/|dev\/|tmp\b|ROOT\/|subscriptions\/|users\/\{|s\/[0-9a-f]{10,}|\.well-known\/(?!security))/i

/** Bare folder or app names scanners try at the site root. */
const JUNK_EXACT = new Set(
  [
    'wp', 'wordpress', 'old', 'new', 'backup', 'bk', 'bc', 'main', 'home', 'blog', 'test', 'files', 'images', 'uploads',
    'sites', 'phpinfo', 'info', 'login', 'default', 'wpx', 'oldsite', 'site', 'site1', 'blog2', 'cms', 'web', 'website',
    'portal', 'dashboard', 'console', 'api', 'v2', 'app', 'dist', 'env', 'var', 'tmp', 'server', 'server-info',
    'server-status', 'credentials', 'secret', 'healthz', 'status', 'solr', 'owa', 'horizon', 'webinterface', 'lander',
  ].map((s) => `/${s}`),
)

/** Paths that are a stray "null" or "undefined" from a script: a bug signal, not an old page. */
const NULLISH = /(^|\/)(null|undefined)$/i

/** Trailing parts WordPress added to every post. `/old-post/amp` is treated as `/old-post`. */
const VARIANT_SUFFIX = /\/(amp|embed|feed(\/(rss2?|atom|rdf))?|comment-page-\d+|trackback)$/i

export type LegacyAction =
  | { kind: 'junk' }
  | { kind: 'nullish' }
  | { kind: 'feed' }
  | { kind: 'gone' }
  | { kind: 'lookup'; path: string; variantOf?: string }

/** Normalise a request path: decode, drop trailing slashes and surrounding quotes/spaces. */
export function normalisePath(raw: string): string {
  let p = raw
  try {
    p = decodeURIComponent(raw)
  } catch {
    /* keep the raw path if it isn't valid percent-encoding */
  }
  p = p.trim().replace(/\/+$/, '')
  return p || '/'
}

export function classify(path: string): LegacyAction {
  if (/^\/(feed|rss|rss2|atom)(\/(rss2?|atom|rdf))?$/i.test(path)) return { kind: 'feed' }
  if (/^\/comments\/feed/i.test(path)) return { kind: 'gone' }
  if (NULLISH.test(path)) return { kind: 'nullish' }
  if (JUNK_EXACT.has(path.toLowerCase()) || JUNK_PREFIX.test(path) || JUNK_EXT.test(path) || /\/\./.test(path) || /~$/.test(path)) {
    return { kind: 'junk' }
  }
  const base = path.replace(VARIANT_SUFFIX, '')
  if (base !== path && base.length > 1) return { kind: 'lookup', path: base, variantOf: path }
  return { kind: 'lookup', path }
}

/** A few search words from an old URL's slug, for the 410 page's "search for this" link. */
export function searchHint(path: string): string {
  const STOP = new Set(['how', 'to', 'a', 'an', 'the', 'and', 'or', 'in', 'on', 'of', 'for', 'with', 'your', 'guide', 'step', 'by', 'is', 'it', 'not', 'from', 'when', 'after', 'using', 'category', 'tag', 'page'])
  const words = (path.split('/').filter(Boolean).pop() ?? '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w))
  return words.slice(0, 5).join(' ')
}

export type RedirectRow = { from: string; to: string; match: string; hits: number }

/** Parse the committed redirect map (simple CSV: no quoted commas in these rows). */
export function parseRedirectCsv(text: string): RedirectRow[] {
  const [header, ...lines] = text.trim().split(/\r?\n/)
  const cols = header.split(',')
  const idx = (c: string) => cols.indexOf(c)
  return lines
    .map((l) => l.split(','))
    .map((c) => ({ from: c[idx('from')], to: c[idx('to')], match: c[idx('match')], hits: Number(c[idx('hits')]) || 0 }))
    .filter((r) => r.from?.startsWith('/') && r.to?.startsWith('/') && r.from !== r.to)
}
