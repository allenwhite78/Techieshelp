import { describe, expect, it } from 'vitest'
import { DEFAULTS, authorizedKey, check, config, explainAk, keygen } from './SshConfig.logic'

describe('SSH config builder', () => {
  it('writes hosts first and Host * last', () => {
    const c = config(DEFAULTS)
    expect(c.indexOf('Host bastion')).toBeLessThan(c.indexOf('Host *'))
    expect(c).toContain('Host web1\n    HostName 10.0.1.10\n    User alice\n    IdentityFile ~/.ssh/id_ed25519\n    ProxyJump bastion')
    expect(c).toContain('LocalForward 5432 localhost:5432')
    expect(c).toContain('ServerAliveInterval 60')
    expect(c).not.toContain('Port 22')
  })
  it('keygen and authorized_keys', () => {
    expect(keygen(DEFAULTS)).toContain('ssh-keygen -t ed25519 -a 100 -C "alice@laptop-2026" -f ~/.ssh/id_ed25519')
    expect(keygen({ ...DEFAULTS, keyType: 'rsa' })).toContain('-f ~/.ssh/id_rsa')
    expect(authorizedKey(DEFAULTS)).toBe('restrict,pty,from="192.0.2.0/24" ssh-ed25519 AAAA…your-public-key… alice@laptop-2026')
    expect(authorizedKey({ ...DEFAULTS, akCommand: '/usr/local/bin/backup', akExpiry: '20271231' })).toBe('restrict,from="192.0.2.0/24",command="/usr/local/bin/backup",expiry-time="20271231" ssh-ed25519 AAAA…your-public-key… alice@laptop-2026')
  })
  it('validates', () => {
    expect(check(DEFAULTS)).toEqual([])
    const h = DEFAULTS.hosts
    expect(check({ ...DEFAULTS, hosts: [...h, { ...h[0] }] })[0].msg).toMatch(/used twice/)
    expect(check({ ...DEFAULTS, hosts: [{ ...h[0], jump: 'bastion' }] })[0].msg).toMatch(/itself/)
    expect(check({ ...DEFAULTS, hosts: [{ ...h[0], localForward: '5432' }] })[0].msg).toMatch(/localport/)
    expect(check({ ...DEFAULTS, akCommand: 'x"; rm' })[0].field).toBe('akCommand')
  })
})

describe('checked against OpenSSH 9.6', () => {
  const host = (p: Partial<(typeof DEFAULTS)['hosts'][0]>) => check({ ...DEFAULTS, hosts: [{ ...DEFAULTS.hosts[0], ...p }] }).length
  it('refuses ports and tokens that ssh refuses', () => {
    expect(host({ localForward: '99999:localhost:80' })).toBe(1)
    expect(host({ localForward: '8080:localhost:0' })).toBe(1)
    expect(host({ localForward: '8080:localhost:80' })).toBe(0)
    expect(host({ jump: 'b:99999' })).toBe(1)
    expect(host({ jump: 'a@b:2222' })).toBe(0)
    expect(host({ hostname: '%z.example.com' })).toBe(1)
    expect(host({ hostname: '%h.example.com' })).toBe(0)
  })
  it('refuses key options that would stop sshd accepting the key', () => {
    const ak = (p: Partial<typeof DEFAULTS>) => check({ ...DEFAULTS, ...p }).length
    for (const akFrom of ['192.0.2.5/24', '192.0.2.0/33', '2001:db8::1/32']) expect(ak({ akFrom }), akFrom).toBe(1)
    for (const akFrom of ['192.0.2.0/24', '192.0.2.5/32', '2001:db8::/32', '*.contoso.com', '10.0.0.0/8,!10.1.0.0/16']) expect(ak({ akFrom }), akFrom).toBe(0)
    for (const akExpiry of ['20271399', '20270229']) expect(ak({ akExpiry }), akExpiry).toBe(1)
    expect(ak({ akExpiry: '202712312359' })).toBe(0)
    expect(ak({ akPortForward: '*.lab:22' })).toBe(1)
    expect(ak({ akPortForward: 'db1:*' })).toBe(0)
  })
  it('says when the key expires and that remote forwarding comes back too', () => {
    const t = explainAk({ ...DEFAULTS, akExpiry: '20271231', akPortForward: 'db1:5432' }).join('\n')
    expect(t).toContain('at the start of 20271231')
    expect(t).toContain('permitlisten')
  })
})
