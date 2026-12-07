/**
 * Contract renewal calendar: term ends, notice deadlines and decision dates for
 * every contract, including auto-renewals, with an ICS file of reminders.
 */
export type Contract = {
  supplier: string; service: string; category: string; owner: string
  start: string; termMonths: number; autoRenew: boolean; renewMonths: number
  noticeDays: number; annualValue: number; upliftPct: number
}
export type Book = { leadDays: number; contracts: Contract[] }

export const EMPTY: Book = { leadDays: 90, contracts: [] }
export const SAMPLE: Book = {
  leadDays: 90,
  contracts: [
    { supplier: 'Contoso Cloud Backup', service: 'Backup as a service', category: 'Backup', owner: 'Infrastructure', start: '2024-06-01', termMonths: 36, autoRenew: true, renewMonths: 12, noticeDays: 90, annualValue: 18000, upliftPct: 5 },
    { supplier: 'Fabrikam Networks', service: 'SD-WAN and internet circuits', category: 'Network', owner: 'Network', start: '2023-07-01', termMonths: 48, autoRenew: false, renewMonths: 0, noticeDays: 180, annualValue: 64000, upliftPct: 0 },
    { supplier: 'Northwind Service Desk', service: 'Service desk tool (120 agents)', category: 'ITSM', owner: 'Service Desk', start: '2025-01-15', termMonths: 24, autoRenew: true, renewMonths: 12, noticeDays: 60, annualValue: 42000, upliftPct: 7 },
    { supplier: 'Adatum Security', service: 'Endpoint detection and response', category: 'Security', owner: 'Security', start: '2025-03-01', termMonths: 12, autoRenew: true, renewMonths: 12, noticeDays: 30, annualValue: 26500, upliftPct: 8 },
    { supplier: 'Litware Monitoring', service: 'Infrastructure monitoring', category: 'Monitoring', owner: '', start: '2022-10-01', termMonths: 36, autoRenew: true, renewMonths: 36, noticeDays: 120, annualValue: 15000, upliftPct: 4 },
    { supplier: 'Woodgrove Observability', service: 'Application monitoring', category: 'Monitoring', owner: 'Platform', start: '2026-04-01', termMonths: 12, autoRenew: true, renewMonths: 12, noticeDays: 30, annualValue: 22000, upliftPct: 0 },
  ],
}

const day = 86400000
const parse = (s: string) => { const d = new Date(`${s}T00:00:00Z`); return Number.isNaN(d.getTime()) ? null : d }
export const iso = (d: Date) => d.toISOString().slice(0, 10)
function addMonths(d: Date, m: number) { const x = new Date(d); const dd = x.getUTCDate(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + m); const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate(); x.setUTCDate(Math.min(dd, last)); return x }

export type Status = 'act-now' | 'decide-soon' | 'ok' | 'locked-in' | 'ended' | 'invalid'
export type Row = Contract & { index: number; termStart: string; termEnd: string; notice: string; decide: string; status: Status; renewals: number; daysToNotice: number; nextValue: number; why: string }

