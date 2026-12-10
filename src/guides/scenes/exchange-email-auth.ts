import type { Scene } from '../../walkthroughs/types'

/** G1 #4 Exchange Online SPF/DKIM/DMARC: your mail passes, a spoofer is rejected, reports flow back. */
export const exchangeEmailAuthScene: Scene = {
  slug: 'guide-exchange-email-auth',
  title: 'SPF, DKIM and DMARC for Exchange Online',
  summary: 'Exchange Online signs your mail with DKIM, receivers check SPF, DKIM and DMARC in your DNS, spoofed mail is rejected and reports come back to you.',
  category: 'email',
  notation: 'azure',
  canvas: { w: 1150, h: 600 },
  nodes: [
    { id: 'exo', kind: 'net:server', label: 'Exchange Online', sublabel: 'sends as {{domain}}', x: 40, y: 80, w: 190, h: 104 },
    { id: 'defender', kind: 'azure:defender', label: 'Defender portal', sublabel: 'DKIM keys', x: 40, y: 300, w: 190, h: 104 },
    { id: 'dns', kind: 'net:dns', label: 'DNS: {{domain}}', sublabel: 'SPF · DKIM CNAMEs · _dmarc', x: 470, y: 300, w: 210, h: 104 },
    { id: 'receiver', kind: 'net:server', label: 'Receiving mail server', x: 900, y: 80, w: 200, h: 104 },
    { id: 'spoofer', kind: 'net:client', label: 'Spoofer', sublabel: 'From: {{domain}}', x: 470, y: 470, w: 190, h: 104, hidden: true },
    { id: 'reports', kind: 'net:user', label: 'Report mailbox', sublabel: '{{reportAddress}}', x: 900, y: 470, w: 200, h: 104, hidden: true },
  ],
  edges: [
    { id: 'exo-rcv', from: 'exo', to: 'receiver', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'mail' },
    { id: 'def-dns', from: 'defender', to: 'dns', kind: 'net:link', route: 'straight', text: 'CNAMEs', hidden: true },
    { id: 'rcv-dns', from: 'receiver', to: 'dns', kind: 'net:flow', route: 'straight', text: 'look up' },
    { id: 'spoof-rcv', from: 'spoofer', to: 'receiver', kind: 'net:flow', route: [[565, 430], [1000, 430]], hidden: true },
    { id: 'rcv-rep', from: 'receiver', to: 'reports', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: [[1060, 240], [1060, 440]], text: 'aggregate reports', hidden: true },
  ],
  steps: [
    { id: 'spf', title: 'SPF lists who may send', caption: 'One TXT record names Exchange Online and any other approved senders, ending -all.', actions: [{ do: 'badge', target: 'dns', text: 'v=spf1 … -all', tone: 'ok', sticky: true }] },
    { id: 'dkim', title: 'DKIM signs your mail', caption: 'Microsoft holds the keys; two CNAMEs in your DNS point to them, and Exchange Online signs as {{domain}}.', actions: [{ do: 'show', target: 'def-dns' }, { do: 'packet', edge: 'def-dns', label: 'selector1/2' }] },
    { id: 'pass', title: 'Your mail passes', caption: 'The receiver checks SPF and the DKIM signature against your DNS, and both align with the From domain.', actions: [{ do: 'packet', edge: 'exo-rcv', label: 'signed mail' }, { do: 'packet', edge: 'rcv-dns', label: 'SPF? DKIM?', at: 1300 }, { do: 'badge', target: 'receiver', text: 'dmarc=pass', tone: 'ok', at: 2600 }] },
    { id: 'reports', title: 'Reports come back', caption: 'At p=none receivers send daily aggregate reports, so you can find and fix legitimate senders that fail.', actions: [{ do: 'show', target: ['reports', 'rcv-rep'] }, { do: 'packet', edge: 'rcv-rep', label: 'rua XML', colour: 'violet', at: 600 }] },
    { id: 'reject', title: 'Spoofed mail is rejected', caption: 'At p=reject, mail claiming to be from your domain that fails alignment is refused.', actions: [{ do: 'show', target: ['spoofer', 'spoof-rcv'] }, { do: 'packet', edge: 'spoof-rcv', label: 'fake invoice', colour: 'rose', at: 500 }, { do: 'badge', target: 'spoofer', text: '550 5.7.1', tone: 'fail', at: 2000 }] },
  ],
  related: { tools: ['email-auth-record-generator'] },
}
