import type { Sheet } from '../types'

/** Rows are computed, not typed, so the maths can't contain a typo. */
const mask = (p: number) => [24, 16, 8, 0].map((s) => ((p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0) >>> s) & 255).join('.')
const wildcard = (p: number) => mask(p).split('.').map((o) => 255 - Number(o)).join('.')
const n = (x: number) => x.toLocaleString('en-GB')
const rows = [8, 12, 16, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32].map((p) => {
  const total = 2 ** (32 - p)
  const usable = p === 32 ? 1 : p === 31 ? 2 : total - 2
  return [`/${p}`, mask(p), wildcard(p), n(total), p >= 31 ? `${n(usable)} (RFC 3021 / host)` : n(usable), p >= 24 ? n(256 / total >= 1 ? 256 / total : 1) : '—']
})

export const sheet: Sheet = {
  slug: 'subnetting-cidr',
  title: 'Subnetting and CIDR cheat sheet',
  area: 'networking',
  summary: 'Every common prefix with its mask, wildcard and host count, private ranges, cloud reserved addresses and IPv6 sizes.',
  description: 'Subnet masks, wildcards and host counts for every common CIDR prefix, plus private and special IPv4 ranges, Azure and AWS reserved IPs and IPv6 sizes.',
  inShort:
    'A CIDR prefix such as /24 says how many leading bits are the network; the rest are hosts. A subnet has 2^(32 − prefix) addresses, and two of them (network and broadcast) are not usable for hosts, except /31 and /32. Azure and AWS each reserve five addresses in every subnet.',
  version: '1.0',
  checked: '2026-12-08',
  pages: 1,
  tools: ['cidr-subnet-planner'],
  articles: ['subnet-planning-azure-aws-guide'],
  walkthroughs: ['nat-port-forwarding', 'azure-hub-spoke-packet-path'],
  sheets: ['common-ports', 'osi-tcp-ip-models'],
  sources: [
    { title: 'RFC 4632: Classless Inter-domain Routing (CIDR)', url: 'https://www.rfc-editor.org/rfc/rfc4632' },
    { title: 'RFC 1918: Address Allocation for Private Internets', url: 'https://www.rfc-editor.org/rfc/rfc1918' },
    { title: 'RFC 6890: Special-Purpose IP Address Registries', url: 'https://www.rfc-editor.org/rfc/rfc6890' },
    { title: 'RFC 3021: Using 31-Bit Prefixes on IPv4 Point-to-Point Links', url: 'https://www.rfc-editor.org/rfc/rfc3021' },
    { title: 'Azure Virtual Network FAQ: reserved IP addresses', url: 'https://learn.microsoft.com/azure/virtual-network/virtual-networks-faq' },
    { title: 'AWS VPC: subnet CIDR blocks', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html' },
    { title: 'RFC 4291: IP Version 6 Addressing Architecture', url: 'https://www.rfc-editor.org/rfc/rfc4291' },
  ],
  faqs: [
    { question: 'How many usable hosts are in a /24?', answer: 'A /24 has 256 addresses. The first is the network address and the last is the broadcast address, so 254 are usable for hosts. In an Azure or AWS subnet five are reserved, leaving 251.' },
    { question: 'Why can a /31 be used on a point-to-point link?', answer: 'RFC 3021 lets a /31 carry two hosts with no network or broadcast address, because a point-to-point link only ever has two ends. Many routers and firewalls support it; check yours before relying on it.' },
    { question: 'Which IPv4 ranges are private?', answer: 'RFC 1918 reserves 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. 100.64.0.0/10 is shared address space for carrier-grade NAT and should not be used as if it were private.' },
    { question: 'What size subnet should IPv6 use?', answer: 'A /64 per subnet. Stateless address autoconfiguration (SLAAC) relies on a 64-bit interface identifier, so smaller subnets break it. A site usually gets a /48 or /56.' },
  ],
  blocks: [
    { kind: 'table', title: 'IPv4 prefixes', columns: ['Prefix', 'Subnet mask', 'Wildcard', 'Addresses', 'Usable hosts', 'Per /24'], rows, mono: [0, 1, 2], wide: true, note: 'Usable hosts = addresses − 2 (network and broadcast). Wildcard masks are used by Cisco ACLs and OSPF.' },
    {
      kind: 'table',
      title: 'Special IPv4 ranges',
      columns: ['Range', 'Use'],
      mono: [0],
      rows: [
        ['10.0.0.0/8', 'Private (RFC 1918)'],
        ['172.16.0.0/12', 'Private (RFC 1918): 172.16.0.0 to 172.31.255.255'],
        ['192.168.0.0/16', 'Private (RFC 1918)'],
        ['100.64.0.0/10', 'Shared address space for carrier-grade NAT (RFC 6598)'],
        ['169.254.0.0/16', 'Link-local (APIPA when DHCP fails)'],
        ['127.0.0.0/8', 'Loopback'],
        ['192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24', 'Documentation only (RFC 5737)'],
        ['224.0.0.0/4', 'Multicast'],
        ['0.0.0.0/8', '“This network”; 0.0.0.0/0 means any address in routes'],
      ],
    },
    {
      kind: 'kv',
      title: 'Cloud reserved addresses (per subnet)',
      items: [
        { k: 'Azure', v: 'Five: network address, .1 default gateway, .2 and .3 Azure DNS, and the broadcast address. Smallest subnet: /29.' },
        { k: 'AWS', v: 'Five: network address, .1 VPC router, .2 Amazon DNS, .3 reserved for future use, and the last address. Subnets: /16 to /28.' },
        { k: 'Google Cloud', v: 'Four: network, gateway (.1), second-to-last and broadcast.' },
      ],
    },
    {
      kind: 'kv',
      title: 'Quick maths',
      items: [
        { k: 'Addresses', v: '2^(32 − prefix). Each bit you add to the prefix halves the subnet.' },
        { k: 'Block size', v: '256 − the interesting mask octet. /27 → 256 − 224 = 32, so subnets start at .0, .32, .64…' },
        { k: 'Split a /24', v: '2 × /25, 4 × /26, 8 × /27, 16 × /28' },
        { k: 'Supernet', v: 'Two adjacent /24s with an even third octet (e.g. 10.1.2.0 and 10.1.3.0) summarise to a /23.' },
      ],
    },
    {
      kind: 'table',
      title: 'IPv6 sizes and ranges',
      columns: ['Prefix', 'Meaning'],
      mono: [0],
      rows: [
        ['/64', 'One subnet (required for SLAAC)'],
        ['/56', '256 subnets: a common home or small-site allocation'],
        ['/48', '65,536 subnets: a common site allocation'],
        ['fe80::/10', 'Link-local, on every interface'],
        ['fc00::/7', 'Unique local addresses (fd00::/8 in practice), the private-range equivalent'],
        ['2000::/3', 'Global unicast'],
        ['::1/128', 'Loopback'],
        ['2001:db8::/32', 'Documentation only'],
      ],
    },
    {
      kind: 'gotchas',
      title: 'Gotchas',
      items: [
        '172.16.0.0/12 stops at 172.31.255.255: 172.32.x.x is public.',
        'Plan cloud address space so VNets/VPCs you may peer never overlap; peering fails on overlap.',
        'A /31 has no broadcast address and only works on point-to-point links that support RFC 3021.',
        'Don’t use 100.64.0.0/10 as private space: carriers and some cloud services already use it.',
      ],
    },
  ],
}
