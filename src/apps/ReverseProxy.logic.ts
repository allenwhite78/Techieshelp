/** Reverse proxy configuration for Nginx, Apache, Caddy, Traefik (Docker labels), HAProxy and IIS. Pure functions. */

export type Server = 'nginx' | 'apache' | 'caddy' | 'traefik' | 'haproxy' | 'iis'
export type Inputs = {
  server: Server
  domain: string
  upstream: string // http://127.0.0.1:3000
  path: string // "/" or "/app"
  tls: boolean
  websockets: boolean
  maxBodyMB: number
  timeoutSec: number
  securityHeaders: boolean
  hsts: boolean
  compress: boolean
  allow: string // CIDRs allowed, blank = everyone
  service: string // container/service name for Traefik
}

export const DEFAULTS: Inputs = { server: 'nginx', domain: 'app.example.com', upstream: 'http://127.0.0.1:3000', path: '/', tls: true, websockets: true, maxBodyMB: 50, timeoutSec: 60, securityHeaders: true, hsts: true, compress: true, allow: '', service: 'app' }

export type Issue = { field: keyof Inputs; msg: string }

export function parseUpstream(u: string): { scheme: string; host: string; port: number } | null {
  const m = u.trim().match(/^(https?):\/\/([a-z0-9.-]+|\[[0-9a-f:]+\]):?(\d{1,5})?\/?$/i)
  if (!m) return null
  const port = m[3] ? Number(m[3]) : m[1] === 'https' ? 443 : 80
  if (port < 1 || port > 65535) return null
  return { scheme: m[1].toLowerCase(), host: m[2], port }
}

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  if (!/^(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(i.domain.trim())) out.push({ field: 'domain', msg: 'Enter a domain name such as app.example.com' })
  if (!parseUpstream(i.upstream)) out.push({ field: 'upstream', msg: 'Enter the backend as http://host:port, e.g. http://127.0.0.1:3000' })
  if (!/^\/[\w\-./]*$/.test(i.path)) out.push({ field: 'path', msg: 'The path must start with / and contain only letters, numbers, - _ . and /' })
  if (!(i.maxBodyMB >= 0 && i.maxBodyMB <= 10240)) out.push({ field: 'maxBodyMB', msg: 'Upload limit must be 0–10,240 MB' })
  if (!(i.timeoutSec >= 1 && i.timeoutSec <= 86400)) out.push({ field: 'timeoutSec', msg: 'Timeout must be 1–86,400 seconds' })
  if (allowList(i).some((c) => !/^[0-9a-f.:]+(\/\d{1,3})?$/i.test(c))) out.push({ field: 'allow', msg: 'Allowed addresses must be IPs or CIDRs' })
  if (i.server === 'traefik' && !/^[a-z0-9][a-z0-9_-]*$/i.test(i.service)) out.push({ field: 'service', msg: 'Use a simple service name such as app' })
  return out
}

const allowList = (i: Inputs) => i.allow.split(/[\s,]+/).filter(Boolean)
const SEC = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'SAMEORIGIN'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
]
const HSTS = 'max-age=63072000; includeSubDomains'

