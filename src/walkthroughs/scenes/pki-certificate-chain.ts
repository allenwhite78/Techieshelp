import type { Scene } from '../types'

/**
 * X.509 path building and validation (RFC 5280) as done by a TLS client. The server sends its leaf and
 * intermediate(s); the root comes from the client's trust store. Checks: signatures up the chain, validity,
 * SAN match, EKU serverAuth, basicConstraints CA:TRUE on CAs, revocation. CA/Browser Forum ballot SC-081:
 * maximum TLS certificate validity 200 days from 15 March 2026, 100 days from 2027, 47 days from 2029.
 * Let's Encrypt ended OCSP in 2025 and relies on CRLs; browsers mostly use pushed revocation lists.
 */
export const pkiCertificateChain: Scene = {
  slug: 'pki-certificate-chain',
  title: 'PKI and certificate chain validation',
  summary: 'How a browser decides to trust a website’s certificate: building the chain from the site’s certificate up to a root it already trusts, and every check along the way.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1200, h: 700 },
  groups: [{ id: 'store', kind: 'trust-boundary', label: 'Client’s trusted root store', x: 465, y: 4, w: 270, h: 160 }],
  nodes: [
    { id: 'client', kind: 'net:client', label: 'Browser', sublabel: 'PC01', x: 60, y: 580, w: 150, h: 104 },
    { id: 'server', kind: 'net:server', label: 'Web server', sublabel: 'www.contoso.com', x: 990, y: 580, w: 150, h: 104 },
    { id: 'root', kind: 'net:certificate', label: 'Contoso Root CA', sublabel: 'self-signed', x: 520, y: 44, w: 160, h: 104, hidden: true },
    { id: 'inter', kind: 'net:certificate', label: 'Contoso Issuing CA 1', sublabel: 'intermediate', x: 520, y: 250, w: 160, h: 104, hidden: true },
    { id: 'leaf', kind: 'net:certificate', label: 'www.contoso.com', sublabel: 'leaf (end entity)', x: 520, y: 470, w: 160, h: 104, hidden: true },
  ],
  edges: [
    { id: 'hello', from: 'server', to: 'client', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'sign-inter', from: 'root', to: 'inter', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'signed', hidden: true },
    { id: 'sign-leaf', from: 'inter', to: 'leaf', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'signed', hidden: true },
  ],
  steps: [
    {
      id: 'connect', title: 'Is this really www.contoso.com?',
      caption: 'The browser connects to https://www.contoso.com. Encryption alone isn’t enough: it must also prove it is talking to the real site. The site proves that with a certificate the browser can trace back to a root it already trusts.',
      actions: [{ do: 'highlight', target: ['client', 'server'] }],
    },
    {
      id: 'send', title: 'The server sends its chain',
      caption: 'During the TLS handshake the server sends its own (leaf) certificate plus the intermediate CA certificate that issued it. It doesn’t need to send the root: the client must already have that.',
      actions: [
        { do: 'draw', edge: 'hello' }, { do: 'packet', edge: 'hello', label: 'leaf cert', colour: 'cyan', at: 300 }, { do: 'packet', edge: 'hello', label: 'intermediate', colour: 'violet', at: 700 },
        { do: 'show', target: ['leaf', 'inter'], at: 1900 },
      ],
    },
    {
      id: 'build', title: 'Build a path to a trusted root',
      caption: 'The browser follows the issuer names: the leaf was issued by Contoso Issuing CA 1, which was issued by Contoso Root CA. That root is in the operating system’s or browser’s trusted root store, so a path exists.',
      actions: [{ do: 'show', target: 'root' }, { do: 'draw', edge: 'sign-inter', at: 500 }, { do: 'draw', edge: 'sign-leaf', at: 900 }, { do: 'highlight', target: 'root', colour: 'lime', at: 1600 }],
    },
    {
      id: 'signatures', title: 'Check every signature',
      caption: 'Each certificate is signed by the private key of the one above it. The browser checks each signature with the issuer’s public key, from the root down. A forged or altered certificate fails here.',
      actions: [
        { do: 'packet', edge: 'sign-inter', label: 'verify', colour: 'lime' }, { do: 'badge', target: 'inter', text: 'Signature OK', tone: 'ok', sticky: true, at: 1400 },
        { do: 'packet', edge: 'sign-leaf', label: 'verify', colour: 'lime', at: 1600 }, { do: 'badge', target: 'leaf', text: 'Signature OK', tone: 'ok', at: 3000 },
      ],
    },
    {
      id: 'leaf-checks', title: 'Check the leaf itself',
      caption: 'The name typed must be in the Subject Alternative Name list, today’s date must be inside the validity period and the certificate must allow server authentication. Public TLS certificates now last at most 200 days.',
      actions: [{ do: 'highlight', target: 'leaf', pulse: true }, { do: 'badge', target: 'leaf', text: 'SAN + dates + EKU OK', tone: 'ok', sticky: true, at: 500 }],
    },
    {
      id: 'ca-checks', title: 'Check the CAs and revocation',
      caption: 'Every certificate above the leaf must be marked as a CA (basic constraints) and allowed to issue at that depth. The browser also checks the certificates haven’t been revoked, mainly using revocation lists rather than live OCSP checks.',
      actions: [{ do: 'highlight', target: ['inter', 'root'], pulse: true }, { do: 'badge', target: 'inter', text: 'CA:TRUE, not revoked', tone: 'ok', sticky: true, at: 500 }],
    },
    {
      id: 'trusted', title: 'Trusted: finish the handshake',
      caption: 'Every check passed, so the browser trusts that the public key in the leaf belongs to www.contoso.com. The handshake proves the server holds the matching private key, and the padlock appears.',
      actions: [{ do: 'packet', edge: 'hello', label: 'key proven', colour: 'lime', locked: true }, { do: 'badge', target: 'client', text: 'Trusted', tone: 'ok', sticky: true, at: 1400 }],
    },
    {
      id: 'failures', title: 'Why validation fails',
      caption: 'The usual errors: the server forgets to send the intermediate, the certificate has expired, the name doesn’t match, or the root isn’t trusted, as with an internal CA whose root was never deployed to the client.',
      actions: [{ do: 'highlight', target: ['inter', 'leaf', 'root'], colour: 'amber' }, { do: 'badge', target: 'server', text: 'Missing intermediate?', tone: 'warn', place: 'top-left' }],
    },
  ],
  related: { tools: ['ssl-certificate-csr-toolkit', 'cert-path-planner', 'tls-config-generator'], articles: ['tls-certificates-200-day-validity-san-csr', 'tls-configuration-best-practice'], walkthroughs: ['tls-13-handshake'] },
}