export function analyse(b: Book, today = new Date()): Row[] {
  const t0 = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  return b.contracts.map((c, index) => {
    const start = parse(c.start)
    if (!start || c.termMonths <= 0) return { ...c, index, termStart: '', termEnd: '', notice: '', decide: '', status: 'invalid' as Status, renewals: 0, daysToNotice: 0, nextValue: c.annualValue, why: 'Needs a start date and term.' }
    let ts = start, te = addMonths(start, c.termMonths), renewals = 0
    // Roll forward through automatic renewals whose notice deadline has passed.
    while (c.autoRenew && c.renewMonths > 0 && te.getTime() - c.noticeDays * day <= t0 && renewals < 50) { ts = te; te = addMonths(te, c.renewMonths); renewals++ }
    const notice = new Date(te.getTime() - c.noticeDays * day)
    const decide = new Date(notice.getTime() - b.leadDays * day)
    const daysToNotice = Math.round((notice.getTime() - t0) / day)
    let status: Status, why: string
    if (!c.autoRenew && te.getTime() <= t0) { status = 'ended'; why = `Ended ${iso(te)}. Check you’re not paying out of contract, or on worse terms.` }
    else if (renewals > 0 && t0 - ts.getTime() < 60 * day) { status = 'locked-in'; why = ts.getTime() > t0 ? `The notice deadline has passed, so it renews automatically on ${iso(ts)} and runs to ${iso(te)}.` : `Auto-renewed on ${iso(ts)} because notice wasn’t given. Locked in until ${iso(te)}.` }
    else if (daysToNotice <= 30) { status = 'act-now'; why = `Notice must be given by ${iso(notice)}, in ${daysToNotice} days.${c.autoRenew ? ' Otherwise it renews automatically.' : ' Otherwise service ends.'}` }
    else if (decide.getTime() <= t0) { status = 'decide-soon'; why = `Decision window open: renew, renegotiate or exit by ${iso(notice)}.` }
    else { status = 'ok'; why = `Start reviewing on ${iso(decide)}.` }
    const nextValue = Math.round(c.annualValue * (1 + c.upliftPct / 100))
    return { ...c, index, termStart: iso(ts), termEnd: iso(te), notice: iso(notice), decide: iso(decide), status, renewals, daysToNotice, nextValue, why }
  }).sort((a, b) => (a.notice || '9999').localeCompare(b.notice || '9999'))
}

