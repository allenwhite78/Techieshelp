import type { Scene } from '../../walkthroughs/types'

/** G2 DNS and DHCP: an authorised DHCP server gives clients an address, gateway and DNS settings; the DC's DNS answers local names and forwards the rest. */
export const dnsDhcpScene: Scene = {
  slug: 'guide-dns-dhcp',
  title: 'DNS and DHCP on Windows Server',
  summary: 'The DHCP server, authorised in Active Directory, gives each client an address, the gateway, the DNS server and the DNS suffix. The domain controller’s DNS answers names in the domain and sends everything else to the forwarders.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'clients', kind: 'net:user', label: 'Clients', sublabel: '{{subnet}}', x: 40, y: 200, w: 230, h: 104 },
    { id: 'dhcp', kind: 'net:server', label: '{{dhcpServer}}', sublabel: 'DHCP · authorised', x: 450, y: 60, w: 270, h: 104 },
    { id: 'dns', kind: 'net:server', label: 'Domain controller', sublabel: 'DNS {{dnsServer}}', x: 450, y: 340, w: 270, h: 104 },
    { id: 'ad', kind: 'net:database', label: 'Active Directory', sublabel: '{{domainName}}', x: 880, y: 60, w: 230, h: 104 },
    { id: 'internet', kind: 'net:cloud', label: 'Forwarders', sublabel: 'internet names', x: 880, y: 340, w: 230, h: 104 },
  ],
  edges: [
    { id: 'lease', from: 'dhcp', to: 'clients', kind: 'net:flow', route: 'straight', text: 'address + options' },
    { id: 'auth', from: 'dhcp', to: 'ad', kind: 'net:link', route: 'straight', text: 'authorised' },
    { id: 'lookup', from: 'clients', to: 'dns', kind: 'net:flow', route: 'straight', text: 'DNS query' },
    { id: 'forward', from: 'dns', to: 'internet', kind: 'net:flow', route: 'straight', text: 'forward' },
  ],
  steps: [
    { id: 'dns', title: 'DNS ready', caption: 'A reverse zone and forwarders are added to the domain controller’s DNS.', actions: [{ do: 'badge', target: 'dns', text: 'zones ok', tone: 'ok' }] },
    { id: 'dhcp', title: 'DHCP authorised', caption: 'The DHCP server is authorised in Active Directory before it hands out addresses.', actions: [{ do: 'badge', target: 'dhcp', text: 'authorised', tone: 'ok' }] },
    { id: 'lease', title: 'A client gets a lease', caption: 'Address from {{rangeStart}}–{{rangeEnd}}, gateway {{gateway}}, DNS {{dnsServer}}.', actions: [{ do: 'packet', edge: 'lease', label: 'lease' }, { do: 'packet', edge: 'lookup', label: 'query', at: 700 }, { do: 'packet', edge: 'forward', label: 'forward', at: 1300 }] },
  ],
  related: { walkthroughs: ['dhcp-dora', 'dns-resolution'] },
}
