/**
 * "What you see vs what the internet sees" (build-handoff-network-tools.md A.5): compare parsed local output
 * with the public DoH answer and explain the difference with fixed rules (no AI).
 */
import { fmtTtl, isInternalIp, normValue, type DohOk } from '../doh'
import type { LocalResult } from './parse'

export type RowStatus = 'same' | 'different' | 'only-internal' | 'only-public' | 'ttl'
export type CompareRow = { type: string; local: string[]; public: string[]; status: RowStatus; localTtl?: number; publicTtl?: number }
export type Diagnosis = 'same' | 'cache' | 'split' | 'only-internal' | 'only-public' | 'different' | 'local-only'
export type Comparison = { rows: CompareRow[]; diagnosis: Diagnosis; title: string; detail: string; commands?: { label: string; command: string }[] }

const sameTxt = (a: string, b: string) => a === b || a.replace(/, /g, '') === b.replace(/, /g, '')
const sameSet = (type: string, a: string[], b: string[]) => {
  if (a.length !== b.length) return false
  if (type !== 'TXT') return [...a].sort().join('\n') === [...b].sort().join('\n')
  return a.every((x) => b.some((y) => sameTxt(x, y)))
}
const uniq = (a: string[]) => [...new Set(a)]

export const FLUSH = [
  { label: 'Windows', command: 'ipconfig /flushdns' },
  { label: 'macOS', command: 'sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder' },
  { label: 'Linux (systemd-resolved)', command: 'resolvectl flush-caches' },
]

/** Compare one name and record type. `pub` is null when the public lookup isn't available (network blocked). */
export function compare(_name: string, type: string, local: LocalResult, pub: DohOk | null): Comparison {
  // Records for the asked name and type, plus any CNAMEs on the way (both sides follow aliases).
  const pick = (recs: { name: string; type: string; value: string; ttl?: number }[], t: string) => recs.filter((r) => r.type === t)
  const localRecs = local.records
  const pubRecs = (pub?.answers ?? []).map((a) => ({ name: a.name, type: String(a.type), value: normValue(String(a.type), a.data), ttl: a.ttl }))
  const types = uniq([type, ...(localRecs.some((r) => r.type === 'CNAME') || pubRecs.some((r) => r.type === 'CNAME') ? ['CNAME'] : [])])
  const rows: CompareRow[] = types.map((t) => {
    const l = pick(localRecs, t)
    const p = pick(pubRecs, t)
    const lv = uniq(l.map((r) => r.value))
    const pv = uniq(p.map((r) => r.value))
    const localTtl = l.find((r) => r.ttl !== undefined)?.ttl
    const publicTtl = p[0]?.ttl
    let status: RowStatus
    if (!lv.length && pv.length) status = 'only-public'
    else if (lv.length && !pv.length) status = 'only-internal'
    else if (sameSet(t, lv, pv)) status = localTtl !== undefined && publicTtl !== undefined && localTtl !== publicTtl ? 'ttl' : 'same'
    else status = 'different'
    return { type: t, local: lv, public: pv, status, localTtl, publicTtl }
  }).filter((r) => r.local.length || r.public.length)

  const server = local.server ?? ''
  const serverInternal = Boolean(server && isInternalIp(server))
  const asWho = server ? ` (answered by ${local.serverName ? `${local.serverName}, ` : ''}${server}${serverInternal ? ', a private address, so probably your office DNS' : ''})` : ''

  if (!pub) {
    if (local.status === 'nxdomain') return { rows, diagnosis: 'local-only', title: 'Your DNS says this name doesn’t exist', detail: `Your DNS server${asWho} answered NXDOMAIN. Check the spelling. To see the internet’s answer, run the lookup above (if your network blocks it, try another network, such as a phone hotspot).` }
    const internal = local.records.filter((r) => (r.type === 'A' || r.type === 'AAAA') && isInternalIp(r.value))
    return {
      rows,
      diagnosis: 'local-only',
      title: internal.length ? 'Your DNS returns an internal address' : 'This is what your DNS returns',
      detail: internal.length
        ? `${internal.map((r) => r.value).join(', ')} ${internal.length === 1 ? 'is a private address' : 'are private addresses'}${asWho}. That usually means split DNS: your internal DNS has its own zone for this name. People outside your network will get a different answer.`
        : `Your DNS server${asWho} returned the records above. To compare them with the internet’s view, run the lookup above (if your network blocks it, try another network, such as a phone hotspot).`,
    }
  }

  const pubNx = pub.rcode === 3
  const localNx = local.status === 'nxdomain'
  if (localNx && pubNx) return { rows, diagnosis: 'same', title: 'Neither your DNS nor the internet knows this name', detail: 'Both answered that the name doesn’t exist. Check the spelling, or whether the record has been created yet.' }
  if (localNx && !pubNx) return { rows, diagnosis: 'only-public', title: 'Your DNS can’t resolve this name, but the internet can', detail: `Your DNS server${asWho} says the name doesn’t exist. It may be blocked or filtered, hold an internal zone for this domain that’s missing the record, or have no forwarder to the internet for this zone. It could also be a negative answer cached from before the record was created.`, commands: FLUSH }
  if (!localNx && pubNx && local.records.length) return { rows, diagnosis: 'only-internal', title: 'Only your internal DNS knows this name', detail: `The internet says this name doesn’t exist, but your DNS${asWho} answers it. That’s expected for internal-only host names.` }

  const diff = rows.filter((r) => r.status === 'different' || r.status === 'only-internal' || r.status === 'only-public')
  if (!diff.length) {
    const ttl = rows.some((r) => r.status === 'ttl')
    return { rows, diagnosis: 'same', title: 'Your office and the internet agree', detail: `${ttl ? 'The values match; only the time left in each cache differs, which is normal. ' : ''}If something’s still wrong, the problem probably isn’t DNS.` }
  }
  const localInternalIps = rows.flatMap((r) => (r.type === 'A' || r.type === 'AAAA' ? r.local : [])).filter(isInternalIp)
  if (localInternalIps.length || (serverInternal && local.aa)) {
    return { rows, diagnosis: 'split', title: 'This looks like split DNS', detail: `Your DNS${asWho} has its own answer for this name${localInternalIps.length ? `, with ${localInternalIps.length === 1 ? 'a private address' : 'private addresses'} (${localInternalIps.join(', ')})` : ''}. Check the internal zone or conditional forwarder for this domain.` }
  }
  if (diff.every((r) => r.status === 'only-internal')) return { rows, diagnosis: 'only-internal', title: 'Only your internal DNS has these records', detail: `Your DNS${asWho} returns records the internet doesn’t. That’s expected for internal-only names; otherwise your internal zone is overriding the public one.` }
  if (diff.every((r) => r.status === 'only-public')) return { rows, diagnosis: 'only-public', title: 'Your DNS is missing records the internet has', detail: `Your DNS${asWho} doesn’t return them. It may be filtering this name, hold an internal copy of the zone without these records, or still have an older answer cached.`, commands: FLUSH }
  const ttl = rows.find((r) => r.status === 'different')?.localTtl
  return {
    rows,
    diagnosis: 'cache',
    title: 'Your office is probably serving a cached old answer',
    detail: `The values differ and your DNS${asWho} is answering from the public zone.${ttl !== undefined ? ` Its cached copy should expire within ${fmtTtl(ttl)}.` : ''} To refresh now, flush your computer’s cache, then clear your DNS server’s cache if you run one. If it still differs after the cache expires, check for an internal zone or conditional forwarder.`,
    commands: FLUSH,
  }
}
