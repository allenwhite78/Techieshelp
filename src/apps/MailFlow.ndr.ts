/**
 * Non-delivery report (bounce) decoding: enhanced status codes (RFC 3463, 7372, 7505),
 * plus the specific codes used by Exchange Online and Gmail. Last checked December 2026.
 */

export type Who = 'sender' | 'sender-admin' | 'recipient-admin' | 'wait'
export type Code = { code: string; title: string; meaning: string; fix: string; who: Who; provider?: 'microsoft' | 'google' }

export const WHO_LABEL: Record<Who, string> = {
  sender: 'The sender can fix this',
  'sender-admin': 'The sender’s email admin needs to act',
  'recipient-admin': 'The recipient’s email admin needs to act',
  wait: 'Temporary: it may clear on its own',
}

/** Specific codes, matched before the generic RFC meanings. Ranges are written as 5.7.606-649. */
export const CODES: Code[] = [
  // Exchange Online
  { code: '4.4.7', title: 'Message expired', meaning: 'The sending server kept retrying but couldn’t deliver before its retry period ran out (usually 1–2 days).', fix: 'Check the recipient domain’s MX records and that its mail servers are reachable. Look at earlier delay notices for the underlying error.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '4.4.316', title: 'Connection refused', meaning: 'The receiving server refused the connection or didn’t answer.', fix: 'The recipient’s mail server or gateway may be down or blocking the sender’s IP. If it persists, contact the recipient’s admin.', who: 'wait', provider: 'microsoft' },
  { code: '4.7.500-699', title: 'Throttled: access denied, try again later', meaning: 'Exchange Online is slowing down mail from a new or unusual sending IP while it builds reputation.', fix: 'Mail will retry and normally gets through. Send at a steady rate from new IPs, and make sure SPF, DKIM and DMARC pass.', who: 'wait', provider: 'microsoft' },
  { code: '5.0.350', title: 'Rejected by the recipient’s server', meaning: 'A generic error passed back from the recipient’s system; the real reason is in the text after the code (often x-dg-ref).', fix: 'Read the full diagnostic text. Common causes are a policy or spam rule at the recipient’s side.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.1.0', title: 'Sender denied', meaning: 'The sender’s address isn’t valid or isn’t allowed by the receiving system.', fix: 'Check the From address is valid and the mailbox exists. For apps and devices, check the address they send as.', who: 'sender', provider: 'microsoft' },
  { code: '5.1.8', title: 'Bad outbound sender', meaning: 'The sending account has been blocked from sending because it sent spam, usually because it was compromised.', fix: 'Reset the password, revoke sessions and check for inbox rules, then remove the user from Restricted entities in the Defender portal.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.1.10', title: 'Recipient not found', meaning: 'The recipient’s address doesn’t exist in the destination organisation.', fix: 'Check the spelling. Clear the address from Outlook’s autocomplete list in case an old entry is being used. If it should exist, the recipient’s admin must check the mailbox or contact.', who: 'sender', provider: 'microsoft' },
  { code: '5.1.90', title: 'Daily recipient limit reached', meaning: 'The sender has reached the daily limit of recipients (10,000 a day in Exchange Online).', fix: 'Wait 24 hours. For bulk mail, use a dedicated email sending service rather than a mailbox.', who: 'sender', provider: 'microsoft' },
  { code: '5.2.2', title: 'Mailbox full or sending limit exceeded', meaning: 'The recipient’s mailbox is over its quota, or the sender exceeded a submission limit.', fix: 'The recipient needs to clear space or their admin needs to raise the quota (or enable archiving). If it’s a sending limit, wait and try later.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.2.121', title: 'Recipient’s per-hour message limit from this sender', meaning: 'The recipient has received too many messages from this sender in an hour.', fix: 'Wait an hour, and reduce automated messages to this recipient.', who: 'sender', provider: 'microsoft' },
  { code: '5.2.122', title: 'Recipient’s per-hour message limit', meaning: 'The recipient has received too many messages in an hour from all senders.', fix: 'Wait, then try again. The recipient may be receiving a flood of mail.', who: 'wait', provider: 'microsoft' },
  { code: '5.4.1', title: 'Recipient address rejected: access denied', meaning: 'The recipient domain is in Exchange Online, but the address doesn’t exist there (Directory-Based Edge Blocking), or the domain isn’t set up correctly.', fix: 'Check the address. If the domain was recently moved, the recipient’s admin should check the accepted domain type and MX records.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.4.6', title: 'Routing loop', meaning: 'The message bounced back and forth between servers, often because of forwarding or a connector misconfiguration.', fix: 'Check forwarding rules, hybrid connectors and accepted domain settings (Authoritative vs Internal relay).', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.4.14', title: 'Routing loop detected', meaning: 'Same as 5.4.6: a loop between servers or tenants.', fix: 'Look for forwarding between mailboxes in two systems, or MX records pointing at the wrong place.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.4.300', title: 'Message expired', meaning: 'Delivery was retried until it timed out.', fix: 'Check the recipient’s MX and mail server availability.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.4.310', title: 'DNS domain does not exist', meaning: 'The recipient’s domain has no DNS record, or its MX is wrong.', fix: 'Check the domain spelling, then check its MX records with the domain check.', who: 'sender', provider: 'microsoft' },
  { code: '5.4.316', title: 'Connection refused', meaning: 'Repeated attempts to connect to the recipient’s server were refused.', fix: 'The recipient’s server or firewall is rejecting connections from the sender.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.6.11', title: 'Invalid characters', meaning: 'The message contains bare line feeds or other characters that aren’t allowed, usually from an app or device.', fix: 'Fix the sending application so it uses CRLF line endings, or send through a server that fixes them.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.1', title: 'Delivery not authorised', meaning: 'The sender isn’t allowed to send to this recipient: a restricted group, a transport rule, a relay attempt, or anti-spam policy.', fix: 'Read the text after the code. For groups, the owner may need to allow external senders. For relay, use an authenticated connector.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.7.12', title: 'Sender not authenticated by the organisation', meaning: 'The recipient (usually a group) only accepts mail from inside its organisation.', fix: 'The group owner can allow external senders (Delivery management in the admin centre or Set-DistributionGroup -RequireSenderAuthenticationEnabled $false).', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.7.23', title: 'SPF validation failed', meaning: 'The sending server isn’t listed in the sender domain’s SPF record and the receiver rejects SPF failures.', fix: 'Add the sending service to the domain’s SPF record (check the 10-lookup limit), or send through an authorised server.', who: 'sender-admin' },
  { code: '5.7.57', title: 'Client not authenticated (SMTP)', meaning: 'An app or device tried to send through smtp.office365.com without authenticating, or SMTP AUTH is turned off.', fix: 'Turn on authenticated SMTP for that mailbox, use OAuth, or switch to direct send or an SMTP relay connector.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.64', title: 'Tenant attribution: relay access denied', meaning: 'An on-premises server or app relayed through Exchange Online, but its connector didn’t match (certificate or IP).', fix: 'Check the inbound connector from your organisation’s servers: the sending IP or certificate name must match.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.124', title: 'Sender not in the group’s allowed senders', meaning: 'The group only accepts mail from specific people.', fix: 'Ask the group owner to add the sender to the allowed senders list.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.7.133', title: 'Sender not authenticated for group', meaning: 'The group doesn’t accept mail from outside the organisation.', fix: 'The group owner can allow external senders.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.7.134', title: 'Sender not authenticated for mailbox', meaning: 'The mailbox only accepts mail from inside the organisation.', fix: 'The recipient’s admin can change the mailbox’s message delivery restrictions.', who: 'recipient-admin', provider: 'microsoft' },
  { code: '5.7.501-503', title: 'Spam abuse detected: banned sender', meaning: 'Exchange Online has blocked the sender for sending spam.', fix: 'Check the account for compromise. Then request delisting through the Microsoft delist portal or support.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.506', title: 'Bad HELO', meaning: 'The sending server introduced itself with an invalid name.', fix: 'Configure the sending server to use its real, resolvable host name in HELO/EHLO.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.508', title: 'IPv6 sending limits exceeded', meaning: 'The sending IPv6 range has exceeded its permitted limits.', fix: 'Reduce sending volume, or send over IPv4 while reputation builds.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.509', title: 'DMARC rejected', meaning: 'The message failed DMARC for the sender’s domain, and the domain’s policy is p=reject.', fix: 'Make SPF or DKIM pass and align with the From domain for this sending service. Check the domain with the domain check.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.510', title: 'IPv6 sender not authenticated', meaning: 'Mail over IPv6 must pass SPF or DKIM; this message didn’t.', fix: 'Set up SPF and DKIM for the sending domain, including IPv6 addresses in SPF.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.511', title: 'Banned sender', meaning: 'The sending IP or domain is banned by Exchange Online.', fix: 'Use the Microsoft delist portal (sender.office.com) or contact support, after fixing the cause.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.512', title: 'Message must be RFC 5322 compliant', meaning: 'The message is missing a valid From header.', fix: 'Fix the sending application so every message has a single, valid From address.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.520', title: 'External forwarding blocked', meaning: 'The recipient’s organisation blocks automatic forwarding to external addresses.', fix: 'The admin can allow forwarding for specific users in the outbound spam policy (AutoForwardingMode), or the user can stop forwarding.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.606-649', title: 'Banned sending IP', meaning: 'The sending IP address is on Microsoft’s block list.', fix: 'Request delisting at sender.office.com once you’ve fixed the cause, such as a compromised account or open relay.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.700-749', title: 'Tenant sending threshold exceeded', meaning: 'Exchange Online has stopped the tenant sending, usually because it’s new or has sent suspicious volumes.', fix: 'Contact Microsoft support. Check for compromised accounts and verify the tenant’s domains.', who: 'sender-admin', provider: 'microsoft' },
  { code: '5.7.750', title: 'Unregistered domain', meaning: 'The tenant tried to send from a domain it hasn’t added and verified.', fix: 'Add and verify the domain in Microsoft 365, or send from a verified domain.', who: 'sender-admin', provider: 'microsoft' },
  // Gmail
  { code: '5.7.26', title: 'Unauthenticated: DMARC failed (Gmail)', meaning: 'The message failed the sender domain’s DMARC policy, or failed both SPF and DKIM.', fix: 'Make sure the sending service passes SPF or DKIM aligned with the From domain. Bulk senders need both SPF and DKIM.', who: 'sender-admin', provider: 'google' },
  { code: '5.7.25', title: 'No reverse DNS (PTR)', meaning: 'The sending IP has no PTR record, or it doesn’t match a forward lookup.', fix: 'Ask whoever owns the IP (ISP or cloud provider) to set a PTR record that resolves back to the IP.', who: 'sender-admin', provider: 'google' },
  { code: '4.7.28', title: 'Rate limited for unsolicited mail (Gmail)', meaning: 'Gmail is limiting the sender because of an unusual rate of mail its users mark as spam.', fix: 'Slow down, check Postmaster Tools for spam rate (keep it below 0.3%), and make unsubscribing easy.', who: 'sender-admin', provider: 'google' },
  { code: '5.7.28', title: 'Blocked for unsolicited mail (Gmail)', meaning: 'Gmail has blocked the sender because of a high rate of unsolicited mail.', fix: 'Fix list hygiene and authentication, then check Postmaster Tools.', who: 'sender-admin', provider: 'google' },
  { code: '5.2.1', title: 'Mailbox disabled', meaning: 'The recipient’s account exists but is disabled or suspended.', fix: 'Contact the recipient another way.', who: 'recipient-admin' },
]

/** Generic meanings by subject.detail (RFC 3463, RFC 7372, RFC 7505). */
export const GENERIC: Record<string, string> = {
  '0.0': 'Other or undefined status',
  '1.0': 'Other address status', '1.1': 'Bad destination mailbox address', '1.2': 'Bad destination system address', '1.3': 'Bad destination mailbox address syntax', '1.4': 'Destination mailbox address ambiguous', '1.6': 'Destination mailbox has moved', '1.7': 'Bad sender’s mailbox address syntax', '1.8': 'Bad sender’s system address', '1.10': 'Recipient address has null MX (the domain doesn’t accept mail)',
  '2.0': 'Other or undefined mailbox status', '2.1': 'Mailbox disabled, not accepting messages', '2.2': 'Mailbox full', '2.3': 'Message length exceeds administrative limit', '2.4': 'Mailing list expansion problem',
  '3.0': 'Other or undefined mail system status', '3.1': 'Mail system full', '3.2': 'System not accepting network messages', '3.4': 'Message too big for system',
  '4.0': 'Other or undefined network or routing status', '4.1': 'No answer from host', '4.2': 'Bad connection', '4.3': 'Directory server failure', '4.4': 'Unable to route', '4.5': 'Mail system congestion', '4.6': 'Routing loop detected', '4.7': 'Delivery time expired',
  '5.0': 'Other or undefined protocol status', '5.1': 'Invalid command', '5.2': 'Syntax error', '5.3': 'Too many recipients', '5.4': 'Invalid command arguments',
  '6.0': 'Other or undefined media error', '6.1': 'Media not supported', '6.3': 'Conversion required but not supported',
  '7.0': 'Other or undefined security status', '7.1': 'Delivery not authorised, message refused', '7.2': 'Mailing list expansion prohibited', '7.7': 'Message integrity failure', '7.8': 'Authentication credentials invalid', '7.9': 'Authentication mechanism is too weak', '7.10': 'Encryption needed', '7.13': 'User account disabled',
  '7.20': 'No passing DKIM signature found', '7.21': 'No acceptable DKIM signature found', '7.22': 'No valid author-matched DKIM signature found', '7.23': 'SPF validation failed', '7.24': 'SPF validation error', '7.25': 'Reverse DNS validation failed', '7.26': 'Multiple authentication checks failed', '7.27': 'Sender address has null MX',
}
const SUBJECT: Record<string, string> = { '0': 'Other', '1': 'Addressing', '2': 'Mailbox', '3': 'Mail system', '4': 'Network and routing', '5': 'Mail delivery protocol', '6': 'Message content', '7': 'Security or policy' }
export const SMTP: Record<string, string> = {
  '421': 'Service not available, closing connection (try again later)', '450': 'Mailbox unavailable (busy or temporarily blocked)', '451': 'Local error in processing', '452': 'Insufficient system storage', '454': 'TLS not available temporarily',
  '530': 'Authentication required', '535': 'Authentication credentials invalid', '550': 'Mailbox unavailable or message rejected', '551': 'User not local', '552': 'Exceeded storage allocation', '553': 'Mailbox name not allowed', '554': 'Transaction failed (often rejected as spam or by policy)',
}

function inRange(code: string, pattern: string): boolean {
  if (!pattern.includes('-')) return code === pattern
  const m = pattern.match(/^(\d)\.(\d+)\.(\d+)-(\d+)$/)!
  const [c, s, d] = code.split('.')
  return c === m[1] && s === m[2] && Number(d) >= Number(m[3]) && Number(d) <= Number(m[4])
}

export type Decoded = {
  status: string
  smtp?: string
  permanent: boolean
  specific?: Code
  generic: string
  subject: string
  text: string // the diagnostic text after the code
}

export function decodeCode(status: string, smtp?: string, text = ''): Decoded {
  const [cls, subj, det] = status.split('.')
  const specific = CODES.find((c) => inRange(status, c.code))
  return {
    status,
    smtp,
    permanent: cls === '5',
    specific,
    generic: GENERIC[`${subj}.${det}`] ?? GENERIC[`${subj}.0`] ?? 'Unknown status',
    subject: SUBJECT[subj] ?? 'Unknown',
    text,
  }
}

export type Ndr = {
  codes: Decoded[]
  recipient?: string
  reportingMta?: string
  remoteMta?: string
  provider?: 'microsoft' | 'google' | 'other'
}

/** Pull the status codes and useful fields out of a pasted bounce. */
export function parseNdr(raw: string): Ndr {
  const text = raw.replace(/\r/g, '')
  const found = new Map<string, Decoded>()
  const add = (status: string, smtp?: string, diag = '') => {
    const key = status
    if (!found.has(key) || (diag && !found.get(key)!.text)) found.set(key, decodeCode(status, smtp, diag))
  }
  // "550 5.7.509 Access denied, …" or "Remote server returned '550 5.1.10 RESOLVER…'"
  for (const m of text.matchAll(/\b([245]\d\d)[ -]([245]\.\d{1,3}\.\d{1,3})\b[ :]*([^\n'"]{0,240})/g)) add(m[2], m[1], m[3].trim())
  // "Status: 5.1.1" (delivery status notification) and bare "#5.7.1" (Exchange on-premises)
  for (const m of text.matchAll(/(?:Status:\s*|#)([245]\.\d{1,3}\.\d{1,3})\b/g)) add(m[1])
  const diag = text.match(/Diagnostic-Code:\s*smtp;\s*([^\n]+)/i)?.[1]
  if (diag) { const m = diag.match(/([245]\d\d)[ -]([245]\.\d{1,3}\.\d{1,3})\s*(.*)/); if (m) add(m[2], m[1], m[3]) }
  // A bare SMTP reply code with no enhanced code
  if (!found.size) { const m = text.match(/\b([45]\d\d)[ -]([A-Za-z][^\n]{3,200})/); if (m && SMTP[m[1]]) found.set(m[1], { status: m[1], smtp: m[1], permanent: m[1][0] === '5', generic: SMTP[m[1]], subject: 'SMTP reply', text: m[2].trim() }) }
  const recipient = text.match(/(?:Final|Original)-Recipient:\s*(?:rfc822;)?\s*<?([^\s>]+@[^\s>]+)>?/i)?.[1] ?? text.match(/message to\s+<?([^\s<>]+@[^\s<>]+?)>?\s+(?:couldn[’']t|wasn[’']t|could not)/i)?.[1] ?? text.match(/(?:couldn[’']t be delivered to|wasn[’']t delivered to|delivery to the following recipient[s]? failed[^\n]*\n\s*)\s*([^\s<>]+@[^\s<>]+)/i)?.[1]
  const reportingMta = text.match(/Reporting-MTA:\s*dns;\s*(\S+)/i)?.[1] ?? text.match(/Generating server:\s*(\S+)/i)?.[1]
  const remoteMta = text.match(/Remote-MTA:\s*dns;\s*(\S+)/i)?.[1] ?? text.match(/Receiving server:\s*(\S+)/i)?.[1]
  const provider = /outlook\.com|protection\.outlook|microsoft|exchange|office ?365/i.test(text) ? 'microsoft' : /google|gmail|mx\.google/i.test(text) ? 'google' : 'other'
  // Prefer specific codes, then permanent failures.
  const codes = [...found.values()].sort((a, b) => Number(Boolean(b.specific)) - Number(Boolean(a.specific)) || Number(b.permanent) - Number(a.permanent))
  return { codes, recipient, reportingMta, remoteMta, provider }
}

export const SAMPLE_NDR = `Your message to alex@fabrikam.example couldn't be delivered.
fabrikam.example suspects your message is spam and rejected it.

Diagnostic information for administrators:
Generating server: AM6PR02MB4567.eurprd02.prod.outlook.com

alex@fabrikam.example
Remote server returned '550 5.7.509 Access denied, sending domain contoso.example does not pass DMARC verification and has a DMARC policy of reject. [AM6PEPF0000ABCD.eurprd02.prod.outlook.com 2026-12-06T09:14:22.512Z 08DD1234ABCDEF01]'

Original message headers:
Received: from mailer.contoso.example (192.0.2.25) by AM6PEPF0000ABCD.mail.protection.outlook.com
From: Newsletter <news@contoso.example>
Subject: December update`
