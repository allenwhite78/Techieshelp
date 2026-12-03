/** Phishing & Email Header Analyzer — pure logic. Parses raw RFC 5322 headers locally. */

export type Header = { name: string; value: string }
export type Hop = { from?: string; fromIp?: string; by?: string; with?: string; date?: Date; raw: string; delay?: number }
export type Auth = { method: string; result: string; props: Record<string, string> }
export type Finding = { level: 'ok' | 'info' | 'warn' | 'bad'; text: string }

export const MAX_INPUT = 512 * 1024

/** Split headers from body and unfold continuation lines. */
export function parseHeaders(raw: string): Header[] {
  const text = raw.replace(/\r\n/g, '\n').slice(0, MAX_INPUT)
  const head = text.split(/\n\s*\n/)[0]
  const out: Header[] = []
  for (const line of head.split('\n')) {
    if (/^[ \t]/.test(line) && out.length) out[out.length - 1].value += ` ${line.trim()}`
    else {
      const m = line.match(/^([!-9;-~]+):\s?(.*)$/)
      if (m) out.push({ name: m[1], value: m[2].trim() })
    }
  }
  return out
}

const get = (hs: Header[], name: string) => hs.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value
const getAll = (hs: Header[], name: string) => hs.filter((h) => h.name.toLowerCase() === name.toLowerCase()).map((h) => h.value)

export function addrOf(v?: string): { name?: string; email?: string; domain?: string } {
  if (!v) return {}
  const m = v.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/) ?? v.match(/()([^\s<>]+@[^\s<>]+)/)
  const email = (m?.[2] ?? v).trim().replace(/^<|>$/g, '').toLowerCase()
  return { name: m?.[1]?.trim() || undefined, email, domain: email.includes('@') ? email.split('@')[1] : undefined }
}

const IP = /\[?((?:\d{1,3}\.){3}\d{1,3}|[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7})\]?/i

export function parseReceived(v: string): Hop {
  const [body, datePart] = v.includes(';') ? [v.slice(0, v.lastIndexOf(';')), v.slice(v.lastIndexOf(';') + 1)] : [v, '']
  const from = body.match(/\bfrom\s+(\S+)/i)?.[1]
  const fromBlock = body.match(/\bfrom\s+\S+\s*(\([^)]*\))?/i)?.[1] ?? ''
  const ipMatch = fromBlock.match(/\[([^\]]+)\]/) ?? fromBlock.match(IP)
  const by = body.match(/\bby\s+(\S+)/i)?.[1]
  const wth = body.match(/\bwith\s+(\S+)/i)?.[1]
  const date = datePart.trim() ? new Date(datePart.trim().replace(/\s*\([^)]*\)\s*$/, '')) : undefined
  return { from, fromIp: ipMatch?.[1], by, with: wth, date: date && !Number.isNaN(date.getTime()) ? date : undefined, raw: v }
}

