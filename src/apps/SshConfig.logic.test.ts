import { describe, expect, it } from 'vitest'
import { DEFAULTS, authorizedKey, check, config, keygen } from './SshConfig.logic'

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
