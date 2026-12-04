import { describe, expect, it } from 'vitest'
import { DEFAULTS, asa, awsSg, azureNsg, iptables, nftables, parseAddrs, parsePorts, pf, ufw, validate, windows } from './Firewall.logic'

const R = { ...DEFAULTS, name: 'web', src: '198.51.100.0/24', dst: '10.0.1.10', ports: '443, 8000-8100' }

describe('firewall translator', () => {
  it('parses addresses and ports', () => {
    expect(parseAddrs('any').ok).toEqual([{ any: true }])
    expect(parseAddrs('10.0.0.0/8, 1.2.3.4')).toEqual({ ok: [{ any: false, ip: '10.0.0.0', prefix: 8 }, { any: false, ip: '1.2.3.4', prefix: 32 }], bad: [] })
    expect(parseAddrs('300.1.1.1').bad).toEqual(['300.1.1.1'])
    expect(parsePorts('22, 8000-8100, 99999').bad).toEqual(['99999'])
    expect(validate({ ...R, ports: 'abc' }).ports).toBeDefined()
    expect(validate(R)).toEqual({})
  })
  it('renders each platform', () => {
    expect(iptables(R)).toContain('iptables -A INPUT -p tcp -s 198.51.100.0/24 -d 10.0.1.10 -m multiport --dports 443,8000:8100')
    expect(nftables(R)).toContain('nft add rule inet filter input ip saddr 198.51.100.0/24 ip daddr 10.0.1.10 tcp dport { 443, 8000-8100 } accept comment "web"')
    expect(ufw(R)).toContain("ufw allow proto tcp from 198.51.100.0/24 to 10.0.1.10 port 443,8000:8100 comment 'web'")
    expect(windows(R)).toContain('-LocalPort 443,8000-8100')
    expect(windows(R)).toContain("-RemoteAddress '198.51.100.0/24'")
    expect(asa(R)).toContain('access-list OUTSIDE_IN extended permit tcp 198.51.100.0 255.255.255.0 host 10.0.1.10 range 8000 8100')
    expect(pf(R)).toContain('pass in quick proto tcp from 198.51.100.0/24 to 10.0.1.10 port { 443, 8000:8100 } keep state label "web"')
    expect(azureNsg(R)).toContain('--destination-port-ranges 443 8000-8100')
    expect(awsSg(R)).toContain("IpProtocol=tcp,FromPort=8000,ToPort=8100,IpRanges=[{CidrIp=198.51.100.0/24")
  })
  it('handles deny on AWS with a network ACL, and NAT', () => {
    expect(awsSg({ ...R, action: 'deny' })).toContain('create-network-acl-entry')
    const nat = { ...R, nat: true }
    expect(iptables(nat)).toContain('-j DNAT --to-destination 10.0.1.10:443')
    expect(asa(nat)).toContain('nat (inside,outside) static 203.0.113.10 service tcp 443 443')
    expect(pf(nat)).toContain('rdr pass on $ext_if proto tcp from any to 203.0.113.10 port 443 -> 10.0.1.10 port 443')
  })
})
