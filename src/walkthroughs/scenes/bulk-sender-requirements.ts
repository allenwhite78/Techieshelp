import type { Scene } from '../types'

/**
 * Gmail email sender guidelines (support.google.com/a/answer/14229414): bulk sender = close to 5,000+ messages in 24
 * hours to personal Gmail accounts from one primary domain, permanently; SPF and DKIM, DMARC at least p=none aligned
 * with SPF or DKIM, one-click unsubscribe (List-Unsubscribe and List-Unsubscribe-Post, RFC 8058) for marketing,
 * honoured within 48 hours, spam rate below 0.1% and never 0.3%+, valid forward and reverse DNS, TLS, RFC 5322
 * format; enforcement with temporary and permanent rejections from November 2025; not applied to mail to Google
 * Workspace accounts. Yahoo has matching requirements. Outlook.com (from 5 May 2025): 5,000+ a day to consumer
 * domains need SPF, DKIM and DMARC; failures get 550 5.7.515. Names fictional.
 */
export const bulkSenderRequirements: Scene = {
  slug: 'bulk-sender-requirements',
  title: 'Bulk-sender requirements: what Gmail, Yahoo and Outlook.com check',
  summary: 'What large mailbox providers check on mail from high-volume senders: SPF, DKIM and aligned DMARC, one-click unsubscribe, spam rates, DNS and TLS, and the rejections you get when something is missing.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1200, h: 560 },
  nodes: [
    { id: 'esp', kind: 'net:server', label: 'Contoso newsletter', sublabel: 'via an email platform', x: 30, y: 220, w: 210, h: 110 },
    { id: 'dns', kind: 'net:dns', label: 'DNS for contoso.com', sublabel: 'SPF, DKIM, DMARC, PTR', x: 30, y: 30, w: 210, h: 100 },
    { id: 'gmail', kind: 'net:cloud', label: 'Gmail', sublabel: 'personal accounts', x: 540, y: 40, w: 200, h: 100 },
    { id: 'yahoo', kind: 'net:cloud', label: 'Yahoo Mail', x: 540, y: 225, w: 200, h: 100 },
    { id: 'outlook', kind: 'net:cloud', label: 'Outlook.com', sublabel: 'Hotmail, Live', x: 540, y: 410, w: 200, h: 100 },
    { id: 'reader', kind: 'net:user', label: 'Subscriber', sublabel: 'inbox, spam, or unsubscribe', x: 950, y: 225, w: 210, h: 110 },
  ],
  edges: [
    { id: 'g', from: 'esp', to: 'gmail', kind: 'net:link', fromSide: 'right', toSide: 'left' },
    { id: 'y', from: 'esp', to: 'yahoo', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'o', from: 'esp', to: 'outlook', kind: 'net:link', fromSide: 'right', toSide: 'left' },
    { id: 'deliver', from: 'yahoo', to: 'reader', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    {
      id: 'who', title: 'Who counts as a bulk sender',
      caption: 'Gmail counts you as a bulk sender once you send about 5,000 messages in a day to personal Gmail accounts from one domain, and you stay one permanently. Outlook.com uses 5,000 a day to its consumer addresses. Yahoo has matching rules.',
      actions: [{ do: 'packet', edge: 'g', label: '5,000+/day' }, { do: 'packet', edge: 'y', label: '5,000+/day', at: 300 }, { do: 'packet', edge: 'o', label: '5,000+/day', at: 600 }],
    },
    {
      id: 'spf-dkim', title: 'SPF and DKIM, both',
      caption: 'Bulk mail must pass both SPF and DKIM. If an email platform sends for you, add its include to your SPF record and publish its DKIM key under your own domain, so the signature says contoso.com and not the platform’s domain.',
      actions: [{ do: 'badge', target: 'dns', text: 'SPF ✓  DKIM d=contoso.com ✓', tone: 'ok' }, { do: 'highlight', target: 'dns', colour: 'lime' }],
    },
    {
      id: 'dmarc', title: 'DMARC, aligned',
      caption: 'Publish a DMARC record, at least p=none, and make sure SPF or DKIM passes for the same domain as the From address. Mail “from” contoso.com but signed only by the platform’s domain doesn’t align and fails.',
      actions: [{ do: 'badge', target: 'dns', text: '_dmarc: v=DMARC1; p=none', tone: 'ok' }, { do: 'packet', edge: 'g', label: 'aligned ✓', colour: 'lime' }],
    },
    {
      id: 'unsubscribe', title: 'One-click unsubscribe',
      caption: 'Marketing mail must carry List-Unsubscribe and List-Unsubscribe-Post headers. The reader clicks the provider’s Unsubscribe button and the provider sends a POST to your address: no web page, no login. Honour it within 48 hours, and keep a visible link too.',
      actions: [{ do: 'packet', edge: 'deliver', label: 'newsletter' }, { do: 'packet', edge: 'deliver', label: 'Unsubscribe button', colour: 'violet', reverse: true, at: 900 }, { do: 'packet', edge: 'y', label: 'one-click POST', colour: 'violet', reverse: true, at: 1700 }],
    },
    {
      id: 'spam-rate', title: 'Keep complaints down',
      caption: 'Gmail wants the rate of people marking your mail as spam below 0.1%, and never 0.3% or more. Above that, mail goes to spam or is refused and Google won’t help. Postmaster Tools shows your rate daily.',
      actions: [{ do: 'badge', target: 'gmail', text: 'spam rate < 0.1%', tone: 'ok' }, { do: 'badge', target: 'reader', text: 'marked as spam', tone: 'warn', at: 600 }],
    },
    {
      id: 'basics', title: 'The basics everyone needs',
      caption: 'Sending IP addresses need matching forward and reverse DNS, connections should use TLS, and messages must be properly formatted. These apply to every sender to Gmail, not just bulk senders.',
      actions: [{ do: 'badge', target: 'dns', text: 'PTR ↔ A match', tone: 'ok' }, { do: 'packet', edge: 'y', label: 'TLS', locked: true }],
    },
    {
      id: 'enforce', title: 'What failure looks like',
      caption: 'Since November 2025 Gmail rejects non-compliant mail: 4.7.x replies delay it, 5.7.x replies refuse it (5.7.26 for failed authentication). Outlook.com refuses high-volume mail without SPF, DKIM and DMARC with 550 5.7.515. Read the bounce for the code.',
      actions: [{ do: 'packet', edge: 'o', label: 'no DMARC', colour: 'rose' }, { do: 'badge', target: 'outlook', text: '550 5.7.515', tone: 'fail', at: 800 }, { do: 'badge', target: 'gmail', text: '550 5.7.26', tone: 'fail', at: 800 }],
    },
    {
      id: 'scope', title: 'Where the rules apply',
      caption: 'Gmail’s rules cover mail to personal Gmail accounts, not to companies using Google Workspace, and Outlook.com’s cover consumer addresses only. But business mail filters reward the same things, so meeting them helps everywhere.',
      actions: [{ do: 'highlight', target: ['gmail', 'yahoo', 'outlook'], colour: 'lime' }],
    },
  ],
  related: { tools: ['email-auth-record-generator', 'domain-health-check', 'email-header-analyzer'], walkthroughs: ['mail-flow-spf-dkim-dmarc', 'forwarding-spf-arc', 'bounce-ndr-dsn'] },
}
