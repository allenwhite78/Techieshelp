import { describe, expect, it } from 'vitest'
import { calculate, commands } from './MtuMss.logic'

describe('MTU & MSS', () => {
  it('plain Ethernet gives the classic 1460', () => {
    expect(calculate(1500, [], false)).toMatchObject({ mtu: 1500, mss4: 1460, mss6: 1440, ping4: 1472 })
  })
  it('PPPoE drops to 1492 / 1452', () => {
    expect(calculate(1500, ['pppoe'], false)).toMatchObject({ mtu: 1492, mss4: 1452 })
  })
  it('WireGuard over IPv6 gives its default 1420', () => {
    expect(calculate(1500, ['wireguard6'], false).mtu).toBe(1420)
  })
  it('stacks layers, repeats MPLS and allows for TCP options', () => {
    expect(calculate(1500, ['mpls', 'mpls', 'gre'], true)).toMatchObject({ overhead: 32, mtu: 1468, mss4: 1416 })
  })
  it('warns when IPv6 would break, and about lone NAT-T', () => {
    expect(calculate(1300, ['vxlan'], false).warnings[0]).toMatch(/1280/)
    expect(calculate(1500, ['nat-t'], false).warnings).toContain('NAT traversal only applies to IPsec.')
  })
  it('writes the clamp into the commands', () => {
    expect(commands(calculate(1500, ['ipsec-cbc', 'nat-t'], false))).toContain('ip tcp adjust-mss 1375')
  })
  it('OpenVPN with AES-GCM adds 52 bytes over IPv4', () => {
    expect(calculate(1500, ['openvpn-udp'], false).mtu).toBe(1448)
  })
})