export function parseAuth(v: string): Auth[] {
  const out: Auth[] = []
  // the first part is usually the authserv-id (mx.contoso.com); Microsoft omits it
  const parts = v.split(';').map((x) => x.trim()).filter(Boolean)
  if (parts.length && !/^[a-z-]+=[a-z]+/i.test(parts[0])) parts.shift()
  for (const part of parts) {
    const m = part.match(/^([a-z-]+)=([a-z]+)/i)
    if (!m) continue
    const props: Record<string, string> = {}
    for (const p of part.matchAll(/\b((?:header|smtp|policy)\.[a-z]+|action|reason)=("[^"]*"|[^\s;)]+)/gi)) props[p[1].toLowerCase()] = p[2].replace(/"/g, '')
    out.push({ method: m[1].toLowerCase(), result: m[2].toLowerCase(), props })
  }
  return out
}

export type Analysis = {
  headers: Header[]
  hops: Hop[]
  auth: Auth[]
  summary: { label: string; value: string }[]
  findings: Finding[]
  totalSeconds?: number
}

const GOOD = new Set(['pass'])
const fmtSecs = (s: number) => (s < 60 ? `${Math.round(s)}s` : s < 3600 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`)

export function analyze(raw: string): Analysis {
  const hs = parseHeaders(raw)
  const findings: Finding[] = []
  const hops = getAll(hs, 'Received').map(parseReceived).reverse()
  for (let i = 1; i < hops.length; i++) {
    const a = hops[i - 1].date, b = hops[i].date
    if (a && b) hops[i].delay = (b.getTime() - a.getTime()) / 1000
  }
  const dated = hops.filter((h) => h.date)
  const totalSeconds = dated.length > 1 ? (dated[dated.length - 1].date!.getTime() - dated[0].date!.getTime()) / 1000 : undefined
  const auth = getAll(hs, 'Authentication-Results').flatMap(parseAuth).concat(getAll(hs, 'ARC-Authentication-Results').length && !getAll(hs, 'Authentication-Results').length ? getAll(hs, 'ARC-Authentication-Results').flatMap((v) => parseAuth(v.replace(/^i=\d+;\s*/, ''))) : [])

  const from = addrOf(get(hs, 'From'))
  const ret = addrOf(get(hs, 'Return-Path'))
  const reply = addrOf(get(hs, 'Reply-To'))
  const msgId = get(hs, 'Message-ID')?.match(/@([^>]+)>?/)?.[1]?.toLowerCase()

  if (!hs.length) return { headers: [], hops: [], auth: [], summary: [], findings: [{ level: 'info', text: 'Paste the full message headers to analyse them' }] }

  // Authentication
  const res = (m: string) => auth.find((a) => a.method === m)
  for (const m of ['spf', 'dkim', 'dmarc']) {
    const r = res(m)
    if (!r) findings.push({ level: 'info', text: `No ${m.toUpperCase()} result in Authentication-Results` })
    else if (GOOD.has(r.result)) findings.push({ level: 'ok', text: `${m.toUpperCase()} pass${r.props['header.d'] ? ` (signed by ${r.props['header.d']})` : r.props['smtp.mailfrom'] ? ` for ${r.props['smtp.mailfrom']}` : ''}` })
    else findings.push({ level: m === 'dmarc' || r.result === 'fail' ? 'bad' : 'warn', text: `${m.toUpperCase()} ${r.result}${m === 'dmarc' ? ' — the From domain isn’t authenticated' : ''}` })
  }
  const compauth = res('compauth')
  if (compauth && compauth.result !== 'pass') findings.push({ level: 'warn', text: `Microsoft composite authentication: ${compauth.result}${compauth.props.reason ? ` (reason ${compauth.props.reason})` : ''}` })

  // Identity mismatches
  if (from.name && /@/.test(from.name)) {
    const shown = from.name.match(/[\w.+-]+@[\w.-]+/)?.[0]?.toLowerCase()
    if (shown && shown !== from.email) findings.push({ level: 'bad', text: `The display name shows “${shown}” but the real sender is ${from.email}: a classic spoofing trick` })
  }
  if (reply.domain && from.domain && reply.domain !== from.domain) findings.push({ level: 'warn', text: `Replies go to a different domain (${reply.domain}) than the sender (${from.domain})` })
  if (ret.domain && from.domain && ret.domain !== from.domain && !ret.domain.endsWith(`.${from.domain}`)) findings.push({ level: GOOD.has(res('dmarc')?.result ?? '') ? 'info' : 'warn', text: `Envelope sender (Return-Path) is ${ret.domain}, not ${from.domain}. Normal for mailing services, suspicious if DMARC fails` })
  const dkimD = res('dkim')?.props['header.d']
  if (dkimD && from.domain && dkimD !== from.domain && !from.domain.endsWith(`.${dkimD}`) && !dkimD.endsWith(`.${from.domain}`)) findings.push({ level: 'info', text: `DKIM signed by ${dkimD}, which doesn’t align with the From domain ${from.domain}` })
  if (msgId && from.domain && !msgId.endsWith(from.domain) && !/outlook|google|prod|amazonses|sendgrid|mail/.test(msgId)) findings.push({ level: 'info', text: `Message-ID was generated by ${msgId}` })

  // Spam verdicts (Microsoft)
  const scl = Number(get(hs, 'X-MS-Exchange-Organization-SCL') ?? get(hs, 'X-Forefront-Antispam-Report')?.match(/SCL:(-?\d)/)?.[1] ?? NaN)
  if (!Number.isNaN(scl)) findings.push({ level: scl >= 5 ? 'bad' : scl === -1 ? 'info' : 'ok', text: `Microsoft spam confidence level (SCL) ${scl}${scl >= 5 ? ': marked as spam' : scl === -1 ? ': bypassed filtering (trusted sender or rule)' : ''}` })
  const bcl = Number(get(hs, 'X-Microsoft-Antispam')?.match(/BCL:(\d)/)?.[1] ?? NaN)
  if (!Number.isNaN(bcl) && bcl >= 7) findings.push({ level: 'warn', text: `Bulk complaint level (BCL) ${bcl}: high-volume bulk sender` })

  // Delivery
  if (totalSeconds !== undefined) {
    const slow = hops.filter((h) => (h.delay ?? 0) > 300)
    findings.push({ level: slow.length ? 'warn' : 'ok', text: `Delivered in ${fmtSecs(Math.max(0, totalSeconds))} across ${hops.length} hops${slow.length ? `; ${slow.length} hop${slow.length === 1 ? '' : 's'} took over 5 minutes` : ''}` })
    if (hops.some((h) => (h.delay ?? 0) < -60)) findings.push({ level: 'info', text: 'Some hop times go backwards: one of the servers has the wrong clock' })
  }

  const summary = [
    { label: 'From', value: get(hs, 'From') ?? '—' },
    { label: 'To', value: get(hs, 'To') ?? '—' },
    { label: 'Subject', value: get(hs, 'Subject') ?? '—' },
    { label: 'Date', value: get(hs, 'Date') ?? '—' },
    { label: 'Return-Path', value: get(hs, 'Return-Path') ?? '—' },
    ...(get(hs, 'Reply-To') ? [{ label: 'Reply-To', value: get(hs, 'Reply-To')! }] : []),
    { label: 'Message-ID', value: get(hs, 'Message-ID') ?? '—' },
    ...(get(hs, 'X-Originating-IP') ? [{ label: 'Originating IP', value: get(hs, 'X-Originating-IP')! }] : []),
    ...(get(hs, 'X-Mailer') || get(hs, 'User-Agent') ? [{ label: 'Mail client', value: (get(hs, 'X-Mailer') ?? get(hs, 'User-Agent'))! }] : []),
  ]
  return { headers: hs, hops, auth, summary, findings, totalSeconds }
}

export const SAMPLE_HEADERS = `Received: from AM9PR02MB7012.eurprd02.prod.outlook.com (2603:10a6:20b:3c1::12) by DB9PR02MB6788.eurprd02.prod.outlook.com with HTTPS; Thu, 3 Dec 2026 09:14:52 +0000
Received: from AM6EUR05FT032.eop-eur05.prod.protection.outlook.com (2603:10a6:20b:2c8::7) by AM9PR02MB7012.eurprd02.prod.outlook.com (2603:10a6:20b:3c1::12) with Microsoft SMTP Server; Thu, 3 Dec 2026 09:14:51 +0000
Received: from mta-17.mailer.example.net (198.51.100.77) by AM6EUR05FT032.mail.protection.outlook.com (10.13.24.88) with Microsoft SMTP Server id 15.20.8207.12; Thu, 3 Dec 2026 09:14:49 +0000
Received: from [203.0.113.45] (unknown [203.0.113.45]) by mta-17.mailer.example.net (Postfix) with ESMTPSA id 4Xq2Lk0R; Thu, 3 Dec 2026 09:14:46 +0000
Authentication-Results: spf=pass (sender IP is 198.51.100.77)
 smtp.mailfrom=mailer.example.net; dkim=pass (signature was verified)
 header.d=mailer.example.net;dmarc=fail action=quarantine
 header.from=contoso.com;compauth=fail reason=000
Return-Path: bounce-8812@mailer.example.net
From: "it-desk@contoso.com" <notifications@contoso.com>
Reply-To: helpdesk@contoso-it-support.example
To: jane.doe@contoso.com
Subject: Action required: your mailbox password expires today
Date: Thu, 3 Dec 2026 09:14:40 +0000
Message-ID: <20261203091440.7f3a@mailer.example.net>
X-Mailer: PHPMailer 6.9.1
X-MS-Exchange-Organization-SCL: 5
MIME-Version: 1.0
Content-Type: text/html; charset=UTF-8`
