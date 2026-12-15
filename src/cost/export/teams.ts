/**
 * Per-team showback PDFs (premium studios handoff §3.4): one A4 page per team with what it cost this month, how
 * much was its own spend and how much came from sharing rules, the change on last month and its services. Built
 * with pdf-lib in the browser and handed over together in a zip, one PDF per team, ready to send on.
 */
import type * as PdfLib from 'pdf-lib'
import type JSZipType from 'jszip'
import { HOUSE } from '../../../templates/build/house'
import { pdfSafe } from '../../studio/export/pdf'
import { UNMAPPED } from '../business'
import { formatMoney, monthLabel, type ReviewData, type TeamRow } from '../review'

const MM = 72 / 25.4
const W = 210 * MM
const H = 297 * MM
const M = 18 * MM
const SOURCE = 'Techies Help Cloud Cost Explorer · techieshelp.com'
const hex = (h: string, rgb: typeof PdfLib.rgb) => { const n = parseInt(h, 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) }
/** "−" isn't in the standard PDF fonts; amounts use a plain hyphen. */
const plain = (s: string) => pdfSafe(s.replace(/−/g, '-').replace(/ /g, ' '))

export const teamFileName = (d: Pick<ReviewData, 'period'>, team: string) =>
  `${team.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'team'}-showback-${d.period}.pdf`

