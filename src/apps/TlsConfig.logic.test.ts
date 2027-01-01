import { describe, expect, it } from 'vitest'
import { DEFAULTS, LEVELS, generate, testCommands, type Server, type Level } from './TlsConfig.logic'

describe('TLS config generator', () => {
  it('intermediate Nginx has TLS 1.2+1.3, the cipher list and no DHE', () => {
    const c = generate(DEFAULTS)
    expect(c).toContain('ssl_protocols TLSv1.2 TLSv1.3;')
    expect(c).toContain('ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:')
    expect(c).not.toMatch(/dhparam|:DHE-/)
    expect(c).toContain('max-age=63072000"')
    expect(c).not.toContain('ssl_stapling')
  })
  it('modern is TLS 1.3 only with no cipher list', () => {
    const c = generate({ ...DEFAULTS, level: 'modern' })
    expect(c).toContain('ssl_protocols TLSv1.3;')
    expect(c).not.toContain('ssl_ciphers')
    expect(generate({ ...DEFAULTS, level: 'modern', server: 'apache' })).toContain('SSLProtocol             -all +TLSv1.3')
  })
  it('IIS turns off old protocols and uses IANA suite names', () => {
    const c = generate({ ...DEFAULTS, server: 'iis' })
    expect(c).toContain('TLS 1.0\\$side" -Name Enabled -Value 0')
    expect(c).toContain('TLS 1.2\\$side" -Name Enabled -Value 1')
    expect(c).toContain('"TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256"')
    expect(c).not.toContain('DHE-RSA')
  })
  it('every server and level produces output, preload adds includeSubDomains', () => {
    for (const server of ['nginx', 'apache', 'haproxy', 'caddy', 'iis', 'traefik'] as Server[])
      for (const level of Object.keys(LEVELS) as Level[]) expect(generate({ ...DEFAULTS, server, level }).length).toBeGreaterThan(80)
    expect(generate({ ...DEFAULTS, hstsPreload: true })).toContain('includeSubDomains; preload')
    expect(testCommands(DEFAULTS)).toContain('www.example.com:443')
  })

  it('lowers the security level for the old profile, and gives Traefik only names Go knows', () => {
    expect(generate({ ...DEFAULTS, server: 'nginx', level: 'old' })).toContain('@SECLEVEL=0:')
    expect(generate({ ...DEFAULTS, server: 'nginx', level: 'intermediate' })).not.toContain('SECLEVEL')
    const t = generate({ ...DEFAULTS, server: 'traefik', level: 'old' })
    expect(t).not.toMatch(/ECDHE_\w+_WITH_AES_256_CBC_SHA384|TLS_RSA_WITH_AES_256_CBC_SHA256/)
  })
})
