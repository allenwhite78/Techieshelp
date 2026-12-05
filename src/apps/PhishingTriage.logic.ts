/**
 * Guided triage of a reported email: weighted signals give a verdict and the next steps.
 */

export type Answer = 'yes' | 'no' | 'unsure' | ''
export type Signal = { key: string; group: string; question: string; help?: string; weight: number; kind?: 'bec' | 'cred' | 'malware' | 'spam' | 'safe' }

export const SIGNALS: Signal[] = [
  // Sender
  { key: 'lookalike', group: 'Sender', question: 'Is the sender’s domain a lookalike of a real one (rn for m, extra letters, wrong TLD)?', help: 'e.g. micros0ft-support.com, contoso-invoices.co', weight: 4 },
  { key: 'display', group: 'Sender', question: 'Does the display name not match the actual address?', help: '“IT Service Desk” <random@gmail.com>', weight: 3 },
  { key: 'replyto', group: 'Sender', question: 'Does Reply-To go somewhere different from the sender?', weight: 3, kind: 'bec' },
  { key: 'external', group: 'Sender', question: 'Is it from outside, but claims to be from inside the organisation?', help: 'Look for the External tag or banner', weight: 3 },
  { key: 'firsttime', group: 'Sender', question: 'Is this the first time anyone has had mail from this sender?', weight: 1 },
  { key: 'authfail', group: 'Sender', question: 'Do the headers show SPF, DKIM or DMARC failing?', help: 'Check with the Email Header Analyzer', weight: 4 },
  { key: 'internalcompromise', group: 'Sender', question: 'Is it from a real colleague or supplier, but out of character?', help: 'A compromised account sends phishing that passes every check', weight: 3, kind: 'bec' },
  // Content
  { key: 'urgent', group: 'Content', question: 'Does it pressure you: urgent, final notice, account closure, legal action?', weight: 2 },
  { key: 'credentials', group: 'Content', question: 'Does it ask you to sign in, verify your account or re-enter a password?', weight: 3, kind: 'cred' },
  { key: 'payment', group: 'Content', question: 'Does it ask to change bank details, pay an invoice urgently or buy gift cards?', weight: 4, kind: 'bec' },
  { key: 'mfa', group: 'Content', question: 'Does it mention MFA, a code, a QR code to scan, or approving a sign-in?', weight: 3, kind: 'cred' },
  { key: 'generic', group: 'Content', question: 'Is the greeting generic or the writing unlike the supposed sender?', weight: 1 },
  { key: 'unexpected', group: 'Content', question: 'Was it unexpected (a delivery, a shared file, a voicemail or a refund you weren’t waiting for)?', weight: 2 },
  { key: 'marketing', group: 'Content', question: 'Is it just unwanted marketing with an unsubscribe link and nothing asked of you?', weight: -3, kind: 'spam' },
  // Links
  { key: 'linkmismatch', group: 'Links and attachments', question: 'Does a link’s real address (hover over it) differ from the text shown?', weight: 4, kind: 'cred' },
  { key: 'loginpage', group: 'Links and attachments', question: 'Does a link open a sign-in page that isn’t on the real company’s domain?', weight: 5, kind: 'cred' },
  { key: 'shortener', group: 'Links and attachments', question: 'Are links hidden behind shorteners, redirects or file-sharing sites?', weight: 2 },
  { key: 'qr', group: 'Links and attachments', question: 'Is there a QR code to scan with your phone?', help: '“Quishing” moves the click to an unmanaged device', weight: 3, kind: 'cred' },
  { key: 'riskyfile', group: 'Links and attachments', question: 'Is there a risky attachment: .html, .htm, .svg, .iso, .img, .zip, .one, .lnk, .js or macro-enabled Office (.docm, .xlsm)?', weight: 4, kind: 'malware' },
  { key: 'password', group: 'Links and attachments', question: 'Is the attachment password-protected, with the password in the email?', help: 'Hides the content from scanning', weight: 4, kind: 'malware' },
  // Verification
  { key: 'verified', group: 'Verification', question: 'Did you confirm with the sender using contact details you already had (not those in the email)?', help: 'Answer Yes only if they confirmed they sent it', weight: -8, kind: 'safe' },
]
export const GROUPS = [...new Set(SIGNALS.map((s) => s.group))]

export type Impact = { clicked: boolean; entered: boolean; opened: boolean; replied: boolean; paid: boolean; many: boolean }
export type Verdict = { label: 'Likely safe' | 'Spam' | 'Suspicious' | 'Phishing' | 'Business email compromise' | 'Not enough information'; tone: 'good' | 'warn' | 'bad'; score: number; type?: string; reasons: string[] }

