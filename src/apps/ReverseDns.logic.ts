/**
 * Reverse DNS & FCrDNS Check (build-handoff-network-tools.md A.1 no. 4).
 * PTR lookup for each IP, then the forward lookup of each PTR name, to see whether it comes back to the
 * same IP (forward-confirmed reverse DNS). Lookups use ./kit/doh.ts from the browser.
 */
import type { Source } from './kit/sources'
import { ipScope, normValue, parseIp, reverseName, type DohResult, type Ip } from './kit/doh'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 1035', 'RFC 3596']
export const SOURCES: Source[] = [
  { label: 'RFC 1035, section 3.5 (in-addr.arpa)', url: 'https://www.rfc-editor.org/rfc/rfc1035#section-3.5' },
  { label: 'RFC 3596 (ip6.arpa and AAAA)', url: 'https://www.rfc-editor.org/rfc/rfc3596' },
  { label: 'RFC 6890 (special-purpose addresses)', url: 'https://www.rfc-editor.org/rfc/rfc6890' },
  { label: 'Google: email sender guidelines', url: 'https://support.google.com/a/answer/81126' },
]

export const MAX_IPS = 20
export const MAX_PTRS = 3

export type Lookup = (name: string, type: string) => Promise<DohResult>

export type IpCheck = {
  input: string
  ip: Ip | null
  error?: string
  scope?: string
  ptrs: string[]
  forward: { name: string; addresses: string[]; error?: string }[]
  fcrdns: boolean | null
  notes: string[]
  /** For the "Explained" text. */
  status: 'pass' | 'fail' | 'no-ptr' | 'skipped' | 'error'
}

/** Parse up to 20 IPs from free text (one per line, commas or spaces). */
export function parseIps(text: string): { items: { input: string; ip: Ip | null }[]; extra: number } {
  const tokens = [...new Set(text.split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean))]
  return { items: tokens.slice(0, MAX_IPS).map((input) => ({ input, ip: parseIp(input) })), extra: Math.max(0, tokens.length - MAX_IPS) }
}

const GENERIC = /(dynamic|dyn|dhcp|pool|dsl|adsl|cable|broadband|ppp|dial|client|customer|static-\d|(\d{1,3}[-.]){3}\d{1,3}|ip-\d)/i

export function looksGeneric(ptr: string, ip: Ip): boolean {
  if (GENERIC.test(ptr)) return true
  if (ip.family === 4) {
    const [a, b, c, d] = ip.bytes
    return ptr.includes(`${a}-${b}-${c}-${d}`) || ptr.includes(`${d}-${c}-${b}-${a}`) || ptr.includes(`${d}.${c}.${b}.${a}`)
  }
  return false
}

export async function checkIp(input: string, ip: Ip | null, lookup: Lookup): Promise<IpCheck> {
  const out: IpCheck = { input, ip, ptrs: [], forward: [], fcrdns: null, notes: [], status: 'error' }
  if (!ip) return { ...out, error: 'Not a valid IPv4 or IPv6 address.' }
  const scope = ipScope(ip)
  out.scope = scope
  if (scope !== 'public') {
    out.status = 'skipped'
    out.notes.push(scope === 'private' ? 'A private address: its reverse DNS lives on your internal DNS, not the internet. Use “What you see” to check it.' : `This is ${scope === 'other' ? 'a special-purpose address' : scope === 'cgnat' ? 'a carrier-grade NAT address' : `a ${scope} address`}, so it has no public reverse DNS.`)
    return out
  }
  const ptr = await lookup(reverseName(ip), 'PTR')
  if (!ptr.ok) return { ...out, error: ptr.message }
  out.ptrs = [...new Set(ptr.answers.filter((a) => a.type === 'PTR').map((a) => normValue('PTR', a.data)))]
  if (!out.ptrs.length) {
    out.status = 'no-ptr'
    out.fcrdns = false
    out.notes.push(ptr.rcode === 3 ? 'No reverse DNS: the reverse zone has no record for this address.' : 'No PTR record for this address.')
    out.notes.push('Mail servers without reverse DNS are often rejected or sent to junk. Ask whoever owns the IP (your ISP or cloud provider) to set it.')
    return out
  }
  if (out.ptrs.length > 1) out.notes.push('More than one PTR record. Many mail receivers only check the first, so keep one.')
  const fam = ip.family === 4 ? 'A' : 'AAAA'
  for (const name of out.ptrs.slice(0, MAX_PTRS)) {
    const f = await lookup(name, fam)
    if (!f.ok) out.forward.push({ name, addresses: [], error: f.message })
    else out.forward.push({ name, addresses: [...new Set(f.answers.filter((a) => a.type === fam).map((a) => normValue(fam, a.data)))], error: f.rcode === 3 ? 'Name doesn’t exist' : undefined })
  }
  const confirmed = out.forward.some((f) => f.addresses.includes(ip.text))
  out.fcrdns = confirmed
  out.status = confirmed ? 'pass' : 'fail'
  if (!confirmed) out.notes.push(`The PTR name doesn’t resolve back to ${ip.text}. Add an ${fam} record for it pointing to this address, or change the PTR to a name that does.`)
  if (out.ptrs.some((p) => looksGeneric(p, ip))) out.notes.push('The name looks like an ISP’s generic name (it contains the address or words like “dynamic” or “pool”). Mail receivers treat these as home connections; use a name in your own domain, such as mail.contoso.com.')
  return out
}

export const SAMPLE_TEXT = '192.0.2.25\n198.51.100.7\n203.0.113.80\n10.0.0.5'

/** Offline results for Load sample. */
export const SAMPLE_RESULTS: IpCheck[] = [
  { input: '192.0.2.25', ip: parseIp('192.0.2.25'), scope: 'public', ptrs: ['mail.contoso.com'], forward: [{ name: 'mail.contoso.com', addresses: ['192.0.2.25'] }], fcrdns: true, notes: [], status: 'pass' },
  { input: '198.51.100.7', ip: parseIp('198.51.100.7'), scope: 'public', ptrs: ['7-100-51-198.dynamic.example.net'], forward: [{ name: '7-100-51-198.dynamic.example.net', addresses: [], error: 'Name doesn’t exist' }], fcrdns: false, notes: ['The PTR name doesn’t resolve back to 198.51.100.7. Add an A record for it pointing to this address, or change the PTR to a name that does.', 'The name looks like an ISP’s generic name (it contains the address or words like “dynamic” or “pool”). Mail receivers treat these as home connections; use a name in your own domain, such as mail.contoso.com.'], status: 'fail' },
  { input: '203.0.113.80', ip: parseIp('203.0.113.80'), scope: 'public', ptrs: [], forward: [], fcrdns: false, notes: ['No reverse DNS: the reverse zone has no record for this address.', 'Mail servers without reverse DNS are often rejected or sent to junk. Ask whoever owns the IP (your ISP or cloud provider) to set it.'], status: 'no-ptr' },
  { input: '10.0.0.5', ip: parseIp('10.0.0.5'), scope: 'private', ptrs: [], forward: [], fcrdns: null, notes: ['A private address: its reverse DNS lives on your internal DNS, not the internet. Use “What you see” to check it.'], status: 'skipped' },
]
