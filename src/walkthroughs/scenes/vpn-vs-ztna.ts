import type { Scene } from '../types'

/**
 * Site-to-site IPsec VPN joins whole networks; ZTNA (zero trust network access) brokers per-user, per-app
 * sessions. ZTNA connectors make outbound-only connections to the broker, so no inbound ports are opened.
 * Internet-facing VPN appliances have been a frequent target of exploited vulnerabilities (CISA KEV).
 */
export const vpnVsZtna: Scene = {
  slug: 'vpn-vs-ztna',
  title: 'Site-to-site VPN vs ZTNA',
  summary: 'Two ways to reach internal systems: a site-to-site VPN that joins whole networks, and zero trust network access that gives one user one app, without opening any inbound ports.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'branch', kind: 'zone', label: 'Branch office', x: 20, y: 30, w: 330, h: 290 },
    { id: 'hq', kind: 'zone', label: 'Head office network', x: 640, y: 30, w: 540, h: 290 },
    { id: 'dc', kind: 'zone', label: 'Data centre network', x: 640, y: 370, w: 540, h: 300 },
  ],
  nodes: [
    { id: 'pc', kind: 'net:client', label: 'Branch PC', x: 40, y: 125, w: 130, h: 104 },
    { id: 'br', kind: 'net:router', label: 'Branch router', x: 205, y: 125, w: 130, h: 104 },
    { id: 'fw', kind: 'net:firewall', label: 'HQ VPN gateway', x: 410, y: 125, w: 160, h: 104 },
    { id: 'app', kind: 'net:server', label: 'Payroll app', x: 690, y: 60, w: 150, h: 104 },
    { id: 'files', kind: 'net:server', label: 'File server', x: 690, y: 190, w: 150, h: 104 },
    { id: 'db', kind: 'net:database', label: 'Database', x: 960, y: 125, w: 150, h: 104 },
    { id: 'user', kind: 'net:client', label: 'Remote user', sublabel: 'agent + sign-in', x: 40, y: 470, w: 160, h: 104 },
    { id: 'broker', kind: 'net:cloud', label: 'ZTNA broker', sublabel: 'cloud service', x: 400, y: 470, w: 170, h: 104 },
    { id: 'conn', kind: 'net:server', label: 'App connector', x: 690, y: 470, w: 150, h: 104 },
    { id: 'app2', kind: 'net:server', label: 'Payroll app', x: 970, y: 400, w: 150, h: 104 },
    { id: 'files2', kind: 'net:server', label: 'File server', x: 970, y: 545, w: 150, h: 104 },
  ],
  edges: [
    { id: 'lan', from: 'pc', to: 'br', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'tunnel', from: 'br', to: 'fw', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'IPsec tunnel', hidden: true },
    { id: 'fw-app', from: 'fw', to: 'app', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[610, 157], [610, 112]] },
    { id: 'fw-files', from: 'fw', to: 'files', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [20, 0], route: [[610, 197], [610, 242]] },
    { id: 'fw-db', from: 'fw', to: 'db', kind: 'net:link', fromSide: 'bottom', toSide: 'bottom', route: [[490, 340], [1035, 340]] },
    { id: 'u-b', from: 'user', to: 'broker', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-b', from: 'conn', to: 'broker', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'outbound only', hidden: true },
    { id: 'c-app', from: 'conn', to: 'app2', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[905, 502], [905, 452]] },
    { id: 'c-files', from: 'conn', to: 'files2', kind: 'net:link', fromSide: 'right', toSide: 'left', offset: [20, 0], route: [[905, 542], [905, 597]] },
  ],
  steps: [
    {
      id: 'two-ways', title: 'Two ways in',
      caption: 'Top: a branch office joined to head office with a site-to-site VPN. Bottom: a remote user reaching a data centre app through zero trust network access (ZTNA). Both encrypt traffic; they grant very different things.',
      actions: [{ do: 'highlight', target: ['br', 'fw', 'broker'] }],
    },
    {
      id: 'tunnel', title: 'Site-to-site: join two networks',
      caption: 'The branch router and HQ gateway authenticate each other and build an always-on IPsec tunnel. Routes for each site’s subnets point into it, so any device in the branch can reach the HQ network as if it were local.',
      actions: [{ do: 'draw', edge: 'tunnel' }, { do: 'packet', edge: 'tunnel', label: 'IKE + IPsec', colour: 'violet', locked: true, at: 400 }],
    },
    {
      id: 'reach', title: 'Network-level access',
      caption: 'Traffic from the branch PC reaches the payroll app, the file server and the database. Firewall rules can narrow this, but in practice site-to-site rules are often broad, because they are written for subnets, not people.',
      actions: [
        { do: 'packet', edge: 'lan', label: 'any', at: 0 }, { do: 'packet', edge: 'tunnel', label: 'any', locked: true, at: 900 },
        { do: 'packet', edge: 'fw-app', label: 'app', at: 2000 }, { do: 'packet', edge: 'fw-files', label: 'SMB', at: 2100 }, { do: 'packet', edge: 'fw-db', label: 'SQL', at: 2200 },
      ],
    },
    {
      id: 'risk', title: 'The trade-off',
      caption: 'A malware-infected branch PC can reach everything the tunnel allows. And the VPN gateway listens on the internet, so it must be patched quickly: internet-facing VPN appliances are a favourite target for attackers.',
      actions: [{ do: 'highlight', target: ['pc', 'fw'], colour: 'rose' }, { do: 'badge', target: 'fw', text: 'Exposed to internet', tone: 'warn' }],
    },
    {
      id: 'connector', title: 'ZTNA: the connector dials out',
      caption: 'In the data centre, a small connector makes an outbound connection to the ZTNA broker. No inbound firewall ports are opened, so the apps can’t be seen or scanned from the internet.',
      actions: [{ do: 'draw', edge: 'c-b' }, { do: 'packet', edge: 'c-b', label: 'outbound TLS', colour: 'violet', locked: true, at: 400 }, { do: 'badge', target: 'conn', text: 'No inbound ports', tone: 'ok', sticky: true, at: 1700 }],
    },
    {
      id: 'request', title: 'The user asks for one app',
      caption: 'The remote user’s agent asks the broker for the payroll app. The broker checks the user’s identity and MFA, the device’s health and the policy for that app, every time a session starts.',
      actions: [{ do: 'draw', edge: 'u-b' }, { do: 'packet', edge: 'u-b', label: 'payroll?', at: 400 }, { do: 'badge', target: 'broker', text: 'User + device + policy', tone: 'ok', at: 1700 }],
    },
    {
      id: 'session', title: 'App-level access only',
      caption: 'The broker joins the user’s session to the connector’s outbound tunnel, and the connector reaches the payroll app. The user never gets a network address inside, and the file server isn’t reachable because no policy allows it.',
      actions: [
        { do: 'packet', edge: 'u-b', label: 'session', colour: 'lime', locked: true }, { do: 'packet', edge: 'c-b', label: 'session', colour: 'lime', locked: true, reverse: true, at: 1000 },
        { do: 'packet', edge: 'c-app', label: 'HTTPS', colour: 'lime', at: 2100 }, { do: 'badge', target: 'files2', text: 'Not allowed', tone: 'fail', at: 2100 },
      ],
    },
    {
      id: 'choose', title: 'Which to use',
      caption: 'Use site-to-site VPN to join networks where devices and servers must talk to each other, such as branch printers or replication. Use ZTNA to give people access to applications. Many organisations run both.',
      actions: [{ do: 'highlight', target: ['br', 'fw', 'broker'], colour: 'lime' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], articles: ['identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['zero-trust-request-path', 'nat-port-forwarding'] },
}
