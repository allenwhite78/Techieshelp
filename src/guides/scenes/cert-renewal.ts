import type { Scene } from '../../walkthroughs/types'

/** 2027 guide YG1: three servers renew their own certificates (Certbot, win-acme, Key Vault) from their CAs, and an outside check alerts if one gets close to expiry. Network notation. */
export const certRenewalScene: Scene = {
  slug: 'guide-cert-renewal',
  title: 'Automated certificate renewal',
  summary: 'A Linux nginx server renews with Certbot and an IIS server with win-acme, both over ACME, while Azure Key Vault renews certificates from its partnered CA by lifetime action. A separate monitor checks the live expiry date from outside and alerts if any certificate gets close.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'linux', kind: 'net:server', label: 'nginx on Linux', sublabel: 'Certbot · {{domain}}', x: 40, y: 40, w: 280, h: 104 },
    { id: 'iis', kind: 'net:server', label: 'IIS on Windows', sublabel: 'win-acme · daily 9:00', x: 40, y: 228, w: 280, h: 104 },
    { id: 'keyvault', kind: 'net:certificate', label: 'Azure Key Vault', sublabel: '{{vault}} · AutoRenew', x: 40, y: 416, w: 280, h: 104 },
    { id: 'acme', kind: 'net:cloud', label: 'ACME CA', sublabel: 'Let’s Encrypt', x: 840, y: 134, w: 270, h: 104 },
    { id: 'monitor', kind: 'net:client', label: 'Expiry monitor', sublabel: 'alerts {{alertEmail}}', x: 840, y: 416, w: 270, h: 104 },
  ],
  edges: [
    { id: 'certbot', from: 'linux', to: 'acme', kind: 'net:flow', route: 'straight', text: 'renew' },
    { id: 'wacs', from: 'iis', to: 'acme', kind: 'net:flow', route: 'straight', text: 'renew' },
    { id: 'check', from: 'monitor', to: 'keyvault', kind: 'net:link', route: 'straight', text: 'checks every site' },
  ],
  steps: [
    { id: 'inventory', title: 'Find them all', caption: 'List every public certificate, where it lives and when it expires.', actions: [{ do: 'badge', target: 'linux', text: 'listed', tone: 'ok', sticky: false }] },
    { id: 'automate', title: 'Renew on their own', caption: 'Certbot and win-acme renew over ACME; Key Vault renews from its partnered CA.', actions: [{ do: 'packet', edge: 'certbot', label: 'ACME' }, { do: 'packet', edge: 'wacs', label: 'ACME', at: 400 }] },
    { id: 'alert', title: 'Watch from outside', caption: 'An independent check reads the live expiry date and alerts if a renewal has quietly failed.', actions: [{ do: 'packet', edge: 'check', label: 'expiry?', colour: 'lime' }, { do: 'badge', target: 'monitor', text: 'all renewing', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['tls-13-handshake'] },
}
