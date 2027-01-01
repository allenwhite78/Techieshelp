import { describe, expect, it } from 'vitest'
import { DEFAULTS, check, commands, generate, parseUpstream, type Server } from './ReverseProxy.logic'

describe('reverse proxy generator', () => {
  it('nginx: TLS, redirect, forwarded headers and WebSockets', () => {
    const c = generate(DEFAULTS)
    expect(c).toContain('return 301 https://$host$request_uri;')
    expect(c).toContain('proxy_pass http://127.0.0.1:3000;')
    expect(c).toContain('proxy_set_header X-Forwarded-Proto $scheme;')
    expect(c).toContain('proxy_set_header Connection $connection_upgrade;')
    expect(c).toContain('client_max_body_size 50m;')
    expect(c).toContain('Strict-Transport-Security')
  })
  it('allow list and sub-path', () => {
    const c = generate({ ...DEFAULTS, path: '/grafana', allow: '10.0.0.0/8, 192.0.2.5' })
    expect(c).toContain('location /grafana/ {')
    expect(c).toContain('allow 10.0.0.0/8;')
    expect(c).toContain('deny all;')
    const iis = generate({ ...DEFAULTS, server: 'iis', allow: '10.0.0.0/8' })
    expect(iis).toContain('<add ipAddress="10.0.0.0" subnetMask="255.0.0.0" allowed="true" />')
  })
  it('every server produces config and install commands', () => {
    for (const server of ['nginx', 'apache', 'caddy', 'traefik', 'haproxy', 'iis'] as Server[]) {
      expect(generate({ ...DEFAULTS, server }).length).toBeGreaterThan(100)
      expect(commands({ ...DEFAULTS, server }).length).toBeGreaterThan(10)
    }
    expect(generate({ ...DEFAULTS, server: 'traefik' })).toContain('traefik.http.services.app.loadbalancer.server.port=3000')
    expect(generate({ ...DEFAULTS, server: 'caddy' })).toContain('reverse_proxy 127.0.0.1:3000 {')
  })
  it('validates input', () => {
    expect(parseUpstream('http://[::1]:8080')).toEqual({ scheme: 'http', host: '[::1]', port: 8080 })
    expect(parseUpstream('ftp://x')).toBeNull()
    expect(check({ ...DEFAULTS, domain: 'not a domain' }).map((x) => x.field)).toEqual(['domain'])
    expect(check({ ...DEFAULTS, path: 'app' }).map((x) => x.field)).toEqual(['path'])
    expect(check({ ...DEFAULTS, allow: '10.0.0.0/8; rm -rf' }).map((x) => x.field)).toEqual(['allow'])
    expect(check(DEFAULTS)).toEqual([])
  })

  it('gets the certificate before enabling the site', () => {
    const c = commands({ ...DEFAULTS, server: 'nginx', tls: true })
    expect(c.indexOf('certbot')).toBeLessThan(c.indexOf('sites-enabled'))
  })
  it('puts the IIS XML declaration first and names the locked sections', () => {
    const c = generate({ ...DEFAULTS, server: 'iis', websockets: true, allow: '10.0.0.0/8' })
    expect(c.startsWith('<?xml')).toBe(true)
    expect(c).toContain('system.webServer/security/ipSecurity')
  })
  it('enforces the Apache upload limit on proxied requests, and 0 means no limit', () => {
    expect(generate({ ...DEFAULTS, server: 'apache', maxBodyMB: 50 })).toContain('-gt 52428800')
    expect(generate({ ...DEFAULTS, server: 'apache', maxBodyMB: 0 })).not.toContain('Content-Length')
    expect(generate({ ...DEFAULTS, server: 'haproxy', maxBodyMB: 0 })).not.toContain('req.body_size')
  })
  it('limits the HAProxy allow list to this site', () => {
    expect(generate({ ...DEFAULTS, server: 'haproxy', allow: '10.0.0.0/8' })).toContain('deny if host_app !allowed')
  })
  it('handles wildcard domains', () => {
    const w = { ...DEFAULTS, domain: '*.example.com', tls: true }
    expect(generate({ ...w, server: 'traefik' })).toContain('HostRegexp(')
    expect(generate({ ...w, server: 'haproxy' })).toContain('hdr_end(host) -i .example.com')
    expect(generate({ ...w, server: 'apache' })).toContain('ServerAlias *.example.com')
    expect(generate({ ...w, server: 'nginx' })).toContain('/live/example.com/')
  })
  it('rejects addresses that are not real', () => {
    expect(check({ ...DEFAULTS, allow: '10.0.0.999' }).length).toBeGreaterThan(0)
    expect(check({ ...DEFAULTS, allow: '10.0.0.0/33' }).length).toBeGreaterThan(0)
    expect(check({ ...DEFAULTS, allow: '10.0.0.0/8, 2001:db8::/32' })).toEqual([])
  })
})
