import type { Scene } from '../types'

/**
 * No. 126 (handoff part 2 §3.8): certificate automation with ACME (RFC 8555). An ACME client and account, an order,
 * HTTP-01 and DNS-01 challenges, validation, finalising with a CSR, the issued certificate, automatic renewal, and
 * why it matters as maximum certificate lifetimes shrink under CA/Browser Forum ballot SC-081. Names are fictional.
 */
const B = { w: 200, h: 90 }
export const acmeCertificateAutomation: Scene = {
  slug: 'acme-certificate-automation',
  title: 'Certificate automation with ACME',
  summary: 'How ACME gets and renews TLS certificates with no manual steps: an account and an order, proving control of a domain with an HTTP or DNS challenge, sending a CSR, and renewing automatically as lifetimes get shorter.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  groups: [{ id: 'srv', kind: 'archimate:grouping', label: 'Web server: www.contoso.com', x: 20, y: 30, w: 460, h: 540 }],
  nodes: [
    { id: 'client', kind: 'archimate:system-software', label: 'ACME client', sublabel: 'for example Certbot', x: 60, y: 90, ...B },
    { id: 'key', kind: 'archimate:artifact', label: 'Private key and CSR', sublabel: 'made on the server', x: 40, y: 260, w: 190, h: 90, hidden: true },
    { id: 'tok', kind: 'archimate:artifact', label: 'Challenge token file', sublabel: '/.well-known/acme-challenge/', x: 260, y: 260, w: 200, h: 90, hidden: true },
    { id: 'cert', kind: 'archimate:artifact', label: 'Certificate', sublabel: 'installed, web server reloaded', x: 60, y: 440, w: 400, h: 90, hidden: true },
    { id: 'ca', kind: 'archimate:application-component', label: 'Certificate authority', sublabel: 'ACME server, e.g. Let’s Encrypt', x: 640, y: 90, w: 240, h: 100 },
    { id: 'dns', kind: 'archimate:technology-service', label: 'DNS: _acme-challenge TXT', sublabel: 'DNS-01 alternative', x: 940, y: 260, w: 240, h: 90, hidden: true },
  ],
  edges: [
    { id: 'c-ca', from: 'client', to: 'ca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'ca-t', from: 'ca', to: 'tok', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', text: 'fetch over HTTP', hidden: true },
    { id: 'ca-d', from: 'ca', to: 'dns', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', text: 'look up', hidden: true },
    { id: 'c-k', from: 'client', to: 'key', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'c-t', from: 'client', to: 'tok', kind: 'archimate:access', fromSide: 'right', toSide: 'top', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'Certificates expire, often',
      caption: 'TLS certificates expire, and renewing by hand gets forgotten and causes outages. The longest a public certificate may last falls to 100 days on 15 March 2027 and 47 days on 15 March 2029, so automation is becoming essential.',
      actions: [{ do: 'highlight', target: 'client', colour: 'amber' }],
    },
    {
      id: 'account', title: 'An ACME account and an order',
      caption: 'ACME (RFC 8555) is the protocol between an ACME client on the server and a certificate authority. The client registers an account key, then places an order for www.contoso.com.',
      actions: [{ do: 'packet', edge: 'c-ca', label: 'new order' }, { do: 'packet', edge: 'c-ca', label: 'challenges', reverse: true, colour: 'violet', at: 900 }],
    },
    {
      id: 'http01', title: 'Prove control: HTTP-01',
      caption: 'For an HTTP-01 challenge, the client publishes a token file at a well-known path on the site. The CA fetches it over port 80 from the address the domain points to, proving the requester controls the site.',
      actions: [{ do: 'show', target: ['tok', 'c-t'] }, { do: 'draw', edge: 'ca-t', at: 400 }, { do: 'packet', edge: 'ca-t', label: 'GET token', at: 700 }, { do: 'badge', target: 'tok', text: 'Valid', tone: 'ok', at: 1400 }],
    },
    {
      id: 'dns01', title: 'Or DNS-01',
      caption: 'A DNS-01 challenge instead puts a TXT record at _acme-challenge.contoso.com, usually through the DNS provider’s API. It works for servers not reachable from the internet and is required for wildcard certificates.',
      actions: [{ do: 'show', target: 'dns' }, { do: 'draw', edge: 'ca-d', at: 300 }, { do: 'packet', edge: 'ca-d', label: 'TXT?', at: 600 }],
    },
    {
      id: 'csr', title: 'Finalise with a CSR',
      caption: 'Once the challenge passes, the client makes a private key and a certificate signing request on the server and sends only the CSR. The private key never leaves the server.',
      actions: [{ do: 'show', target: ['key', 'c-k'] }, { do: 'packet', edge: 'c-ca', label: 'CSR', at: 400 }],
    },
    {
      id: 'issue', title: 'Certificate issued and installed',
      caption: 'The CA signs and returns the certificate. The client installs it and reloads the web server, with no one logging in to do it.',
      actions: [{ do: 'packet', edge: 'c-ca', label: 'certificate', reverse: true, colour: 'lime' }, { do: 'show', target: 'cert', at: 900 }],
    },
    {
      id: 'renew', title: 'Renew automatically',
      caption: 'A scheduled job checks daily and renews well before expiry, typically when about a third of the lifetime is left. Monitoring for certificates that fail to renew catches the cases automation misses.',
      actions: [{ do: 'packet', edge: 'c-ca', label: 'renew', colour: 'violet' }, { do: 'badge', target: 'cert', text: 'Renewed early', tone: 'ok', at: 900 }],
    },
  ],
  transcript: 'The Automatic Certificate Management Environment protocol (RFC 8555): accounts, orders, HTTP-01 and DNS-01 challenges, finalisation with a CSR and certificate issuance, as used by certificate authorities such as Let’s Encrypt, and the CA/Browser Forum ballot SC-081 schedule reducing maximum TLS certificate lifetimes: 200 days from 15 March 2026, 100 days from 15 March 2027 and 47 days from 15 March 2029. Explained in our own words; names are fictional.',
  related: { tools: ['ssl-certificate-csr-toolkit', 'tls-config-generator'], articles: ['tls-certificates-100-day-limit', 'tls-configuration-best-practice'], walkthroughs: ['tls-13-handshake', 'pki-certificate-chain', 'secrets-management-rotation'] },
}
