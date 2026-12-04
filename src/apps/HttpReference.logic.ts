import { HEADERS, STATUSES, type Header, type Status } from './HttpReference.data'

const norm = (s: string) => s.toLowerCase().trim()

/** Codes by number or text; “5xx” style class searches work too. */
export function searchStatuses(q: string): Status[] {
  const t = norm(q)
  if (!t) return STATUSES
  const cls = /^([1-5])xx$/.exec(t)
  if (cls) return STATUSES.filter((s) => String(s.code)[0] === cls[1])
  if (/^\d{1,3}$/.test(t)) return STATUSES.filter((s) => String(s.code).startsWith(t))
  const words = t.split(/\s+/)
  return STATUSES.filter((s) => {
    const hay = norm(`${s.code} ${s.name} ${s.meaning} ${s.causes ?? ''} ${s.source ?? ''}`)
    return words.every((w) => hay.includes(w))
  })
}

export function searchHeaders(q: string): Header[] {
  const t = norm(q).replace(/:$/, '')
  if (!t) return HEADERS
  const exact = HEADERS.filter((h) => norm(h.name) === t)
  const words = t.split(/\s+/)
  const rest = HEADERS.filter((h) => !exact.includes(h) && words.every((w) => norm(`${h.name} ${h.group} ${h.meaning} ${h.tip ?? ''}`).includes(w)))
  return [...exact, ...rest]
}

/** Pull status codes and header names out of pasted curl -I or browser output, to explain them. */
export function parseResponse(text: string): { statuses: Status[]; headers: { header: Header; value: string }[]; unknown: string[] } {
  const statuses: Status[] = []
  const headers: { header: Header; value: string }[] = []
  const unknown: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const st = /^HTTP\/[\d.]+\s+(\d{3})/i.exec(line.trim())
    if (st) { const s = STATUSES.find((x) => x.code === Number(st[1])); if (s) statuses.push(s); continue }
    const h = /^([A-Za-z0-9-]+):\s*(.*)$/.exec(line.trim())
    if (!h) continue
    const found = HEADERS.find((x) => norm(x.name) === norm(h[1]) || norm(x.name).split(' / ').includes(norm(h[1])))
    if (found) headers.push({ header: found, value: h[2] })
    else unknown.push(h[1])
  }
  return { statuses, headers, unknown: [...new Set(unknown)] }
}
