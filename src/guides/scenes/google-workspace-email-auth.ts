import type { Scene } from '../../walkthroughs/types'

/** G3 core Google Workspace SPF/DKIM/DMARC: Gmail signs with your key, receivers check your DNS, spoofed mail is rejected and reports flow back. Network notation, no vendor logos. */
export const googleWorkspaceEmailAuthScene: Scene = {
  slug: 'guide-google-workspace-email-auth',
  title: 'SPF, DKIM and DMARC for Google Workspace',
  summary: 'Gmail signs your domain’s mail with a DKIM key generated in the Admin console, receivers check SPF, DKIM and DMARC in your DNS, spoofed mail is rejected and aggregate reports come back to you.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1150, h: 600 },
  nodes: [
    { id: 'gmail', kind: 'net:server', label: 'Gmail', sublabel: 'sends as {{domain}}', x: 40, y: 80, w: 190, h: 104 },
    { id: 'admin', kind: 'net:server', label: 'Admin console', sublabel: 'Authenticate email', x: 40, y: 300, w: 190, h: 104 },
    { id: 'dns', kind: 'net:dns', label: 'DNS: {{domain}}', sublabel: 'SPF · google._domainkey · _dmarc', x: 450, y: 300, w: 250, h: 104 },
    { id: 'receiver', kind: 'net:server', label: 'Receiving mail server', x: 900, y: 80, w: 200, h: 104 },
    { id: 'spoofer', kind: 'net:client', label: 'Spoofer', sublabel: 'From: {{domain}}', x: 480, y: 470, w: 190, h: 104, hidden: true },
    { id: 'reports', kind: 'net:user', label: 'Report mailbox', sublabel: '{{reportAddress}}', x: 900, y: 470, w: 200, h: 104, hidden: true },
  ],
  edges: [
    { id: 'gm-rcv', from: 'gmail', to: 'receiver', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'mail' },
    { id: 'adm-dns', from: 'admin', to: 'dns', kind: 'net:link', route: 'straight', text: 'DKIM TXT', hidden: true },
    { id: 'rcv-dns', from: 'receiver', to: 'dns', kind: 'net:flow', route: 'straight', text: 'look up' },
    { id: 'spoof-rcv', from: 'spoofer', to: 'receiver', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: [[575, 440], [960, 440]], hidden: true },
    { id: 'rcv-rep', from: 'receiver', to: 'reports', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: [[1060, 240], [1060, 440]], text: 'aggregate reports', hidden: true },
  ],
  steps: [
    { id: 'spf', title: 'SPF lists who may send', caption: 'One TXT record names Google’s sending servers and any other approved senders.', actions: [{ do: 'badge', target: 'dns', text: 'v=spf1 include:_spf.google.com ~all', tone: 'ok', sticky: true }] },
    { id: 'dkim', title: 'DKIM key from the Admin console', caption: 'You generate a 2048-bit key in the Admin console and publish its public half at google._domainkey.', actions: [{ do: 'show', target: 'adm-dns' }, { do: 'packet', edge: 'adm-dns', label: 'v=DKIM1; k=rsa; p=…' }] },
    { id: 'pass', title: 'Your mail passes', caption: 'Gmail signs as {{domain}}. The receiver checks SPF and the DKIM signature against your DNS, and both align with the From domain.', actions: [{ do: 'packet', edge: 'gm-rcv', label: 'signed mail' }, { do: 'packet', edge: 'rcv-dns', label: 'SPF? DKIM?', at: 1300 }, { do: 'badge', target: 'receiver', text: 'dmarc=pass', tone: 'ok', at: 2600 }] },
    { id: 'reports', title: 'Reports come back', caption: 'At p=none receivers send aggregate reports to your rua address, so you can find and fix legitimate senders that fail.', actions: [{ do: 'show', target: ['reports', 'rcv-rep'] }, { do: 'packet', edge: 'rcv-rep', label: 'rua XML', colour: 'violet', at: 600 }] },
    { id: 'reject', title: 'Spoofed mail is rejected', caption: 'At p=reject, mail claiming to be from your domain that fails alignment is refused.', actions: [{ do: 'show', target: ['spoofer', 'spoof-rcv'] }, { do: 'packet', edge: 'spoof-rcv', label: 'fake invoice', colour: 'rose', at: 500 }, { do: 'badge', target: 'spoofer', text: 'rejected', tone: 'fail', at: 2000 }] },
  ],
  related: { tools: ['email-auth-record-generator'] },
}