export async function buildTeamPdf(d: ReviewData, t: TeamRow, L: typeof PdfLib, today = new Date().toISOString().slice(0, 10)): Promise<Uint8Array> {
  const money = (n: number) => plain(formatMoney(d.currency)(n))
  const doc = await L.PDFDocument.create()
  doc.setTitle(plain(`${t.team}: cloud costs for ${monthLabel(d.period)}`))
  doc.setCreator(SOURCE)
  doc.setProducer('Techies Help Cloud Cost Explorer')
  const reg = await doc.embedFont(L.StandardFonts.Helvetica)
  const bold = await doc.embedFont(L.StandardFonts.HelveticaBold)
  const ink = hex(HOUSE.ink, L.rgb), muted = hex(HOUSE.muted, L.rgb), accent = hex(HOUSE.cyan, L.rgb), line = hex(HOUSE.line, L.rgb), panel = hex(HOUSE.panel, L.rgb), tint = hex(HOUSE.cyanTint, L.rgb)
  let page = doc.addPage([W, H])
  let y = H - M

  const text = (s: string, x: number, yy: number, size: number, f = reg, color = ink, maxWidth?: number) => page.drawText(plain(s), { x, y: yy, size, font: f, color, maxWidth })
  const right = (s: string, xr: number, yy: number, size: number, f = reg, color = ink) => { const p = plain(s); page.drawText(p, { x: xr - f.widthOfTextAtSize(p, size), y: yy, size, font: f, color }) }
  const foot = (n: number) => {
    text(SOURCE, M, M * 0.6, 8, reg, muted)
    right(`${d.project} · made ${today} · page ${n}`, W - M, M * 0.6, 8, reg, muted)
  }

  // Heading
  page.drawRectangle({ x: M, y: y - 2, width: 18 * MM, height: 1.4 * MM, color: accent })
  y -= 14 * MM
  text(t.team, M, y, 24, bold, ink, W - 2 * M)
  y -= 8 * MM
  text(`Cloud costs for ${monthLabel(d.period)}${d.mapName ? ` · ${d.mapName}` : ''}`, M, y, 12, reg, muted)
  y -= 12 * MM

  // Figures
  const change = t.previous === null ? null : t.total - t.previous
  const figs = [
    { label: 'Total this month', value: money(t.total) },
    { label: 'Own spend', value: money(t.direct) },
    { label: 'Shared in', value: money(t.shared) },
    { label: d.previousPeriod ? `Change on ${monthLabel(d.previousPeriod)}` : 'Change on last month', value: change === null ? 'No earlier month' : `${change >= 0 ? '+' : '-'}${money(Math.abs(change))}` },
  ]
  const gap = 4 * MM
  const cw = (W - 2 * M - gap * 3) / 4
  figs.forEach((f, i) => {
    const x = M + i * (cw + gap)
    page.drawRectangle({ x, y: y - 20 * MM, width: cw, height: 22 * MM, color: panel, borderColor: line, borderWidth: 0.75 })
    text(f.label, x + 3 * MM, y - 5 * MM, 8.5, reg, muted, cw - 6 * MM)
    text(f.value, x + 3 * MM, y - 14 * MM, f.value.length > 14 ? 11 : 14, bold, ink, cw - 6 * MM)
  })
  y -= 32 * MM

  // Plain words
  const pct = t.previous ? (change! / Math.abs(t.previous)) * 100 : null
  const sentence = change === null
    ? `${t.team} cost ${money(t.total)} in ${monthLabel(d.period)}.`
    : `${t.team} cost ${money(t.total)} in ${monthLabel(d.period)}, ${Math.abs(change) < 0.5 ? 'about the same as' : `${change > 0 ? 'up' : 'down'} ${money(Math.abs(change))}${pct !== null ? ` (${Math.abs(pct).toFixed(0)}%)` : ''} on`} ${d.previousPeriod ? monthLabel(d.previousPeriod) : 'the month before'}.`
  const shareLine = t.shared ? ` ${money(t.shared)} of it is ${t.team}'s share of costs that are split between teams.` : ''
  page.drawText(plain(sentence + shareLine), { x: M, y, size: 11, font: reg, color: ink, maxWidth: W - 2 * M, lineHeight: 15 })
  y -= 22 * MM

  // Services and shares, with bars
  text('Where it went', M, y, 13, bold)
  y -= 7 * MM
  const max = Math.max(1, ...t.services.map((s) => Math.abs(s.cost)))
  const nameW = 70 * MM, amtX = W - M, barX = M + nameW + 2 * MM, barW = W - 2 * M - nameW - 32 * MM
  let n = 1
  for (const s of t.services) {
    if (y < M + 16 * MM) { foot(n++); page = doc.addPage([W, H]); y = H - M - 6 * MM }
    page.drawLine({ start: { x: M, y: y - 2.2 * MM }, end: { x: W - M, y: y - 2.2 * MM }, thickness: 0.5, color: line })
    text(s.name.length > 44 ? `${s.name.slice(0, 43)}…` : s.name, M, y, 9.5, reg, ink)
    const bw = Math.max(0.5, (Math.abs(s.cost) / max) * barW)
    page.drawRectangle({ x: barX, y: y - 0.6 * MM, width: bw, height: 3.4 * MM, color: s.name.startsWith('Share of ') ? tint : accent, borderColor: s.name.startsWith('Share of ') ? accent : undefined, borderWidth: s.name.startsWith('Share of ') ? 0.5 : 0 })
    right(money(s.cost), amtX, y, 9.5)
    y -= 7 * MM
  }
  if (!t.services.length) { text('Nothing was mapped to this team this month.', M, y, 10, reg, muted); y -= 7 * MM }
  y -= 4 * MM
  if (y > M + 20 * MM)
    page.drawText(plain('"Share of …" lines come from the sharing rules in the project (even, proportional or fixed percentages), split to the penny. Figures are the ' + (d.basis === 'billed' ? 'invoiced (billed)' : 'amortized (effective)') + ` cost in ${d.currency}, from the bills loaded into Cloud Cost Explorer.`), { x: M, y, size: 8.5, font: reg, color: muted, maxWidth: W - 2 * M, lineHeight: 11 })
  foot(n)
  return doc.save()
}

/** Every team's PDF in one zip (not "Not mapped": nobody to send it to). Null when there's no mapping. */
export async function buildTeamPdfs(d: ReviewData, L: typeof PdfLib, JSZip: typeof JSZipType, today?: string): Promise<{ zip: Blob | Uint8Array; count: number } | null> {
  const teams = d.teams.filter((t) => t.team !== UNMAPPED)
  if (!teams.length) return null
  const zip = new JSZip()
  const used = new Set<string>()
  for (const t of teams) {
    let name = teamFileName(d, t.team)
    for (let i = 2; used.has(name); i++) name = name.replace(/(-\d+)?\.pdf$/, `-${i}.pdf`)
    used.add(name)
    zip.file(name, await buildTeamPdf(d, t, L, today), { createFolders: false })
  }
  const isBrowser = typeof window !== 'undefined'
  return { zip: await zip.generateAsync({ type: isBrowser ? 'blob' : 'uint8array', compression: 'DEFLATE' }) as Blob | Uint8Array, count: teams.length }
}
