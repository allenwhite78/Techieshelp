/**
 * "Show me how this email was checked" (competitive improvements §7): builds an animated walkthrough scene from
 * pasted headers, using only what the receiving server recorded (Authentication-Results, Received-SPF, Received).
 * Pure and deterministic, in the browser; headers are never sent or stored.
 *
 * Masking (on by default) swaps every domain, host name and IP for a placeholder (RFC 2606 names, RFC 5737
 * addresses) so the animation and its GIF/MP4 export can be shared without identifying anyone.
 */
import type { Scene, Step } from '../walkthroughs/types'
import { addrOf, type Analysis, type Auth } from './HeaderAnalyzer.logic'

export type EmailFacts = {
  fromDomain?: string
  envelopeDomain?: string
  senderHost?: string
  senderIp?: string
  receiver?: string
  spf?: Auth
  dkim?: Auth
  dmarc?: Auth
  /** The domain's published policy, when the receiver recorded it (p=REJECT …). */
  policy?: string
  /** What the receiver did on DMARC failure, when recorded (Microsoft "action="). */
  action?: string
  selector?: string
  dkimDomain?: string
}

const get = (a: Analysis, name: string) => a.headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value
const getAll = (a: Analysis, name: string) => a.headers.filter((h) => h.name.toLowerCase() === name.toLowerCase()).map((h) => h.value)
const IPV4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/
const IP_ANY = /((?:\d{1,3}\.){3}\d{1,3}|[0-9a-f]{1,4}(?::[0-9a-f]{0,4}){2,7})/i

