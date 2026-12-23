import { describe, expect, it } from 'vitest'
import { DEFAULTS, PLATFORMS, check, config, psk, type Platform } from './VpnTunnel.logic'

const errors = (i = DEFAULTS) => check(i).filter((x) => x.level === 'error').map((x) => x.msg)

describe('VPN tunnel builder', () => {
  it('the default Azure ↔ FortiGate pair is valid and matches', () => {
    expect(errors()).toEqual([])
    const az = config(DEFAULTS, 'a')
    expect(az).toContain('-IkeEncryption GCMAES256 -IkeIntegrity SHA384 -DhGroup ECP384 -IpsecEncryption GCMAES256 -IpsecIntegrity GCMAES256 -PfsGroup ECP384 -SALifeTimeSeconds 3600')
    const fg = config(DEFAULTS, 'b')
    expect(fg).toContain('set proposal aes256gcm-prfsha384')
    expect(fg).toContain('set dhgrp 20')
    expect(fg).toContain('set src-subnet 192.168.10.0/24')
    expect(fg).toContain('set dst-subnet 10.10.0.0/16')
  })
  it('flags platform limits', () => {
    expect(errors({ ...DEFAULTS, dh: 21 })).toContain('Azure VPN Gateway doesn’t support DH group 21 for phase 1.')
    expect(errors({ ...DEFAULTS, p1Life: 3600 })[0]).toMatch(/fixed IKE SA lifetime of 28800/)
    expect(errors({ ...DEFAULTS, a: { ...DEFAULTS.a, platform: 'aws' }, pfs: 0 })).toContain('AWS Site-to-Site VPN always uses PFS; choose a phase 2 DH group.')
    expect(errors({ ...DEFAULTS, ike: 1 })).toContain('AES-GCM in phase 1 needs IKEv2.')
    expect(errors({ ...DEFAULTS, b: { ...DEFAULTS.b, subnets: '10.10.0.0/16' } })).toContain('10.10.0.0/16 is on both sides. The networks at each end must not overlap.')
  })
  it('every platform generates config on both ends', () => {
    for (const p of Object.keys(PLATFORMS) as Platform[]) {
      const i = { ...DEFAULTS, a: { ...DEFAULTS.a, platform: p }, b: { ...DEFAULTS.b, platform: 'strongswan' as Platform } }
      expect(config(i, 'a').length).toBeGreaterThan(100)
    }
    const sw = config({ ...DEFAULTS, b: { ...DEFAULTS.b, platform: 'strongswan' } }, 'b')
    expect(sw).toContain('proposals = aes256gcm16-prfsha384-ecp384')
    expect(sw).toContain('esp_proposals = aes256gcm16-ecp384')
    const ci = config({ ...DEFAULTS, b: { ...DEFAULTS.b, platform: 'cisco' }, p2Enc: 'aes256' }, 'b')
    expect(ci).toContain('crypto ipsec transform-set TS-azure-hub esp-aes 256 esp-sha256-hmac')
    expect(ci).toContain('ip route 10.10.0.0 255.255.0.0 Tunnel10')
  })
  it('generates a strong pre-shared key', () => {
    const k = psk()
    expect(k).toMatch(/^[A-Za-z0-9]{40}$/)
    expect(psk()).not.toBe(k)
  })
})

describe('addresses', () => {
  const errs = (a: string, b: string, ip = '203.0.113.10') => check({ ...DEFAULTS, a: { ...DEFAULTS.a, subnets: a, publicIp: ip }, b: { ...DEFAULTS.b, subnets: b } }).filter((x) => x.level === 'error').map((x) => x.msg)
  it('finds networks that overlap without being the same', () => {
    expect(errs('10.0.0.0/8', '192.168.1.0/24, 10.20.0.0/16')).toEqual(['10.0.0.0/8 and 10.20.0.0/16 overlap. The networks at each end must not.'])
    expect(errs('10.1.0.0/16', '10.2.0.0/16')).toEqual([])
  })
  it('refuses addresses that can’t exist', () => {
    expect(errs('10.1.0.0/16', '10.2.0.0/33').join()).toMatch(/CIDR/)
    expect(errs('10.1.0.0/16', '10.2.0.0/16', '203.0.113.300').join()).toMatch(/public IPv4/)
  })
})
