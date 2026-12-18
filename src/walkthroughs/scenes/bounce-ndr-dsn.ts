import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * SMTP replies (RFC 5321): 2xx success, 4xx transient (retry), 5xx permanent. Enhanced status codes (RFC 3463):
 * class.subject.detail, e.g. 5.1.1 bad destination mailbox, 5.2.2 mailbox full, 4.7.x / 5.7.x security or policy.
 * Delivery Status Notifications (RFC 3464): multipart/report with a human-readable part, a message/delivery-status
 * part (Reporting-MTA, Final-Recipient, Action, Status, Remote-MTA, Diagnostic-Code) and the original headers.
 * Rejecting during the SMTP session avoids backscatter from accept-then-bounce. Gmail's 550 5.7.26 and Outlook.com's
 * 550 5.7.515 are authentication rejections. Names fictional.
 */
export const bounceNdrDsn: Scene = {
  slug: 'bounce-ndr-dsn',
  title: 'A bounce, step by step: reading NDRs and DSN codes',
  summary: 'What happens when an email can’t be delivered: SMTP reply codes, temporary vs permanent failures, how the bounce message (NDR or DSN) is built, and how to read it to find who rejected the mail and why.',
  category: 'email',
  notation: 'sequence',
  canvas: { w: 1200, h: 600 },
  nodes: lifelines([{ id: 'alex', label: 'Alex (sender)' }, { id: 'contoso', label: 'Contoso mail server' }, { id: 'fabrikam', label: 'mx.fabrikam.com' }], 1200, { w: 240 }),
  edges: messages([
    ['submit', 'alex', 'contoso', 'Send to jo@fabrikam.com'],
    ['rcpt', 'contoso', 'fabrikam', 'MAIL FROM, RCPT TO:<jo@fabrikam.com>'],
    ['temp', 'fabrikam', 'contoso', '451 4.7.1 Try again later', true],
    ['retry', 'contoso', 'fabrikam', 'Retry: RCPT TO:<jo@fabrikam.com>'],
    ['perm', 'fabrikam', 'contoso', '550 5.1.1 User unknown', true],
    ['ndr', 'contoso', 'alex', 'Undeliverable: NDR with the DSN details', true],
  ], { y0: 140, step: 66 }),
  steps: [
    {
      id: 'submit', title: 'The message leaves',
      caption: 'Alex sends to jo@fabrikam.com. Alex’s mail server accepts it, looks up Fabrikam’s MX record and opens an SMTP connection to mx.fabrikam.com. From here, every step gets a three-digit reply code.',
      actions: [{ do: 'draw', edge: 'submit' }, { do: 'packet', edge: 'submit', label: 'message' }, { do: 'draw', edge: 'rcpt', at: 900 }, { do: 'packet', edge: 'rcpt', label: 'RCPT TO', at: 900, locked: true }],
    },
    {
      id: 'codes', title: 'Reply codes: 2, 4 or 5',
      caption: 'A reply starting with 2 means accepted. 4 means a temporary problem: try again later. 5 means permanent: don’t retry. The enhanced code after it, like 5.1.1, adds detail: the middle digit 1 is about the address, 2 the mailbox, 4 routing, 7 security or policy.',
      actions: [{ do: 'badge', target: 'fabrikam', text: '2 ok · 4 retry · 5 stop', tone: 'ok' }, { do: 'highlight', target: 'fabrikam', colour: 'violet' }],
    },
    {
      id: 'temp', title: 'A temporary failure is retried',
      caption: 'Fabrikam answers 451 4.7.1: try later, perhaps greylisting or rate limiting. Contoso keeps the message in its queue and tries again on a schedule. Alex may get a “delayed” warning, but no bounce yet.',
      actions: [{ do: 'draw', edge: 'temp' }, { do: 'packet', edge: 'temp', label: '451 4.7.1', colour: 'amber' }, { do: 'badge', target: 'contoso', text: 'queued, retrying', tone: 'warn', at: 900 }],
    },
    {
      id: 'perm', title: 'A permanent failure ends it',
      caption: 'On the retry Fabrikam answers 550 5.1.1: there is no such user. A 5xx reply means retrying won’t help, so Contoso stops. Servers also give up on temporary failures in the end, after hours or days depending on their settings.',
      actions: [{ do: 'draw', edge: 'retry' }, { do: 'packet', edge: 'retry', label: 'retry', locked: true }, { do: 'draw', edge: 'perm', at: 900 }, { do: 'packet', edge: 'perm', label: '550 5.1.1', colour: 'rose', at: 900 }],
    },
    {
      id: 'ndr', title: 'The bounce is built',
      caption: 'Contoso sends Alex a non-delivery report. Inside is a Delivery Status Notification: a readable explanation, a machine-readable block with the status and the remote server’s exact reply, and a copy of the original headers.',
      actions: [{ do: 'draw', edge: 'ndr' }, { do: 'packet', edge: 'ndr', label: 'NDR', colour: 'amber' }, { do: 'badge', target: 'alex', text: 'Undeliverable', tone: 'fail', at: 900 }],
    },
    {
      id: 'read', title: 'Reading it: who said no?',
      caption: 'Look for Remote-MTA (the server that refused), Status (the enhanced code) and Diagnostic-Code (its exact words). If the refusal came from your own server, the fix is yours; if it came from the recipient’s, the text usually says what they object to.',
      actions: [{ do: 'badge', target: 'fabrikam', text: 'Remote-MTA: mx.fabrikam.com', tone: 'warn' }, { do: 'highlight', target: ['alex', 'fabrikam'], colour: 'amber' }],
    },
    {
      id: 'common', title: 'Codes you’ll see most',
      caption: '5.1.1: the address doesn’t exist, so check spelling. 5.2.2: mailbox full. 5.7.1: refused by policy. Gmail’s 5.7.26 and Outlook.com’s 5.7.515: the sending domain failed authentication. 4.7.x from big providers usually means rate limiting.',
      actions: [{ do: 'badge', target: 'alex', text: '5.7.26 → fix SPF/DKIM', tone: 'warn' }, { do: 'highlight', target: 'contoso', colour: 'violet' }],
    },
    {
      id: 'backscatter', title: 'Reject, don’t accept-then-bounce',
      caption: 'Good servers refuse bad mail during the SMTP conversation, so the sending server writes the bounce. Accepting first and bouncing later sends NDRs to forged sender addresses (backscatter), which can get your server blocklisted.',
      actions: [{ do: 'highlight', target: 'fabrikam', colour: 'lime' }, { do: 'badge', target: 'fabrikam', text: 'reject in session ✓', tone: 'ok' }],
    },
  ],
  related: { tools: ['mail-flow-troubleshooter', 'email-header-analyzer', 'domain-health-check'], walkthroughs: ['mail-flow-spf-dkim-dmarc', 'bulk-sender-requirements', 'm365-smtp-relay-options'] },
}