export function generate(i: Inputs): string {
  const d = i.domain.trim()
  const up = i.upstream.trim().replace(/\/$/, '')
  const p = i.path === '/' ? '/' : i.path.replace(/\/?$/, '/')
  switch (i.server) {
    case 'nginx': {
      const headers = [...(i.securityHeaders ? SEC : []), ...(i.hsts && i.tls ? [['Strict-Transport-Security', HSTS]] : [])]
      return [
        ...(i.websockets ? ['# in the http {} block (e.g. /etc/nginx/conf.d/websocket-map.conf)', 'map $http_upgrade $connection_upgrade {', '    default upgrade;', "    ''      close;", '}', ''] : []),
        ...(i.tls ? ['server {', '    listen 80;', '    listen [::]:80;', `    server_name ${d};`, '    return 301 https://$host$request_uri;', '}', ''] : []),
        'server {',
        ...(i.tls ? ['    listen 443 ssl;', '    listen [::]:443 ssl;', '    http2 on;', `    ssl_certificate     /etc/letsencrypt/live/${d}/fullchain.pem;`, `    ssl_certificate_key /etc/letsencrypt/live/${d}/privkey.pem;`] : ['    listen 80;', '    listen [::]:80;']),
        `    server_name ${d};`,
        '',
        `    client_max_body_size ${i.maxBodyMB}m;`,
        ...(i.compress ? ['    gzip on;', '    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;'] : []),
        ...headers.map(([k, v]) => `    add_header ${k} "${v}" always;`),
        '',
        `    location ${p} {`,
        ...allowList(i).map((c) => `        allow ${c};`), ...(allowList(i).length ? ['        deny all;'] : []),
        `        proxy_pass ${up};  # keeps the path, so /app/x reaches the backend as /app/x`,
        '        proxy_http_version 1.1;',
        '        proxy_set_header Host $host;',
        '        proxy_set_header X-Real-IP $remote_addr;',
        '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
        '        proxy_set_header X-Forwarded-Proto $scheme;',
        '        proxy_set_header X-Forwarded-Host $host;',
        ...(i.websockets ? ['        proxy_set_header Upgrade $http_upgrade;', '        proxy_set_header Connection $connection_upgrade;'] : []),
        `        proxy_connect_timeout ${Math.min(i.timeoutSec, 75)}s;`,
        `        proxy_read_timeout ${i.timeoutSec}s;`,
        `        proxy_send_timeout ${i.timeoutSec}s;`,
        '    }',
        '}',
      ].join('\n')
    }
    case 'apache':
      return [
        '# Enable: a2enmod proxy proxy_http headers ssl rewrite' + (i.websockets ? ' proxy_wstunnel' : '') + (i.compress ? ' deflate' : ''),
        ...(i.tls ? [`<VirtualHost *:80>`, `    ServerName ${d}`, `    Redirect permanent / https://${d}/`, '</VirtualHost>', ''] : []),
        `<VirtualHost *:${i.tls ? 443 : 80}>`,
        `    ServerName ${d}`,
        ...(i.tls ? ['    SSLEngine on', `    SSLCertificateFile    /etc/letsencrypt/live/${d}/fullchain.pem`, `    SSLCertificateKeyFile /etc/letsencrypt/live/${d}/privkey.pem`] : []),
        `    LimitRequestBody ${i.maxBodyMB * 1024 * 1024}`,
        `    ProxyTimeout ${i.timeoutSec}`,
        '    ProxyPreserveHost On',
        '    RequestHeader set X-Forwarded-Proto "' + (i.tls ? 'https' : 'http') + '"',
        ...(i.securityHeaders ? SEC.map(([k, v]) => `    Header always set ${k} "${v}"`) : []),
        ...(i.hsts && i.tls ? [`    Header always set Strict-Transport-Security "${HSTS}"`] : []),
        ...(i.compress ? ['    AddOutputFilterByType DEFLATE text/html text/plain text/css application/json application/javascript'] : []),
        ...(allowList(i).length ? [`    <Location "${p}">`, `        Require ip ${allowList(i).join(' ')}`, '    </Location>'] : []),
        ...(i.websockets ? ['    RewriteEngine On', '    RewriteCond %{HTTP:Upgrade} =websocket [NC]', `    RewriteRule ^${p}(.*) ${up.replace(/^http/, 'ws')}${p}$1 [P,L]`] : []),
        `    ProxyPass ${p} ${up}${p}`,
        `    ProxyPassReverse ${p} ${up}${p}`,
        '</VirtualHost>',
      ].join('\n')
    case 'caddy': {
      const u = parseUpstream(up)
      const target = u ? `${u.scheme === 'https' ? 'https://' : ''}${u.host}:${u.port}` : up
      return [
        '# Caddyfile: HTTPS certificates, HTTP→HTTPS redirects, HTTP/2 and WebSockets are automatic',
        `${i.tls ? '' : 'http://'}${d} {`,
        ...(i.compress ? ['    encode zstd gzip'] : []),
        ...(i.securityHeaders || (i.hsts && i.tls) ? ['    header {', ...(i.securityHeaders ? SEC.map(([k, v]) => `        ${k} "${v}"`) : []), ...(i.hsts && i.tls ? [`        Strict-Transport-Security "${HSTS}"`] : []), '        -Server', '    }'] : []),
        `    request_body {`, `        max_size ${i.maxBodyMB}MB`, '    }',
        ...(allowList(i).length ? ['    @blocked not remote_ip ' + allowList(i).join(' '), '    respond @blocked 403'] : []),
        `    reverse_proxy ${p === '/' ? '' : `${p}* `}${target} {`,
        '        transport http {',
        `            read_timeout ${i.timeoutSec}s`,
        `            write_timeout ${i.timeoutSec}s`,
        '        }',
        '    }',
        '}',
      ].join('\n')
    }
    case 'traefik': {
      const u = parseUpstream(up)
      const s = i.service
      const mws = [...(i.securityHeaders || i.hsts ? [`${s}-headers`] : []), ...(i.compress ? [`${s}-compress`] : []), ...(allowList(i).length ? [`${s}-allow`] : []), `${s}-body`]
      return [
        '# docker-compose labels for the app service (Traefik v3 with a "websecure" entrypoint and a "le" certificate resolver)',
        `services:`,
        `  ${s}:`,
        '    labels:',
        '      - "traefik.enable=true"',
        `      - "traefik.http.routers.${s}.rule=Host(\`${d}\`)${p === '/' ? '' : ` && PathPrefix(\`${p.replace(/\/$/, '')}\`)`}"`,
        `      - "traefik.http.routers.${s}.entrypoints=${i.tls ? 'websecure' : 'web'}"`,
        ...(i.tls ? [`      - "traefik.http.routers.${s}.tls.certresolver=le"`] : []),
        `      - "traefik.http.services.${s}.loadbalancer.server.port=${u?.port ?? 80}"`,
        ...(i.securityHeaders ? [`      - "traefik.http.middlewares.${s}-headers.headers.contentTypeNosniff=true"`, `      - "traefik.http.middlewares.${s}-headers.headers.frameDeny=true"`, `      - "traefik.http.middlewares.${s}-headers.headers.referrerPolicy=strict-origin-when-cross-origin"`] : []),
        ...(i.hsts && i.tls ? [`      - "traefik.http.middlewares.${s}-headers.headers.stsSeconds=63072000"`, `      - "traefik.http.middlewares.${s}-headers.headers.stsIncludeSubdomains=true"`] : []),
        ...(i.compress ? [`      - "traefik.http.middlewares.${s}-compress.compress=true"`] : []),
        ...(allowList(i).length ? [`      - "traefik.http.middlewares.${s}-allow.ipallowlist.sourcerange=${allowList(i).join(',')}"`] : []),
        `      - "traefik.http.middlewares.${s}-body.buffering.maxRequestBodyBytes=${i.maxBodyMB * 1024 * 1024}"`,
        `      - "traefik.http.routers.${s}.middlewares=${mws.join(',')}"`,
        `# Timeouts are set on the entrypoint in Traefik's static config: entryPoints.websecure.transport.respondingTimeouts.readTimeout=${i.timeoutSec}s`,
        '# WebSockets work without extra configuration.',
      ].join('\n')
    }
    case 'haproxy': {
      const u = parseUpstream(up)
      return [
        'frontend fe_https',
        ...(i.tls ? [`    bind :443 ssl crt /etc/haproxy/certs/${d}.pem alpn h2,http/1.1`, '    bind :80', '    http-request redirect scheme https unless { ssl_fc }'] : ['    bind :80']),
        `    acl host_app hdr(host) -i ${d}`,
        ...(p !== '/' ? [`    acl path_app path_beg ${p}`] : []),
        ...(allowList(i).length ? [`    acl allowed src ${allowList(i).join(' ')}`, '    http-request deny unless allowed'] : []),
        `    http-request deny deny_status 413 if { req.body_size gt ${i.maxBodyMB * 1024 * 1024} }`,
        '    option forwardfor',
        `    http-request set-header X-Forwarded-Proto ${i.tls ? 'https' : 'http'}`,
        ...(i.securityHeaders ? SEC.map(([k, v]) => `    http-response set-header ${k} "${v}"`) : []),
        ...(i.hsts && i.tls ? [`    http-response set-header Strict-Transport-Security "${HSTS}"`] : []),
        ...(i.compress ? ['    compression algo gzip', '    compression type text/html text/plain text/css application/json application/javascript'] : []),
        `    use_backend be_app if host_app${p !== '/' ? ' path_app' : ''}`,
        '',
        'backend be_app',
        '    timeout connect 5s',
        `    timeout server ${i.timeoutSec}s`,
        ...(i.websockets ? [`    timeout tunnel ${Math.max(i.timeoutSec, 3600)}s`] : []),
        `    server app1 ${u?.host ?? '127.0.0.1'}:${u?.port ?? 80} check${u?.scheme === 'https' ? ' ssl verify required ca-file /etc/ssl/certs/ca-certificates.crt' : ''}`,
      ].join('\n')
    }
    case 'iis':
      return [
        '<!-- IIS with URL Rewrite and Application Request Routing (ARR) installed.',
        '     Enable the proxy: IIS Manager → server → Application Request Routing Cache → Server Proxy Settings → Enable proxy. -->',
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<configuration>',
        '  <system.webServer>',
        '    <rewrite>',
        '      <rules>',
        ...(i.tls ? ['        <rule name="HTTP to HTTPS" stopProcessing="true">', '          <match url="(.*)" />', '          <conditions><add input="{HTTPS}" pattern="off" /></conditions>', '          <action type="Redirect" url="https://{HTTP_HOST}/{R:1}" redirectType="Permanent" />', '        </rule>'] : []),
        '        <rule name="Reverse proxy" stopProcessing="true">',
        `          <match url="^${p === '/' ? '' : p.slice(1)}(.*)" />`,
        `          <action type="Rewrite" url="${up}${p}{R:1}" />`,
        '          <serverVariables>',
        '            <set name="HTTP_X_FORWARDED_PROTO" value="' + (i.tls ? 'https' : 'http') + '" />',
        '          </serverVariables>',
        '        </rule>',
        '      </rules>',
        '    </rewrite>',
        '    <security>',
        `      <requestFiltering><requestLimits maxAllowedContentLength="${i.maxBodyMB * 1024 * 1024}" /></requestFiltering>`,
        ...(allowList(i).length ? ['      <ipSecurity allowUnlisted="false">', ...allowList(i).map((c) => { const [ip, bits] = c.split('/'); return `        <add ipAddress="${ip}"${bits ? ` subnetMask="${maskOf(Number(bits))}"` : ''} allowed="true" />` }), '      </ipSecurity>'] : []),
        '    </security>',
        ...(i.securityHeaders || (i.hsts && i.tls) ? ['    <httpProtocol>', '      <customHeaders>', ...(i.securityHeaders ? SEC.map(([k, v]) => `        <add name="${k}" value="${v}" />`) : []), ...(i.hsts && i.tls ? [`        <add name="Strict-Transport-Security" value="${HSTS}" />`] : []), '      </customHeaders>', '    </httpProtocol>'] : []),
        ...(i.websockets ? ['    <webSocket enabled="true" />'] : []),
        '  </system.webServer>',
        '</configuration>',
        `<!-- Allow the server variable: URL Rewrite → View Server Variables → Add HTTP_X_FORWARDED_PROTO. Set the ARR timeout to ${i.timeoutSec} seconds in Server Proxy Settings. -->`,
      ].join('\n')
  }
}

