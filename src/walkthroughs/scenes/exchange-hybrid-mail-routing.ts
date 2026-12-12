import type { Scene } from '../types'

/**
 * Exchange hybrid mail flow with MX pointing to Exchange Online Protection (non-centralized transport).
 * On-premises mailboxes appear in Exchange Online as mail users whose target address is on-premises; the
 * hybrid outbound connector routes to on-premises over TLS. On-premises sends to <tenant>.mail.onmicrosoft.com
 * through a certificate-based inbound connector, so mail is treated as internal. Exchange 2016 and 2019
 * reached end of support on 14 October 2025; Exchange Server Subscription Edition (SE) is the supported version.
 */
export const exchangeHybridMailRouting: Scene = {
  slug: 'exchange-hybrid-mail-routing',
  title: 'Exchange hybrid mail routing',
  summary: 'How mail reaches the right mailbox when some users are in Exchange Online and some are still on Exchange Server, using one domain, connectors and certificate-secured TLS.',
  category: 'email',
  notation: 'archimate',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'm365', kind: 'archimate:grouping', label: 'Microsoft 365', x: 290, y: 30, w: 600, h: 390 },
    { id: 'onprem', kind: 'archimate:grouping', label: 'On-premises', x: 290, y: 490, w: 600, h: 190 },
  ],
  nodes: [
    { id: 'sender', kind: 'archimate:business-actor', label: 'External sender', x: 40, y: 300, w: 190, h: 70 },
    { id: 'eop', kind: 'archimate:application-component', label: 'Exchange Online Protection (MX)', x: 320, y: 290, w: 230, h: 90 },
    { id: 'exo', kind: 'archimate:application-component', label: 'Exchange Online', x: 610, y: 290, w: 230, h: 90 },
    { id: 'alex', kind: 'archimate:data-object', label: 'Alex’s mailbox (cloud)', x: 625, y: 100, w: 200, h: 70 },
    { id: 'onex', kind: 'archimate:application-component', label: 'Exchange Server SE (hybrid)', x: 610, y: 550, w: 230, h: 90 },
    { id: 'bob', kind: 'archimate:data-object', label: 'Bob’s mailbox (on-premises)', x: 330, y: 560, w: 210, h: 70 },
    { id: 'mx', kind: 'archimate:data-object', label: 'MX contoso.com → EOP', x: 40, y: 120, w: 190, h: 70 },
  ],
  edges: [
    { id: 'in', from: 'sender', to: 'eop', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'mx-lookup', from: 'sender', to: 'mx', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'eop-exo', from: 'eop', to: 'exo', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'exo-alex', from: 'exo', to: 'alex', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'to-onprem', from: 'eop', to: 'onex', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [-35, -25], route: [[400, 460], [700, 460]], text: 'outbound connector: TLS', hidden: true },
    { id: 'to-cloud', from: 'onex', to: 'eop', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [25, 35], route: [[750, 435], [470, 435]], hidden: true },
    { id: 'onex-bob', from: 'onex', to: 'bob', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'hybrid', title: 'One domain, two homes for mailboxes',
      caption: 'Contoso is part-way through a migration. Alex’s mailbox is in Exchange Online and Bob’s is still on an on-premises Exchange server. Both use @contoso.com, and mail between them must look internal.',
      actions: [{ do: 'highlight', target: ['alex', 'bob'] }],
    },
    {
      id: 'mx', title: 'Internet mail arrives at EOP',
      caption: 'The contoso.com MX record points to Exchange Online Protection. Every inbound internet message is filtered for spam, phishing and malware there first, whichever mailbox it’s for.',
      actions: [{ do: 'draw', edge: 'mx-lookup' }, { do: 'packet', edge: 'mx-lookup', label: 'MX?', at: 300 }, { do: 'draw', edge: 'in', at: 1300 }, { do: 'packet', edge: 'in', label: 'to alex@ and bob@', at: 1600 }],
    },
    {
      id: 'cloud', title: 'Cloud mailbox: delivered straight away',
      caption: 'Alex has a mailbox in Exchange Online, so the message for Alex is delivered there directly.',
      actions: [
        { do: 'draw', edge: 'eop-exo' }, { do: 'packet', edge: 'eop-exo', label: 'to alex@', colour: 'lime', at: 300 },
        { do: 'draw', edge: 'exo-alex', at: 1300 }, { do: 'packet', edge: 'exo-alex', label: 'deliver', colour: 'lime', at: 1600 },
      ],
    },
    {
      id: 'onprem', title: 'On-premises mailbox: route through the connector',
      caption: 'In Exchange Online, Bob exists as a mail user whose target address points on-premises. So EOP sends Bob’s copy through the hybrid outbound connector, which requires TLS and checks the on-premises server’s certificate.',
      actions: [{ do: 'draw', edge: 'to-onprem' }, { do: 'packet', edge: 'to-onprem', label: 'to bob@', colour: 'violet', locked: true, at: 400 }, { do: 'badge', target: 'onex', text: 'Cert name matches', tone: 'ok', at: 1800 }],
    },
    {
      id: 'deliver-bob', title: 'Delivered on-premises',
      caption: 'The on-premises Exchange server accepts the message and delivers it to Bob’s mailbox. Bob never knows it passed through the cloud first.',
      actions: [{ do: 'draw', edge: 'onex-bob' }, { do: 'packet', edge: 'onex-bob', label: 'deliver', colour: 'lime', at: 300 }],
    },
    {
      id: 'reply', title: 'Bob replies to Alex',
      caption: 'On-premises, Alex’s address forwards to alex@contoso.mail.onmicrosoft.com. The hybrid send connector delivers over TLS to an inbound connector that recognises the certificate, so the message is treated as internal rather than as internet mail.',
      actions: [
        { do: 'draw', edge: 'to-cloud' }, { do: 'packet', edge: 'to-cloud', label: 'to alex@ (internal)', colour: 'violet', locked: true, at: 400 },
        { do: 'packet', edge: 'eop-exo', label: 'to alex@', colour: 'lime', at: 1700 }, { do: 'packet', edge: 'exo-alex', label: 'deliver', colour: 'lime', at: 2700 },
      ],
    },
    {
      id: 'cmt', title: 'Centralized mail transport (optional)',
      caption: 'Some organisations turn on centralized mail transport, which sends Exchange Online’s internet mail through on-premises first, usually for a compliance appliance. It makes cloud mail depend on the on-premises server, so most leave it off.',
      actions: [{ do: 'highlight', target: ['to-onprem', 'onex'], colour: 'amber' }, { do: 'badge', target: 'onex', text: 'Dependency', tone: 'warn' }],
    },
    {
      id: 'support', title: 'Keep the hybrid server supported',
      caption: 'Exchange 2016 and 2019 left support in October 2025, so the hybrid server should run Exchange Server Subscription Edition. Renew the connector certificate before it expires, or mail between the two sides stops.',
      actions: [{ do: 'highlight', target: 'onex', colour: 'amber', pulse: true }, { do: 'badge', target: 'onex', text: 'Exchange SE + valid cert', tone: 'ok' }],
    },
  ],
  related: { tools: ['dns-record-generator', 'ssl-certificate-csr-toolkit', 'mail-flow-troubleshooter'], articles: ['dns-records-explained'], walkthroughs: ['mail-flow-spf-dkim-dmarc'] },
}