export const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`

export function summary(b: Book, today = new Date()) {
  const rows = analyse(b, today)
  const t0 = today.getTime()
  const next12 = rows.filter((r) => r.notice && parse(r.notice)!.getTime() - t0 <= 365 * day && r.status !== 'ended')
  return {
    rows, actNow: rows.filter((r) => r.status === 'act-now').length, decideSoon: rows.filter((r) => r.status === 'decide-soon').length,
    annual: rows.filter((r) => r.status !== 'ended').reduce((s, r) => s + r.annualValue, 0),
    upForDecision: next12.reduce((s, r) => s + r.annualValue, 0), uplift: rows.filter((r) => r.status !== 'ended').reduce((s, r) => s + (r.nextValue - r.annualValue), 0),
  }
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(b: Book, today = new Date()): Advice[] {
  const out: Advice[] = []
  if (!b.contracts.length) return [{ level: 'info', text: 'Add your contracts, paste a list from a spreadsheet, or load the sample.' }]
  const s = summary(b, today)
  for (const r of s.rows) {
    if (r.status === 'act-now') out.push({ level: 'warn', text: `${r.supplier}: ${r.why}` })
    if (r.status === 'locked-in') out.push({ level: 'warn', text: `${r.supplier}: ${r.why}` })
    if (r.status === 'ended') out.push({ level: 'warn', text: `${r.supplier}: ${r.why}` })
    if (r.status === 'invalid') out.push({ level: 'warn', text: `${r.supplier || 'A contract'}: ${r.why}` })
    if (!r.owner.trim() && r.status !== 'invalid') out.push({ level: 'warn', text: `${r.supplier}: no owner. Unowned contracts are the ones that auto-renew unnoticed.` })
    if (r.noticeDays >= 180) out.push({ level: 'info', text: `${r.supplier}: ${r.noticeDays} days’ notice is long. Negotiate it down at renewal; 30 to 90 is common.` })
    if (r.autoRenew && r.renewMonths > 12) out.push({ level: 'info', text: `${r.supplier}: auto-renews for ${r.renewMonths} months at a time. Ask for annual renewals so a missed notice costs less.` })
    if (r.upliftPct >= 7) out.push({ level: 'info', text: `${r.supplier}: ${r.upliftPct}% uplift adds ${gbp(r.nextValue - r.annualValue)} a year. Challenge increases above inflation, or cap them in the contract.` })
  }
  const cats = new Map<string, Row[]>()
  for (const r of s.rows) if (r.category.trim()) cats.set(r.category.trim().toLowerCase(), [...(cats.get(r.category.trim().toLowerCase()) ?? []), r])
  for (const [, rs] of cats) if (rs.length > 1) out.push({ level: 'info', text: `${rs.length} ${rs[0].category} contracts (${rs.map((r) => r.supplier).join(', ')}). Worth checking for overlap before the next renewal.` })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `No notices due in the next 30 days. ${gbp(s.upForDecision)} of annual spend comes up for decision in the next year.` })
  return out
}

// ---------- Import and export ----------

const HEAD = ['Supplier', 'Service', 'Category', 'Owner', 'Start', 'Term (months)', 'Auto-renew', 'Renewal term (months)', 'Notice (days)', 'Annual value (£)', 'Uplift (%)']

function splitCsv(line: string, d: string): string[] {
  const out: string[] = []; let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch }
    else if (ch === '"') q = true
    else if (ch === d) { out.push(cur.trim()); cur = '' }
    else cur += ch
  }
  out.push(cur.trim())
  return out
}

/** Paste rows from a spreadsheet: the columns above, header optional. Dates as YYYY-MM-DD or DD/MM/YYYY. */
export function importRows(text: string): { contracts: Contract[]; errors: string[] } {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim())
  if (!lines.length) return { contracts: [], errors: [] }
  const d = lines[0].includes('\t') ? '\t' : ','
  const body = /supplier/i.test(lines[0]) ? lines.slice(1) : lines
  const errors: string[] = []
  const num = (x: string) => Number(String(x).replace(/[£,%\s]/g, '')) || 0
  const date = (x: string) => { const m = x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : x }
  const contracts = body.map((l, i) => {
    const c = splitCsv(l, d)
    const start = date(c[4] ?? '')
    if (!parse(start)) errors.push(`Row ${i + 1}: start date “${c[4] ?? ''}” not recognised`)
    return { supplier: c[0] ?? '', service: c[1] ?? '', category: c[2] ?? '', owner: c[3] ?? '', start, termMonths: num(c[5]), autoRenew: /^(y|yes|true|1)$/i.test(c[6] ?? ''), renewMonths: num(c[7]), noticeDays: num(c[8]), annualValue: num(c[9]), upliftPct: num(c[10]) }
  })
  return { contracts, errors: errors.slice(0, 5) }
}

export function csv(b: Book, today = new Date()): string {
  const q = (x: string | number) => (/[",]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x)
  return [[...HEAD, 'Current term ends', 'Give notice by', 'Decide by', 'Status'].map(q).join(','), ...analyse(b, today).map((r) => [r.supplier, r.service, r.category, r.owner, r.start, r.termMonths, r.autoRenew ? 'yes' : 'no', r.renewMonths, r.noticeDays, r.annualValue, r.upliftPct, r.termEnd, r.notice, r.decide, r.status].map(q).join(','))].join('\n') + '\n'
}

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
export function ics(b: Book, today = new Date()): string {
  const stamp = today.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Techies Help//Contract renewals//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Contract renewals']
  const ev = (uid: string, date: string, summary: string, desc: string, alarm: number) => {
    const next = iso(new Date(parse(date)!.getTime() + day))
    L.push('BEGIN:VEVENT', `UID:${uid}@techieshelp.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${next.replace(/-/g, '')}`, `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(desc)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(summary)}`, `TRIGGER:-P${alarm}D`, 'END:VALARM', 'END:VEVENT')
  }
  for (const r of analyse(b, today)) {
    if (!r.notice || r.status === 'ended') continue
    const key = `${r.supplier}-${r.service}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)
    if (parse(r.decide)!.getTime() >= today.getTime() - day) ev(`renew-decide-${key}-${r.decide}`, r.decide, `Review contract: ${r.supplier}`, `${r.service}. ${gbp(r.annualValue)} a year. Decide whether to renew, renegotiate or exit. Notice deadline ${r.notice}. Owner: ${r.owner || 'not set'}.`, 7)
    ev(`renew-notice-${key}-${r.notice}`, r.notice, `NOTICE DEADLINE: ${r.supplier}`, `Last day to give ${r.noticeDays} days’ notice for ${r.service}. Term ends ${r.termEnd}.${r.autoRenew ? ` Otherwise it renews for ${r.renewMonths} months.` : ''}`, 14)
  }
  L.push('END:VCALENDAR')
  return L.join('\r\n') + '\r\n'
}
