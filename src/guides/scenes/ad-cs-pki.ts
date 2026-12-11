import type { Scene } from '../../walkthroughs/types'

/** G2 two-tier PKI: offline root signs the issuing CA by removable media; root published to AD; CRLs and CA certs on an HTTP location. */
export const adCsPkiScene: Scene = {
  slug: 'guide-ad-cs-pki',
  title: 'Two-tier PKI',
  summary: 'An offline standalone root CA signs only the enterprise issuing CA, by removable media. The root certificate is published to Active Directory so every domain computer trusts it, and both CAs publish their CRLs and certificates to an HTTP location clients can reach.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'root', kind: 'net:certificate', label: '{{rootCaName}}', sublabel: 'offline root', x: 40, y: 60, w: 260, h: 104 },
    { id: 'media', kind: 'net:database', label: 'Removable media', sublabel: 'requests, certs, CRLs', x: 40, y: 340, w: 260, h: 104 },
    { id: 'issuing', kind: 'net:certificate', label: '{{issuingCaName}}', sublabel: 'enterprise issuing CA', x: 440, y: 200, w: 270, h: 104 },
    { id: 'ad', kind: 'net:server', label: 'Active Directory', sublabel: 'root published', x: 860, y: 60, w: 250, h: 104 },
    { id: 'web', kind: 'net:server', label: 'Web location', sublabel: '{{pkiUrl}}', x: 860, y: 340, w: 250, h: 104 },
  ],
  edges: [
    { id: 'carry', from: 'root', to: 'media', kind: 'net:flow', route: 'straight', text: 'sneakernet' },
    { id: 'sign', from: 'media', to: 'issuing', kind: 'net:flow', route: 'straight', text: 'signed cert' },
    { id: 'publish', from: 'issuing', to: 'ad', kind: 'net:flow', route: 'straight', text: 'dspublish' },
    { id: 'crl', from: 'issuing', to: 'web', kind: 'net:flow', route: 'straight', text: 'CRLs + certs' },
  ],
  steps: [
    { id: 'root', title: 'The root stays offline', caption: 'The root CA is never on the network; files move by removable media.', actions: [{ do: 'packet', edge: 'carry', label: 'root cert + CRL' }] },
    { id: 'trust', title: 'Everyone trusts the root', caption: 'The root certificate is published to Active Directory, so domain computers trust it.', actions: [{ do: 'packet', edge: 'publish', label: 'root' }] },
    { id: 'sign', title: 'The root signs the issuing CA', caption: 'The issuing CA’s request goes to the root and its signed certificate comes back the same way.', actions: [{ do: 'packet', edge: 'sign', label: 'certificate', colour: 'lime' }, { do: 'badge', target: 'issuing', text: 'online', tone: 'ok', sticky: true }] },
    { id: 'crl', title: 'Revocation is reachable', caption: 'CRLs and CA certificates are served over HTTP, and the root’s CRL is renewed before it expires.', actions: [{ do: 'packet', edge: 'crl', label: 'CRL', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['pki-certificate-chain'] },
}