function maskOf(bits: number) {
  const m = bits === 0 ? 0 : (2 ** 32 - 2 ** (32 - bits))
  return [24, 16, 8, 0].map((s) => Math.floor(m / 2 ** s) % 256).join('.')
}

export const FILES: Record<Server, string> = { nginx: 'app.conf', apache: 'app.conf', caddy: 'Caddyfile', traefik: 'docker-compose.labels.yml', haproxy: 'haproxy.cfg', iis: 'web.config' }

export function commands(i: Inputs): string {
  const d = i.domain.trim()
  switch (i.server) {
    case 'nginx': return [`sudo cp ${FILES.nginx} /etc/nginx/sites-available/${d}.conf && sudo ln -s /etc/nginx/sites-available/${d}.conf /etc/nginx/sites-enabled/`, ...(i.tls ? [`sudo certbot certonly --nginx -d ${d}`] : []), 'sudo nginx -t && sudo systemctl reload nginx', `curl -I https://${d}`].join('\n')
    case 'apache': return [`sudo cp ${FILES.apache} /etc/apache2/sites-available/${d}.conf && sudo a2ensite ${d}`, ...(i.tls ? [`sudo certbot certonly --apache -d ${d}`] : []), 'sudo apachectl configtest && sudo systemctl reload apache2'].join('\n')
    case 'caddy': return ['sudo cp Caddyfile /etc/caddy/Caddyfile', 'caddy validate --config /etc/caddy/Caddyfile', 'sudo systemctl reload caddy'].join('\n')
    case 'traefik': return ['docker compose up -d', 'docker compose logs -f traefik'].join('\n')
    case 'haproxy': return ['haproxy -c -f /etc/haproxy/haproxy.cfg', 'sudo systemctl reload haproxy'].join('\n')
    case 'iis': return ['# Install URL Rewrite and Application Request Routing from https://www.iis.net/downloads', '# then copy web.config into the site root and test:', `Invoke-WebRequest https://${d} -Method Head`].join('\n')
  }
}
