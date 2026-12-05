import { describe, expect, it } from 'vitest'
import { DEFAULTS, bpf, check, display, pktmon, tcpdump } from './PacketFilter.logic'

describe('packet capture filters', () => {
  it('default: TCP 443 to or from a host, no SSH', () => {
    expect(bpf(DEFAULTS)).toBe('tcp and host 192.0.2.10 and port 443 and not port 22')
    expect(display(DEFAULTS)).toBe('tcp && ip.addr == 192.0.2.10 && tcp.port == 443 && !(tcp.port == 22)')
    expect(tcpdump(DEFAULTS)).toBe("sudo tcpdump -i eth0 -nn -v 'tcp and host 192.0.2.10 and port 443 and not port 22'")
  })
  it('multiple hosts, ranges, direction and SYN', () => {
    const i = { ...DEFAULTS, hosts: '192.0.2.10, 192.0.2.11', hostDir: 'dst' as const, ports: '80 8000-8080', synOnly: true, excludeSsh: false }
    expect(bpf(i)).toBe('tcp and (dst host 192.0.2.10 or dst host 192.0.2.11) and (port 80 or portrange 8000-8080) and tcp[tcpflags] & (tcp-syn|tcp-ack) == tcp-syn')
    expect(display(i)).toContain('tcp.port in {8000..8080}')
    expect(display(i)).toContain('ip.dst == 192.0.2.10')
  })
  it('writes to a file with a count', () => {
    expect(tcpdump({ ...DEFAULTS, count: 1000, file: 'web.pcap' })).toBe("sudo tcpdump -i eth0 -nn -c 1000 -w web.pcap 'tcp and host 192.0.2.10 and port 443 and not port 22'")
  })
  it('pktmon uses its own filter syntax', () => {
    const p = pktmon(DEFAULTS)
    expect(p).toContain('pktmon filter add 192-0-2-10-443 -i 192.0.2.10 -t TCP -p 443')
    expect(p).toContain('pktmon etl2pcap')
  })
  it('validates', () => {
    expect(check({ ...DEFAULTS, ports: '70000' }).map((x) => x.field)).toEqual(['ports'])
    expect(check({ ...DEFAULTS, hosts: 'bad host!' }).map((x) => x.field)).toEqual(['hosts'])
    expect(check({ ...DEFAULTS, proto: 'udp', synOnly: true }).map((x) => x.field)).toEqual(['proto'])
    expect(check({ ...DEFAULTS, iface: "eth0'; rm -rf /" }).map((x) => x.field)).toEqual(['iface'])
    expect(check(DEFAULTS)).toEqual([])
  })
})
