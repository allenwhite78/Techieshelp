import type { Scene } from '../types'

/**
 * Three ways for devices and apps to send through Exchange Online (Microsoft Learn: "How to set up a multifunction
 * device or application to send email using Microsoft 365"): SMTP AUTH client submission to smtp.office365.com:587
 * with a mailbox sign-in; Direct Send to the tenant's MX endpoint on port 25 without authentication, internal
 * recipients only; and SMTP relay through an inbound connector that recognises the organisation by static IP or
 * certificate. Basic auth for SMTP AUTH (Exchange Team, 27 Jan 2026): unchanged to December 2026, disabled by
 * default for existing tenants at the end of December 2026 (admins can re-enable), final removal date to be announced
 * in the second half of 2027; failures return 550 5.7.30. Reject Direct Send (Set-OrganizationConfig
 * -RejectDirectSend $true; GA 16 Nov 2026) returns 550 5.7.68 for unapproved Direct Send. Names fictional.
 */
export const m365SmtpRelayOptions: Scene = {
  slug: 'm365-smtp-relay-options',
  title: 'Microsoft 365 mail from devices: SMTP AUTH vs Direct Send vs connector relay',
  summary: 'The three ways a printer, scanner or app can send email through Microsoft 365, who each can reach, how basic auth retirement and Reject Direct Send affect them, and which to choose.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1200, h: 560 },
  nodes: [
    { id: 'device', kind: 'net:client', label: 'Scanner or app', sublabel: 'Contoso office', x: 30, y: 220, w: 190, h: 110 },
    { id: 'fw', kind: 'net:firewall', label: 'Office firewall', sublabel: 'static IP 198.51.100.20', x: 290, y: 220, w: 190, h: 110 },
    { id: 'eol', kind: 'net:cloud', label: 'Exchange Online', sublabel: 'contoso.com tenant', x: 560, y: 220, w: 200, h: 110 },
    { id: 'staff', kind: 'net:user', label: 'Staff mailbox', sublabel: 'internal', x: 950, y: 80, w: 200, h: 110 },
    { id: 'ext', kind: 'net:user', label: 'Customer', sublabel: 'external address', x: 950, y: 370, w: 200, h: 110 },
  ],
  edges: [
    { id: 'lan', from: 'device', to: 'fw', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'wan', from: 'fw', to: 'eol', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'int', from: 'eol', to: 'staff', kind: 'net:link', fromSide: 'right', toSide: 'left' },
    { id: 'out', from: 'eol', to: 'ext', kind: 'net:link', fromSide: 'right', toSide: 'left' },
  ],
  steps: [
    {
      id: 'three', title: 'Three ways in',
      caption: 'A device can sign in like a mail client (SMTP AUTH), drop mail onto your tenant’s MX without signing in (Direct Send), or send through a connector that recognises your office (SMTP relay). They differ in who they can reach and what can break.',
      actions: [{ do: 'highlight', target: ['device', 'eol'] }],
    },
    {
      id: 'smtp-auth', title: 'SMTP AUTH: sign in as a mailbox',
      caption: 'The device connects to smtp.office365.com on port 587, starts TLS and signs in as a licensed mailbox. It can send to anyone, inside or outside, as that mailbox, within its sending limits. Nothing about your network needs to be fixed.',
      actions: [{ do: 'badge', target: 'device', text: 'smtp.office365.com:587', tone: 'ok' }, { do: 'packet', edge: 'lan', label: 'AUTH', locked: true }, { do: 'packet', edge: 'wan', label: 'AUTH', at: 600, locked: true }, { do: 'packet', edge: 'out', label: 'to anyone', colour: 'lime', at: 1300 }],
    },
    {
      id: 'basic-auth', title: 'Basic auth is being switched off',
      caption: 'Most old devices sign in with a password (basic auth). Microsoft disables that for SMTP AUTH by default at the end of December 2026; admins can still turn it back on until a final date, due to be announced in the second half of 2027. OAuth keeps working.',
      actions: [{ do: 'badge', target: 'eol', text: '550 5.7.30 basic auth', tone: 'fail' }, { do: 'highlight', target: 'device', colour: 'amber' }],
    },
    {
      id: 'direct-send', title: 'Direct Send: no sign-in, internal only',
      caption: 'The device sends on port 25 to your tenant’s MX host (contoso-com.mail.protection.outlook.com) with no sign-in. It can deliver only to your own mailboxes, and because anyone can do the same with your domain, it’s a favourite of phishing campaigns.',
      actions: [{ do: 'packet', edge: 'wan', label: 'port 25, no auth' }, { do: 'packet', edge: 'int', label: 'internal only', colour: 'lime', at: 800 }, { do: 'badge', target: 'ext', text: 'not reachable', tone: 'warn', at: 800 }],
    },
    {
      id: 'reject', title: 'Reject Direct Send',
      caption: 'Set-OrganizationConfig -RejectDirectSend $true makes Exchange Online refuse unauthenticated mail using your own domain unless it comes through a connector you set up. It became generally available in November 2026; new tenants will get it on.',
      actions: [{ do: 'packet', edge: 'wan', label: 'port 25, no auth', colour: 'rose' }, { do: 'badge', target: 'eol', text: '550 5.7.68 not allowed', tone: 'fail', at: 800 }],
    },
    {
      id: 'relay', title: 'Connector relay: recognise the office',
      caption: 'An inbound connector for your organisation’s email server accepts mail from your office’s static public IP or a certificate. Devices send on port 25 to your MX host with no sign-in and can reach external recipients. It still works with Reject Direct Send on.',
      actions: [{ do: 'badge', target: 'fw', text: 'connector: IP 198.51.100.20', tone: 'ok' }, { do: 'packet', edge: 'wan', label: 'from known IP' }, { do: 'packet', edge: 'out', label: 'to anyone', colour: 'lime', at: 800 }, { do: 'packet', edge: 'int', label: 'internal', colour: 'lime', at: 800 }],
    },
    {
      id: 'choose', title: 'Which one to use',
      caption: 'Supports OAuth: use SMTP AUTH with OAuth (or Microsoft Graph for apps). Older devices: a connector relay from a static IP, or a small relay server that signs in with OAuth. Keep Direct Send only if you can’t do either, then turn on Reject Direct Send.',
      actions: [{ do: 'highlight', target: ['fw', 'eol'], colour: 'lime' }],
    },
    {
      id: 'find', title: 'Finding what still uses old methods',
      caption: 'The SMTP AUTH clients report in the Exchange admin centre shows which accounts submit mail and whether they use basic auth or OAuth. Message trace shows Direct Send traffic arriving with no connector. Fix those before the switches flip.',
      actions: [{ do: 'badge', target: 'eol', text: 'SMTP AUTH clients report', tone: 'ok' }, { do: 'highlight', target: 'eol', colour: 'violet' }],
    },
  ],
  related: { tools: ['mail-flow-troubleshooter', 'email-auth-record-generator', 'email-header-analyzer'], walkthroughs: ['exchange-hybrid-mail-routing', 'mail-flow-spf-dkim-dmarc', 'bounce-ndr-dsn'] },
}
