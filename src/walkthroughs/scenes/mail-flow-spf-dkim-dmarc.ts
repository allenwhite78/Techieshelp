import type { Scene } from '../types'

/**
 * SPF (RFC 7208) checks the envelope MAIL FROM domain against the connecting IP; DKIM (RFC 6376) verifies a
 * signature with the key at <selector>._domainkey.<d=>; DMARC (RFC 7489) needs the header From domain to align
 * with a passing SPF or DKIM domain, then applies p=none|quarantine|reject and sends aggregate (rua) reports.
 * Gmail and Yahoo (2024) and Outlook.com (2025) require SPF, DKIM and DMARC from bulk senders.
 */
export const mailFlowSpfDkimDmarc: Scene = {
  slug: 'mail-flow-spf-dkim-dmarc',
  title: 'Mail flow with SPF, DKIM and DMARC checks',
  summary: 'How a receiving mail server decides whether a message really came from the domain in the From line, using SPF, DKIM and DMARC records published in DNS.',
  category: 'email',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  groups: [
    { id: 'dns', kind: 'archimate:grouping', label: 'DNS for contoso.com', x: 380, y: 20, w: 450, h: 150 },
    { id: 'gw', kind: 'archimate:grouping', label: 'Fabrikam gateway', x: 300, y: 200, w: 530, h: 200 },
  ],
  nodes: [
    { id: 'alex', kind: 'archimate:business-actor', label: 'Alex (contoso.com)', x: 40, y: 80, w: 200, h: 70 },
    { id: 'out', kind: 'archimate:application-component', label: 'Contoso mail server', x: 40, y: 280, w: 200, h: 80 },
    { id: 'spf', kind: 'archimate:data-object', label: 'SPF record', x: 400, y: 65, w: 130, h: 80 },
    { id: 'dkim', kind: 'archimate:data-object', label: 'DKIM public key', x: 545, y: 65, w: 130, h: 80 },
    { id: 'dmarc', kind: 'archimate:data-object', label: 'DMARC policy', x: 690, y: 65, w: 120, h: 80 },
    { id: 'c-spf', kind: 'archimate:application-function', label: 'SPF check', x: 400, y: 280, w: 130, h: 80 },
    { id: 'c-dkim', kind: 'archimate:application-function', label: 'DKIM check', x: 545, y: 280, w: 130, h: 80 },
    { id: 'c-dmarc', kind: 'archimate:application-function', label: 'DMARC check', x: 690, y: 280, w: 120, h: 80 },
    { id: 'inbox', kind: 'archimate:application-component', label: 'Bob’s inbox (fabrikam.com)', x: 910, y: 280, w: 250, h: 80 },
    { id: 'junk', kind: 'archimate:application-component', label: 'Quarantine', x: 910, y: 440, w: 250, h: 80 },
    { id: 'spoofer', kind: 'archimate:business-actor', label: 'Spoofer', x: 40, y: 520, w: 200, h: 70 },
  ],
  edges: [
    { id: 'send', from: 'alex', to: 'out', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'mail', from: 'out', to: 'c-spf', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: -12, route: 'straight', hidden: true },
    { id: 'l-spf', from: 'c-spf', to: 'spf', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'l-dkim', from: 'c-dkim', to: 'dkim', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'l-dmarc', from: 'c-dmarc', to: 'dmarc', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 't1', from: 'c-spf', to: 'c-dkim', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't2', from: 'c-dkim', to: 'c-dmarc', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'deliver', from: 'c-dmarc', to: 'inbox', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'reject', from: 'c-dmarc', to: 'junk', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[750, 480]], hidden: true },
    { id: 'spoof', from: 'spoofer', to: 'c-spf', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 20], route: [[320, 555], [320, 340]], hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Anyone can write any From address',
      caption: 'SMTP lets a sender put any address in the From line a reader sees, and in the hidden envelope sender used for bounces. SPF, DKIM and DMARC are DNS records a domain publishes so receivers can check claims.',
      actions: [{ do: 'highlight', target: ['spf', 'dkim', 'dmarc'] }],
    },
    {
      id: 'send', title: 'Alex sends a message',
      caption: 'Contoso’s mail server signs the message with its DKIM private key (d=contoso.com) and sends it to Fabrikam from an IP address listed in contoso.com’s SPF record.',
      actions: [{ do: 'draw', edge: 'mail' }, { do: 'packet', edge: 'mail', label: 'From: alex@contoso.com', at: 400 }, { do: 'badge', target: 'out', text: 'DKIM signed', tone: 'ok', at: 300 }],
    },
    {
      id: 'spf', title: 'SPF: is this server allowed?',
      caption: 'The gateway reads the SPF TXT record of the envelope sender’s domain and checks the connecting IP is on the list. SPF breaks when mail is forwarded, because the forwarder’s IP isn’t listed.',
      actions: [{ do: 'draw', edge: 'l-spf' }, { do: 'packet', edge: 'l-spf', label: 'TXT v=spf1', at: 300 }, { do: 'badge', target: 'c-spf', text: 'pass', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'dkim', title: 'DKIM: is the signature valid?',
      caption: 'The DKIM signature names a selector. The gateway fetches the public key from selector1._domainkey.contoso.com and verifies the signature over the body and key headers. It proves the message wasn’t altered and survives forwarding.',
      actions: [{ do: 'draw', edge: 't1' }, { do: 'draw', edge: 'l-dkim', at: 500 }, { do: 'packet', edge: 'l-dkim', label: 'public key', at: 800 }, { do: 'badge', target: 'c-dkim', text: 'pass', tone: 'ok', sticky: true, at: 2000 }],
    },
    {
      id: 'dmarc', title: 'DMARC: does it match the From line?',
      caption: 'DMARC ties the checks to what the reader sees. It passes only if SPF or DKIM passed for the same domain as the From address. Here DKIM’s d=contoso.com aligns, so the message is delivered.',
      actions: [
        { do: 'draw', edge: 't2' }, { do: 'draw', edge: 'l-dmarc', at: 500 }, { do: 'packet', edge: 'l-dmarc', label: '_dmarc TXT', at: 800 },
        { do: 'badge', target: 'c-dmarc', text: 'aligned: pass', tone: 'ok', at: 2000 },
        { do: 'draw', edge: 'deliver', at: 2300 }, { do: 'packet', edge: 'deliver', label: 'deliver', colour: 'lime', at: 2600 },
      ],
    },
    {
      id: 'spoof', title: 'A spoofed message arrives',
      caption: 'A spoofer sends mail with From: alex@contoso.com from their own server. Their envelope domain may pass its own SPF, but it doesn’t match contoso.com, and there’s no valid contoso.com DKIM signature.',
      actions: [
        { do: 'draw', edge: 'spoof' }, { do: 'packet', edge: 'spoof', label: 'From: alex@contoso.com', colour: 'rose', at: 400 },
        { do: 'badge', target: 'c-spf', text: 'not aligned', tone: 'fail', sticky: true, at: 1800 }, { do: 'badge', target: 'c-dkim', text: 'none', tone: 'fail', sticky: true, at: 2100 },
      ],
    },
    {
      id: 'policy', title: 'The domain owner’s policy decides',
      caption: 'DMARC fails, so the gateway applies contoso.com’s policy: p=quarantine sends it to junk, p=reject refuses it outright. The gateway also sends contoso.com an aggregate report listing who sent mail as them.',
      actions: [
        { do: 'badge', target: 'c-dmarc', text: 'fail', tone: 'fail' }, { do: 'badge', target: 'junk', text: 'p=quarantine', tone: 'fail', at: 1900 },
        { do: 'draw', edge: 'reject', at: 400 }, { do: 'packet', edge: 'reject', label: 'quarantine', colour: 'rose', at: 700 },
      ],
    },
    {
      id: 'rollout', title: 'Rolling it out safely',
      caption: 'Start with p=none and read the reports to find every legitimate sender, such as a marketing or ticketing platform. Get them passing SPF or DKIM, then move to quarantine and reject. Big mailbox providers now require all three from bulk senders.',
      actions: [{ do: 'highlight', target: 'dmarc', colour: 'amber', pulse: true }, { do: 'badge', target: 'dmarc', text: 'none → quarantine → reject', tone: 'ok', place: 'top-left' }],
    },
  ],
  related: { tools: ['dns-record-generator', 'email-auth-record-generator', 'mail-flow-troubleshooter', 'reverse-dns-checker', 'email-header-analyzer'], articles: ['dns-records-explained'], walkthroughs: ['exchange-hybrid-mail-routing', 'dns-resolution'] },
}