/** The facts the animation needs, read from the analysis. Anything the headers don't record stays undefined. */
export function emailFacts(a: Analysis): EmailFacts {
  const find = (m: string) => a.auth.find((x) => x.method === m)
  const spf = find('spf')
  const dkim = find('dkim')
  const dmarc = find('dmarc')
  const authRaw = [...getAll(a, 'Authentication-Results'), ...getAll(a, 'ARC-Authentication-Results')].join('; ')
  const rspf = get(a, 'Received-SPF') ?? ''
  const senderIp = authRaw.match(new RegExp(`sender IP is ${IP_ANY.source}`, 'i'))?.[1] ?? rspf.match(new RegExp(`client-ip=${IP_ANY.source}`, 'i'))?.[1]
  // The hop that handed the message to the receiver: the earliest hop from that IP, else the earliest hop with an IP.
  const hop = (senderIp && a.hops.find((h) => h.fromIp === senderIp)) || a.hops.find((h) => h.fromIp && IPV4.test(h.fromIp))
  const first = getAll(a, 'Authentication-Results')[0]?.split(';')[0]?.trim()
  const receiver = first && !/=/.test(first) ? first.split(/\s/)[0] : hop?.by
  const from = addrOf(get(a, 'From')).domain
  const envelope = spf?.props['smtp.mailfrom']?.replace(/^.*@/, '') || addrOf(get(a, 'Return-Path')).domain
  return {
    fromDomain: dmarc?.props['header.from'] ?? from,
    envelopeDomain: envelope?.toLowerCase(),
    senderHost: hop?.from,
    senderIp: senderIp ?? hop?.fromIp,
    receiver: receiver?.toLowerCase(),
    spf,
    dkim,
    dmarc,
    policy: authRaw.match(/dmarc=\w+\s*\(\s*p=([a-z]+)/i)?.[1]?.toLowerCase(),
    action: dmarc?.props.action?.toLowerCase(),
    selector: dkim?.props['header.s'],
    dkimDomain: dkim?.props['header.d']?.toLowerCase(),
  }
}

/* ------------------------------------------------------------------ Alignment and masking */

const TWO_LEVEL = /\.(co|org|ac|gov|ltd|plc|me|net|sch|nhs|com|edu)\.[a-z]{2}$/
/** Organisational domain, approximately (the last two labels, or three under a country's second level). */
export function orgDomain(d?: string): string | undefined {
  if (!d) return undefined
  const parts = d.toLowerCase().replace(/\.$/, '').split('.')
  return parts.slice(TWO_LEVEL.test(d) ? -3 : -2).join('.')
}
export const aligned = (a?: string, b?: string) => !!a && !!b && orgDomain(a) === orgDomain(b)

/** Replaces each real value with a stable placeholder. The same input always gets the same placeholder. */
export function masker(enabled: boolean) {
  const domains = new Map<string, string>()
  const hosts = new Map<string, string>()
  const ips = new Map<string, string>()
  const used = () => new Set(domains.values())
  const domain = (d?: string, role?: 'sender' | 'envelope' | 'signer' | 'receiver') => {
    if (!d || !enabled) return d
    const org = orgDomain(d)!
    if (!domains.has(org)) {
      const want = role ? `${role}.example` : ''
      domains.set(org, want && !used().has(want) ? want : `domain${domains.size + 1}.example`)
    }
    // Sub-domain labels can identify a team or product too, so they become a generic "mail.".
    return d.toLowerCase() === org ? domains.get(org) : `mail.${domains.get(org)}`
  }
  const host = (h?: string) => {
    if (!h || !enabled) return h
    if (!hosts.has(h)) hosts.set(h, `server${hosts.size + 1}.example.net`)
    return hosts.get(h)
  }
  const ip = (v?: string) => {
    if (!v || !enabled) return v
    if (!ips.has(v)) ips.set(v, IPV4.test(v) ? `192.0.2.${10 + ips.size}` : `2001:db8::${(10 + ips.size).toString(16)}`)
    return ips.get(v)
  }
  const selector = (s?: string) => (s && enabled ? 'selector1' : s)
  return { domain, host, ip, selector }
}

/* ------------------------------------------------------------------ The scene */

const tone = (r?: string) => (r === 'pass' ? 'ok' : r === 'fail' || r === 'permerror' || r === 'hardfail' ? 'fail' : 'warn') as 'ok' | 'warn' | 'fail'
const cut = (s: string, n = 260) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`)
const badgeText = (r?: string) => (r ? r.slice(0, 20) : 'not recorded')

/** Null when the headers carry no SPF, DKIM or DMARC result to animate. */
export function emailAuthScene(a: Analysis, opts: { mask: boolean }): Scene | null {
  const f = emailFacts(a)
  if (!f.spf && !f.dkim && !f.dmarc) return null
  const m = masker(opts.mask)
  const from = m.domain(f.fromDomain, 'sender') ?? 'the From domain'
  const envelope = m.domain(f.envelopeDomain, 'envelope')
  const signer = m.domain(f.dkimDomain, 'signer')
  const receiver = m.domain(f.receiver, 'receiver') ?? 'the receiving server'
  const senderHost = m.host(f.senderHost)
  const senderIp = m.ip(f.senderIp)
  const selector = m.selector(f.selector)
  const spfR = f.spf?.result
  const dkimR = f.dkim?.result
  const dmarcR = f.dmarc?.result
  const spfAligned = spfR === 'pass' && aligned(f.envelopeDomain, f.fromDomain)
  const dkimAligned = dkimR === 'pass' && aligned(f.dkimDomain, f.fromDomain)
  const policy = f.action ?? f.policy
  const blocked = dmarcR === 'fail' && /reject|quarantine/.test(policy ?? '')
  const outcome = dmarcR === 'fail' ? (/reject/.test(policy ?? '') ? 'Rejected' : /quarantine/.test(policy ?? '') ? 'Quarantined' : 'Delivered, but failed') : dmarcR === 'pass' ? 'Delivered' : 'Receiver decides'
  const sentBy = senderIp ? `${senderHost ?? 'a server'} (${senderIp})` : senderHost ?? 'the sending server'

  const steps: Step[] = [
    {
      id: 'arrive',
      title: 'The message arrives',
      caption: cut(`${sentBy} hands the message to ${receiver}. It claims to be from ${from}${envelope && envelope !== from ? `, with ${envelope} as the envelope (bounce) sender` : ''}. Everything below is what ${receiver} recorded in the headers.`),
      actions: [{ do: 'draw', edge: 'mail' }, { do: 'packet', edge: 'mail', label: `From: …@${from}`, at: 300 }],
    },
    {
      id: 'spf',
      title: `SPF: ${badgeText(spfR)}`,
      caption: cut(
        !f.spf
          ? 'No SPF result was recorded. SPF checks whether the connecting server is listed in the envelope sender domain’s SPF record.'
          : `${receiver} looked up the SPF record for ${envelope ?? 'the envelope domain'} and checked whether ${senderIp ?? 'the connecting IP'} is listed. Result: ${spfR}.${spfR === 'pass' ? '' : spfR === 'softfail' ? ' Softfail means the domain says the IP probably isn’t allowed.' : ' The server isn’t authorised to send for that domain, or the record has an error.'}`,
      ),
      actions: [{ do: 'draw', edge: 'l-spf' }, { do: 'packet', edge: 'l-spf', label: 'TXT v=spf1', at: 300 }, { do: 'badge', target: 'c-spf', text: badgeText(spfR), tone: f.spf ? tone(spfR) : 'warn', sticky: true, at: 1300 }],
    },
    {
      id: 'dkim',
      title: `DKIM: ${badgeText(dkimR)}`,
      caption: cut(
        !f.dkim
          ? 'No DKIM result was recorded, so the message may not have been signed. DKIM proves the message wasn’t changed and who signed it.'
          : `The signature names ${signer ?? 'a domain'}${selector ? ` and selector ${selector}` : ''}. ${receiver} fetched the public key${selector && signer ? ` from ${selector}._domainkey.${signer}` : ''} and checked the signature. Result: ${dkimR}.`,
      ),
      actions: [{ do: 'draw', edge: 't1' }, { do: 'draw', edge: 'l-dkim', at: 400 }, { do: 'packet', edge: 'l-dkim', label: 'public key', at: 700 }, { do: 'badge', target: 'c-dkim', text: badgeText(dkimR), tone: f.dkim ? tone(dkimR) : 'warn', sticky: true, at: 1700 }],
    },
    {
      id: 'dmarc',
      title: `DMARC: ${badgeText(dmarcR)}`,
      caption: cut(
        !f.dmarc
          ? `No DMARC result was recorded. DMARC needs SPF or DKIM to pass for the same domain as the From address (${from}).`
          : `DMARC asks whether SPF or DKIM passed for ${from}, the domain the reader sees. SPF ${spfAligned ? 'passed and aligns' : spfR === 'pass' ? `passed for ${envelope}, which doesn’t align` : 'didn’t pass'}; DKIM ${dkimAligned ? 'passed and aligns' : dkimR === 'pass' ? `passed for ${signer}, which doesn’t align` : 'didn’t pass'}. Result: ${dmarcR}.`,
      ),
      actions: [
        { do: 'draw', edge: 't2' },
        { do: 'draw', edge: 'l-dmarc', at: 400 },
        { do: 'packet', edge: 'l-dmarc', label: '_dmarc TXT', at: 700 },
        { do: 'badge', target: 'c-dmarc', text: f.dmarc ? (dmarcR === 'pass' ? 'aligned: pass' : badgeText(dmarcR)) : 'not recorded', tone: f.dmarc ? tone(dmarcR) : 'warn', sticky: true, at: 1700 },
      ],
    },
    {
      id: 'verdict',
      title: `Verdict: ${outcome.toLowerCase()}`,
      caption: cut(
        dmarcR === 'fail'
          ? `DMARC failed, so ${receiver} applied ${from}’s policy${policy ? ` (${policy})` : ''}. ${/reject/.test(policy ?? '') ? 'The message is refused.' : /quarantine/.test(policy ?? '') ? 'The message goes to junk or quarantine.' : 'With p=none the message is still delivered, but it can’t be trusted.'} A failed check is a strong sign of spoofing.`
          : dmarcR === 'pass'
            ? `Authentication passed, so ${receiver} delivered it to the inbox. Passing proves the message came from ${from}’s systems, not that it’s safe: an account can still be compromised.`
            : `Without a DMARC pass, ${receiver} decides using its own filters. Check the findings above before trusting it.`,
      ),
      actions: !blocked
        ? [{ do: 'draw', edge: 'deliver' }, { do: 'packet', edge: 'deliver', label: 'deliver', colour: 'lime', at: 300 }, { do: 'badge', target: 'inbox', text: outcome, tone: dmarcR === 'pass' ? 'ok' : dmarcR === 'fail' ? 'fail' : 'warn', at: 1400 }]
        : [{ do: 'draw', edge: 'reject' }, { do: 'packet', edge: 'reject', label: /reject/.test(policy ?? '') ? 'reject' : 'quarantine', colour: 'rose', at: 300 }, { do: 'badge', target: 'junk', text: outcome, tone: 'fail', at: 1400 }],
    },
  ]

  return {
    slug: 'my-email-authentication',
    title: 'How this email was checked',
    summary: `SPF, DKIM and DMARC for a message from ${from}, as recorded by ${receiver}.`,
    category: 'email',
    notation: 'archimate',
    canvas: { w: 1200, h: 560 },
    groups: [
      { id: 'dns', kind: 'archimate:grouping', label: 'DNS records', x: 380, y: 20, w: 450, h: 150 },
      { id: 'gw', kind: 'archimate:grouping', label: `Receiving server: ${receiver}`, x: 300, y: 200, w: 530, h: 200 },
    ],
    nodes: [
      { id: 'out', kind: 'archimate:application-component', label: 'Sending server', sublabel: senderIp ?? senderHost, x: 40, y: 260, w: 210, h: 90 },
      { id: 'spf', kind: 'archimate:data-object', label: 'SPF record', sublabel: envelope, x: 400, y: 65, w: 130, h: 80 },
      { id: 'dkim', kind: 'archimate:data-object', label: 'DKIM key', sublabel: signer, x: 545, y: 65, w: 130, h: 80 },
      { id: 'dmarc', kind: 'archimate:data-object', label: 'DMARC policy', sublabel: from, x: 690, y: 65, w: 120, h: 80 },
      { id: 'c-spf', kind: 'archimate:application-function', label: 'SPF check', x: 400, y: 280, w: 130, h: 80 },
      { id: 'c-dkim', kind: 'archimate:application-function', label: 'DKIM check', x: 545, y: 280, w: 130, h: 80 },
      { id: 'c-dmarc', kind: 'archimate:application-function', label: 'DMARC check', x: 690, y: 280, w: 120, h: 80 },
      { id: 'inbox', kind: 'archimate:application-component', label: 'Inbox', x: 910, y: 280, w: 250, h: 80 },
      { id: 'junk', kind: 'archimate:application-component', label: 'Junk or rejected', x: 910, y: 440, w: 250, h: 80 },
    ],
    edges: [
      { id: 'mail', from: 'out', to: 'c-spf', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
      { id: 'l-spf', from: 'c-spf', to: 'spf', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
      { id: 'l-dkim', from: 'c-dkim', to: 'dkim', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
      { id: 'l-dmarc', from: 'c-dmarc', to: 'dmarc', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
      { id: 't1', from: 'c-spf', to: 'c-dkim', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
      { id: 't2', from: 'c-dkim', to: 'c-dmarc', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
      { id: 'deliver', from: 'c-dmarc', to: 'inbox', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
      { id: 'reject', from: 'c-dmarc', to: 'junk', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[750, 480]], hidden: true },
    ],
    steps,
    related: { walkthroughs: ['mail-flow-spf-dkim-dmarc'], tools: ['email-auth-record-generator'] },
  }
}
