import { searchHint } from './rules'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * The page behind a 410 Gone: an old URL with no equivalent on the new site. Small, self-contained HTML
 * (a route handler can't render the site layout with a 410 status), noindex, with routes onward:
 * search for the old page's words, the topic hubs, the main sections and the newsletter.
 */
export function gonePageHtml(path: string, topics: { name: string; slug: string }[], opts: { newsletter?: boolean } = {}): string {
  const hint = searchHint(path)
  const hubs = topics
    .slice(0, 12)
    .map((t) => `<li><a href="/topics/${esc(t.slug)}">${esc(t.name)}</a></li>`)
    .join('')
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>This old page has gone | Techies Help</title>
<link rel="icon" href="/favicon.ico">
<style>
:root{color-scheme:dark light;--bg:#05070a;--text:#e8edf5;--muted:#9aa6b8;--accent:#22d3ee;--line:#1c2430}
@media (prefers-color-scheme:light){:root{--bg:#f7f9fc;--text:#0b1220;--muted:#475467;--accent:#0e7490;--line:#dbe2ec}button{color:#fff!important}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:720px;margin:0 auto;padding:48px 20px 64px}
a{color:var(--accent)}a:focus-visible,button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.brand{font-weight:700;color:var(--text);text-decoration:none}
h1{font-size:1.9rem;line-height:1.2;margin:28px 0 8px}p{color:var(--muted)}
form{display:flex;gap:8px;margin:20px 0 28px;flex-wrap:wrap}
input{flex:1 1 240px;min-width:0;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--text);font:inherit}
button{padding:10px 16px;border-radius:10px;border:0;background:var(--accent);color:#05070a;font:inherit;font-weight:600;cursor:pointer}
h2{font-size:1.05rem;margin:28px 0 8px}ul{display:flex;flex-wrap:wrap;gap:8px 16px;padding:0;margin:0;list-style:none}
code{word-break:break-all;color:var(--text)}
</style>
</head>
<body>
<main>
<a class="brand" href="/">Techies Help</a>
<h1>This old page has gone</h1>
<p><code>${esc(path)}</code> was a post on the old Techies Help blog. It wasn't carried over to the new site, but the tools, guides and articles below may cover what you were looking for.</p>
<form action="/search" method="get" role="search">
<label for="q" class="sr-only" style="position:absolute;left:-9999px">Search Techies Help</label>
<input id="q" name="q" type="search" value="${esc(hint)}" placeholder="Search tools, guides and articles">
<button type="submit">Search</button>
</form>
<h2>Browse by topic</h2>
<ul>${hubs}<li><a href="/topics">All topics</a></li></ul>
<h2>Or start here</h2>
<ul><li><a href="/apps">Free IT tools</a></li><li><a href="/guides">Setup guides</a></li><li><a href="/walkthroughs">Animated walkthroughs</a></li><li><a href="/cheat-sheets">Cheat sheets</a></li><li><a href="/patch-tuesday">Patch Tuesday</a></li>${opts.newsletter ? '<li><a href="/newsletter">Monthly newsletter</a></li>' : ''}</ul>
</main>
</body>
</html>`
}