export function verdict(a: Record<string, Answer>): Verdict {
  const answered = SIGNALS.filter((s) => a[s.key] === 'yes' || a[s.key] === 'no')
  let score = 0
  const reasons: string[] = []
  const kinds = new Map<string, number>()
  for (const s of SIGNALS) {
    if (a[s.key] === 'yes') {
      score += s.weight
      if (s.weight > 0) reasons.push(s.question.replace(/\?$/, ''))
      if (s.kind) kinds.set(s.kind, (kinds.get(s.kind) ?? 0) + s.weight)
    } else if (a[s.key] === 'unsure' && s.weight > 0) score += s.weight / 3
  }
  if (answered.length < 4) return { label: 'Not enough information', tone: 'warn', score, reasons }
  if (a.verified === 'yes') return { label: 'Likely safe', tone: 'good', score, reasons: ['The sender confirmed it through a channel you already trust.'] }
  const top = [...kinds.entries()].filter(([k]) => k !== 'spam' && k !== 'safe').sort((x, y) => y[1] - x[1])[0]?.[0]
  const type = top === 'bec' ? 'Payment or impersonation fraud' : top === 'cred' ? 'Credential phishing' : top === 'malware' ? 'Malware delivery' : undefined
  if ((kinds.get('bec') ?? 0) >= 4 && score >= 6) return { label: 'Business email compromise', tone: 'bad', score, type, reasons }
  if (score >= 8) return { label: 'Phishing', tone: 'bad', score, type, reasons }
  if (score >= 4) return { label: 'Suspicious', tone: 'warn', score, type, reasons }
  if (a.marketing === 'yes') return { label: 'Spam', tone: 'warn', score, reasons: ['Unwanted marketing; nothing malicious was found.'] }
  return { label: 'Likely safe', tone: 'good', score, reasons: reasons.length ? reasons : ['No strong warning signs.'] }
}

export function nextSteps(v: Verdict, i: Impact): string[] {
  const s: string[] = []
  if (v.tone === 'good') return ['Thank the reporter; reporting suspicious mail is exactly right.', 'If in any doubt, submit it to Microsoft as a possible false positive or negative so filtering improves.']
  if (v.label === 'Spam') return ['Report it as junk and block the sender if it continues.', 'Thank the reporter.']
  if (i.entered) s.push('URGENT: reset the user’s password, revoke all sessions and review their MFA methods (an attacker may have registered their own).', 'Check sign-in logs for the account from unfamiliar IPs and countries since the email arrived.', 'Check for new inbox rules, forwarding and app consents: use the Compromised account response task in the PowerShell admin builder.')
  if (i.opened) s.push('Isolate the device (Defender for Endpoint: Isolate device) and run a full scan before it reconnects.', 'Check the device timeline for new processes, scheduled tasks and outbound connections.')
  if (i.paid) s.push('Call the bank immediately to try to recall the payment, and report it (Action Fraud in the UK, IC3 in the US).', 'Verify any changed supplier bank details by phone using numbers you already hold.')
  if (i.replied) s.push('Find out what was shared, and warn anyone whose data was included.')
  if (i.clicked && !i.entered) s.push('Clicking alone is usually low risk, but check for downloads and confirm nothing was entered.')
  s.push(
    'Find and remove every copy: Purview content search by sender or subject, then purge (Find and purge task in the PowerShell admin builder).',
    'Block the sender domain and any URLs in the Tenant Allow/Block List.',
    'Submit the message to Microsoft (Defender portal → Submissions) so the filters learn.',
    'Extract the indicators with the IOC Extractor and share them defanged with your security team.',
  )
  if (i.many) s.push('Several people received it: send a short warning to staff with a screenshot, and tell them not to forward it.')
  if (v.label === 'Business email compromise') s.push('Contact the impersonated person or supplier through known details: their account may be compromised.')
  return s
}

export function ticketNote(v: Verdict, a: Record<string, Answer>, i: Impact, meta: { subject: string; sender: string; reporter: string; received: string }): string {
  const yes = SIGNALS.filter((s) => a[s.key] === 'yes' && s.weight > 0).map((s) => `- ${s.question.replace(/\?$/, '')}`)
  const impact = [i.clicked && 'clicked a link', i.entered && 'entered credentials', i.opened && 'opened an attachment', i.replied && 'replied', i.paid && 'made a payment'].filter(Boolean)
  return [
    `Phishing triage: ${v.label}${v.type ? ` (${v.type})` : ''}`,
    '',
    `Subject:   ${meta.subject || '(not given)'}`,
    `Sender:    ${meta.sender ? meta.sender.replace(/\./g, '[.]').replace('@', '[@]') : '(not given)'}`,
    `Reported:  ${meta.reporter || '(not given)'}${meta.received ? `, received ${meta.received}` : ''}`,
    `User actions: ${impact.length ? impact.join(', ') : 'none (reported without interacting)'}`,
    '',
    'Indicators:',
    ...(yes.length ? yes : ['- none recorded']),
    '',
    'Actions:',
    ...nextSteps(v, i).map((x) => `- [ ] ${x}`),
  ].join('\n')
}
