/**
 * "Download as runbook (.docx)": the guide with the reader's values filled in, built in the browser with the
 * `docx` package (loaded only on click). Document control table, prerequisites, steps with checks and
 * rollback, final checks, teardown and a sign-off section, in the house look (./style.ts).
 */
import type * as Docx from 'docx'
import { fill } from '../template'
import type { PublicGuide } from '../public'
import { DIFFICULTY_LABELS, type Shell } from '../types'
import { COLOURS, PAGE, TEXT_WIDTH, documentDefaults, runbookStyles } from './style'

export async function buildRunbook(g: PublicGuide, values: Record<string, string>, opts: { url: string; lib?: typeof Docx; today?: string }): Promise<Docx.Document> {
  const d = opts.lib ?? (await import('docx'))
  const vars = g.variables ?? []
  const f = (t: string | null | undefined, sh: Shell = 'text') => fill(t, vars, values, sh)
  const today = opts.today ?? new Date().toISOString().slice(0, 10)
  const out: (Docx.Paragraph | Docx.Table)[] = []
  const p = (text: string, style?: string) => new d.Paragraph({ style, children: [new d.TextRun(text)] })
  const h = (text: string, level: 1 | 2 | 3) => new d.Paragraph({ heading: [d.HeadingLevel.HEADING_1, d.HeadingLevel.HEADING_2, d.HeadingLevel.HEADING_3][level - 1], children: [new d.TextRun(text)] })
  const label = (lab: string, text: string) => new d.Paragraph({ children: [new d.TextRun({ text: `${lab} `, bold: true }), new d.TextRun(text)] })
  const codeBlock = (code: string) => code.trimEnd().split('\n').map((line) => new d.Paragraph({ style: 'Code', children: [new d.TextRun(line || ' ')] }))
  const bullets = (items: string[]) => items.map((t) => new d.Paragraph({ bullet: { level: 0 }, children: [new d.TextRun(t)] }))
  const border = { style: d.BorderStyle.SINGLE, size: 4, color: COLOURS.line }
  const table = (header: string[] | null, rows: string[][], widths: number[]) => {
    const cell = (text: string, w: number, head: boolean) =>
      new d.TableCell({
        width: { size: w, type: d.WidthType.DXA },
        shading: head ? { type: d.ShadingType.CLEAR, color: 'auto', fill: COLOURS.panel } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        borders: { top: border, bottom: border, left: border, right: border },
        children: [new d.Paragraph({ style: 'TableText', children: [new d.TextRun({ text, bold: head })] })],
      })
    const all = header ? [header, ...rows] : rows
    return new d.Table({ width: { size: TEXT_WIDTH, type: d.WidthType.DXA }, columnWidths: widths, rows: all.map((r, i) => new d.TableRow({ tableHeader: !!header && i === 0, children: r.map((c, k) => cell(c, widths[k]!, !!header && i === 0)) })) })
  }
  const split = (fr: number[]) => { const w = fr.map((x) => Math.floor((TEXT_WIDTH * x) / fr.reduce((a, b) => a + b, 0))); w[w.length - 1]! += TEXT_WIDTH - w.reduce((a, b) => a + b, 0); return w }

  out.push(new d.Paragraph({ style: 'Title', children: [new d.TextRun(`Runbook: ${f(g.title)}`)] }))
  out.push(p(f(g.outcome), 'Subtitle'))
  out.push(h('Document control', 1))
  out.push(table(null, [
    ['Document', `Runbook: ${f(g.title)}`],
    ['Version', '0.1 (draft)'],
    ['Owner', ''],
    ['Approved by', ''],
    ['Created', today],
    ['Based on', `Techies Help setup guide, ${opts.url}`],
    ['Estimate', `${DIFFICULTY_LABELS[g.difficulty]} · about ${g.timeMinutes} minutes · ${g.costNote}`],
    ...(g.worksWith ? [['Works with', g.worksWith]] : []),
  ], split([1, 3])))

  out.push(h('Before you start', 1))
  if (g.prerequisites?.length) out.push(...bullets(g.prerequisites.map((x) => f(x.item))))
  if (g.licences) out.push(label('Licences:', f(g.licences)))
  if (g.roles?.length) out.push(label('Roles (least privilege):', g.roles.map((r) => f(r.role)).join(', ')))
  if (g.blastRadius) out.push(label('What it changes:', f(g.blastRadius)))
  if (g.productionWarning) out.push(p(`If this is production: ${f(g.productionWarning)}`, 'Warning'))
  if (g.lockout?.beforeYouStart) out.push(p(`Before you start: ${f(g.lockout.beforeYouStart)}`, 'Warning'))
  if (vars.length) {
    out.push(h('Values used', 2))
    out.push(table(['Value', 'Used in this runbook'], vars.map((v) => [v.label, f(`{{${v.key}}}`)]), split([1, 2])))
  }

  out.push(h('Steps', 1))
  g.steps.forEach((s, i) => {
    out.push(h(`${i + 1}. ${f(s.title)}`, 2))
    out.push(label('Why:', f(s.why)))
    if (s.portal?.breadcrumb?.length) out.push(label('Portal:', s.portal.breadcrumb.map((b) => f(b.item)).join(' → ')))
    if (s.portal?.settings?.length) out.push(table(['Setting', 'Value', 'Notes'], s.portal.settings.map((r) => [f(r.setting), f(r.value), f(r.note)]), split([2, 2, 3])))
    if (s.cli?.code) { out.push(h('CLI', 3)); out.push(...codeBlock(f(s.cli.code, 'bash'))) }
    if (s.powershell) { out.push(h('PowerShell', 3)); out.push(...codeBlock(f(s.powershell, 'powershell'))) }
    if (s.bicep) { out.push(h('Bicep', 3)); out.push(...codeBlock(f(s.bicep, 'bicep'))) }
    if (s.terraform) { out.push(h('Terraform', 3)); out.push(...codeBlock(f(s.terraform, 'terraform'))) }
    if (s.watchOut) out.push(p(`Watch out: ${f(s.watchOut)}`, 'Warning'))
    out.push(h('Check it worked', 3))
    if (s.verify.code) out.push(...codeBlock(f(s.verify.code, s.verify.shell ?? 'bash')))
    out.push(label('Expected:', f(s.verify.expected)))
    out.push(h('Rollback', 3))
    out.push(p(f(s.rollback)))
    out.push(table(null, [['Done by', '', 'Date / time', '']], split([1, 2, 1, 2])))
  })

  if (g.finalChecks) { out.push(h('Final checks', 1)); out.push(p(f(g.finalChecks))) }
  if (g.goodLooksLike?.length) { out.push(h('What good looks like', 1)); out.push(...bullets(g.goodLooksLike.map((x) => `☐ ${f(x.item)}`))) }
  if (g.lockout?.undo) { out.push(h('How to undo if you lock yourself out', 1)); out.push(p(f(g.lockout.undo), 'Warning')) }
  if (g.teardown) { out.push(h('Tidy up and costs', 1)); out.push(p(f(g.teardown))) }

  out.push(h('Sign-off', 1))
  out.push(table(['Role', 'Name', 'Signature', 'Date'], [['Implemented by', '', '', ''], ['Checked by', '', '', ''], ['Approved by', '', '', '']], split([2, 2, 2, 1])))
  const sources = [...new Map(g.steps.flatMap((s) => s.sources ?? []).map((s) => [s.url, s])).values()]
  if (sources.length) { out.push(h('Sources', 1)); out.push(...bullets(sources.map((s) => `${s.title}: ${s.url}`))) }
  out.push(p(`Generated from ${opts.url} on ${today}. Check the official documentation before running in production.`, 'Caption'))

  return new d.Document({
    creator: 'Techies Help',
    title: `Runbook: ${f(g.title)}`,
    styles: { default: { document: documentDefaults }, paragraphStyles: runbookStyles(d) },
    sections: [{ properties: { page: { size: { width: PAGE.width, height: PAGE.height }, margin: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin } } }, children: out }],
  })
}

export async function runbookBlob(g: PublicGuide, values: Record<string, string>, url: string): Promise<Blob> {
  const d = await import('docx')
  return d.Packer.toBlob(await buildRunbook(g, values, { url, lib: d }))
}
