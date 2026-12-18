import type { Scene } from '../types'

/**
 * Shared-domain coexistence between Microsoft 365 and Google Workspace while users move. One MX for contoso.com
 * (here Exchange Online). Users still on Google exist in Exchange Online as mail users or contacts whose external
 * address uses a routing subdomain (g.contoso.com) that is added in Google Workspace and whose MX points to Google;
 * Microsoft 365 users are reachable from Google through split delivery to a routing address (m.contoso.com or the
 * tenant's onmicrosoft.com domain). SPF includes spf.protection.outlook.com and _spf.google.com; each system signs
 * DKIM with its own selector. Microsoft Learn: Google Workspace migration prerequisites; Google Workspace Admin
 * help: split delivery. Names fictional.
 */
export const workspaceM365Coexistence: Scene = {
  slug: 'workspace-m365-coexistence',
  title: 'Google Workspace and Microsoft 365 coexistence mail flow',
  summary: 'How mail reaches the right mailbox while one email domain is split between Google Workspace and Microsoft 365 during a migration: one MX, routing subdomains, split delivery, and SPF and DKIM for both.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'internet', kind: 'net:server', label: 'Sender on the internet', sublabel: 'to anyone@contoso.com', x: 20, y: 230, w: 200, h: 110 },
    { id: 'dns', kind: 'net:dns', label: 'DNS for contoso.com', sublabel: 'MX → Exchange Online', x: 20, y: 30, w: 200, h: 100 },
    { id: 'eol', kind: 'net:cloud', label: 'Microsoft 365', sublabel: 'MX for contoso.com', x: 420, y: 230, w: 220, h: 110 },
    { id: 'gws', kind: 'net:cloud', label: 'Google Workspace', sublabel: 'also holds g.contoso.com', x: 420, y: 440, w: 220, h: 110 },
    { id: 'amy', kind: 'net:user', label: 'amy@contoso.com', sublabel: 'already moved', x: 920, y: 120, w: 220, h: 110 },
    { id: 'ben', kind: 'net:user', label: 'ben@contoso.com', sublabel: 'still on Google', x: 920, y: 400, w: 220, h: 110 },
  ],
  edges: [
    { id: 'in', from: 'internet', to: 'eol', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'mxq', from: 'internet', to: 'dns', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'toamy', from: 'eol', to: 'amy', kind: 'net:link', fromSide: 'right', toSide: 'left' },
    { id: 'e2g', from: 'eol', to: 'gws', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'toben', from: 'gws', to: 'ben', kind: 'net:link', fromSide: 'right', toSide: 'left' },
  ],
  steps: [
    {
      id: 'one-mx', title: 'One domain, two systems, one MX',
      caption: 'During a migration some contoso.com users are in Microsoft 365 and some are still in Google Workspace. The domain can have only one set of MX records, so every message arrives at one system first, here Microsoft 365, which must pass on mail for the rest.',
      actions: [{ do: 'packet', edge: 'mxq', label: 'MX contoso.com?' }, { do: 'packet', edge: 'mxq', label: 'Exchange Online', colour: 'lime', reverse: true, at: 800 }],
    },
    {
      id: 'moved', title: 'Moved users: delivered directly',
      caption: 'Mail for amy@contoso.com arrives at Exchange Online, which finds her mailbox and delivers it. Nothing special is needed for people who have already moved.',
      actions: [{ do: 'packet', edge: 'in', label: 'to amy' }, { do: 'packet', edge: 'toamy', label: 'mailbox', colour: 'lime', at: 800 }],
    },
    {
      id: 'mailuser', title: 'Unmoved users: a forwarding object',
      caption: 'Ben still uses Google. In Microsoft 365 he exists as a mail user (or contact) whose external address is ben@g.contoso.com. That keeps him in the address list and stops Exchange rejecting mail for an unknown recipient.',
      actions: [{ do: 'badge', target: 'eol', text: 'ben → ben@g.contoso.com', tone: 'ok' }, { do: 'packet', edge: 'in', label: 'to ben' }],
    },
    {
      id: 'subdomain', title: 'The routing subdomain',
      caption: 'g.contoso.com is a subdomain added to Google Workspace as an alias domain, with its MX pointing to Google. Exchange looks up that MX and hands the message to Google, which delivers it to Ben’s mailbox.',
      actions: [{ do: 'packet', edge: 'e2g', label: 'to ben@g.contoso.com' }, { do: 'packet', edge: 'toben', label: 'mailbox', colour: 'lime', at: 800 }],
    },
    {
      id: 'reverse', title: 'From Google to moved users',
      caption: 'Google still thinks it owns contoso.com, so when Ben writes to Amy it would look for her mailbox in Google. Split delivery (a routing rule) sends mail for users Google doesn’t host to Microsoft 365, using a routing address like Amy’s onmicrosoft.com one.',
      actions: [{ do: 'packet', edge: 'e2g', label: 'Ben → Amy', reverse: true, colour: 'violet' }, { do: 'packet', edge: 'toamy', label: 'mailbox', colour: 'lime', at: 800 }],
    },
    {
      id: 'auth', title: 'SPF and DKIM for both',
      caption: 'Both systems send as contoso.com, so the SPF record includes spf.protection.outlook.com and _spf.google.com. Each system signs DKIM with its own selector, and DMARC passes for mail from either side. Check SPF stays within its 10-lookup limit.',
      actions: [{ do: 'badge', target: 'dns', text: 'SPF: both includes', tone: 'ok' }, { do: 'highlight', target: ['eol', 'gws'], colour: 'lime' }],
    },
    {
      id: 'move', title: 'As each user moves',
      caption: 'When Ben’s mailbox is migrated, replace his mail user with a real mailbox in Microsoft 365, and add him to Google’s split-delivery list. Batch moves keep both lists short and easy to check.',
      actions: [{ do: 'badge', target: 'ben', text: 'migrated → mailbox', tone: 'ok' }, { do: 'highlight', target: 'ben', colour: 'violet' }],
    },
    {
      id: 'finish', title: 'Finishing the migration',
      caption: 'Once everyone has moved, remove the routing rules, the subdomain and Google’s SPF include. Calendar free/busy between the two needs separate set-up and isn’t covered by mail routing.',
      actions: [{ do: 'dim', except: ['internet', 'eol', 'amy', 'in', 'toamy'] }, { do: 'highlight', target: 'eol', colour: 'lime' }],
    },
  ],
  related: { tools: ['email-auth-record-generator', 'mail-flow-troubleshooter', 'domain-health-check'], walkthroughs: ['exchange-hybrid-mail-routing', 'mail-flow-spf-dkim-dmarc', 'm365-smtp-relay-options'] },
}
