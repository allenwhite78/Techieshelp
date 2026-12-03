"""Usage: python3 scripts/export-preview.py <out-dir>  (site must be running on :3000)

Crawl the running site and write a static, relative-link snapshot for an artifact preview."""
import os, re, sys, shutil, urllib.request, urllib.parse, posixpath, html

BASE = 'http://localhost:3000'
OUT = sys.argv[1]
SKIP = re.compile(r'^/(admin|api|ad/|og|feed\.xml|llms\.txt|sitemap\.xml|robots\.txt|ads\.txt|_next)')
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)

def file_for(path_q):
    u = urllib.parse.urlsplit(path_q)
    p = u.path.rstrip('/') or '/'
    d = '' if p == '/' else p.lstrip('/')
    name = 'index.html'
    if u.query:
        q = re.sub(r'[^a-z0-9]+', '-', u.query.lower()).strip('-')
        name = f'index-{q}.html'
    return posixpath.join(d, name) if d else name

def rel(from_file, to_file):
    return posixpath.relpath(to_file, posixpath.dirname(from_file) or '.')

seen, queue, assets, statics = set(), ['/'], set(), set()
while queue and len(seen) < 250:
    pq = queue.pop(0)
    if pq in seen: continue
    seen.add(pq)
    try:
        body = urllib.request.urlopen(BASE + pq).read().decode()
    except Exception as e:
        print('skip', pq, e); continue
    me = file_for(pq)
    # drop Next.js runtime scripts (keep JSON-LD)
    body = re.sub(r'<script(?![^>]*application/ld\+json)[^>]*>.*?</script>', '', body, flags=re.S)
    body = re.sub(r'<link[^>]+rel="(preload|modulepreload)"[^>]*as="script"[^>]*/?>', '', body)
    for a in re.findall(r'(?:href|src)="(/_next/static/[^"]+)"', body): assets.add(a)
    def fix(m):
        attr, url = m.group(1), html.unescape(m.group(2))
        if url.startswith('/_next/'):
            return f'{attr}="{rel(me, url.lstrip("/"))}"'
        if url.startswith('/') and not url.startswith('//'):
            u = urllib.parse.urlsplit(url)
            if SKIP.match(u.path): return f'{attr}="#"'
            if re.search(r'\.(svg|png|jpe?g|webp|ico)$', u.path):
                statics.add(u.path); return f'{attr}="{rel(me, u.path.lstrip("/"))}"'
            target = u.path + (('?' + u.query) if u.query else '')
            if target not in seen: queue.append(target)
            frag = ('#' + u.fragment) if u.fragment else ''
            return f'{attr}="{html.escape(rel(me, file_for(target)))}{frag}"'
        return m.group(0)
    body = re.sub(r'(href|src|action)="([^"]*)"', fix, body)
    body = body.replace('<form class="search-form" action', '<form onsubmit="return false" class="search-form" data-a')
    banner = '<div style="position:sticky;top:0;z-index:99;background:#fbbf24;color:#111;font:600 13px system-ui;padding:6px 12px;text-align:center">Static preview: tools and animations need the live server</div>'
    body = body.replace('<body>', '<body>' + banner, 1)
    os.makedirs(os.path.join(OUT, posixpath.dirname(me)), exist_ok=True)
    open(os.path.join(OUT, me), 'w').write(body)

# assets (CSS + fonts referenced from CSS)
todo = list(assets)
while todo:
    a = todo.pop()
    if not a.endswith(('.css', '.woff2', '.woff')): continue
    data = urllib.request.urlopen(BASE + a).read()
    dest = os.path.join(OUT, a.lstrip('/'))
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if a.endswith('.css'):
        css = data.decode()
        for u in re.findall(r'url\(([^)]+)\)', css):
            if u.startswith('data:'): continue
            absu = posixpath.normpath(posixpath.join(posixpath.dirname(a), u)) if not u.startswith('/') else u
            if absu not in assets: assets.add(absu); todo.append(absu)
        css = re.sub(r'url\((/_next/static/[^)]+)\)', lambda m: 'url(' + rel(a.lstrip('/'), m.group(1).lstrip('/')) + ')', css)
        data = css.encode()
    open(dest, 'wb').write(data)
for st in statics:
    open(os.path.join(OUT, st.lstrip('/')), 'wb').write(urllib.request.urlopen(BASE + st).read())
# artifact hosting reserves names starting with "_": move Next's assets folder
if os.path.isdir(os.path.join(OUT, '_next')):
    os.rename(os.path.join(OUT, '_next'), os.path.join(OUT, 'assets'))
    for r, _, fs in os.walk(OUT):
        for f in fs:
            if f.endswith('.html'):
                p = os.path.join(r, f); t = open(p).read().replace('_next/static/', 'assets/static/'); open(p, 'w').write(t)
print('pages', len(seen), 'assets', len(assets), 'statics', len(statics))
