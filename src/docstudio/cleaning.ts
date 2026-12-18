/**
 * Clean before sharing (handoff §3): what a file carries besides what it shows, as a list the reader ticks, and
 * the cleaning itself, checked by inspecting the output again. Pure (a rotated JPEG is the one case that needs the
 * browser to redraw it; see `ui/Clean.tsx`).
 */
import { cleanPdf, stripImageMetadata, PDF_CLEAN_DEFAULT } from './clean'
import { inspectImage, inspectPdf } from './inspect'
import { cleanDocx, inspectDocx, DOCX_CLEAN_ALL } from './office/docx'
import { cleanPptx, inspectPptx } from './office/pptx'
import { cleanXlsx, inspectXlsx } from './office/xlsx'
import { openPkg, savePkg } from './office/xml'
import type { DocType } from './types'

export type CleanItem = {
  id: string
  label: string
  detail?: string
  /** Whether Clean can remove it; if not, `detail` says what to do instead. */
  removable: boolean
  defaultOn: boolean
  /** Shown next to the tick box: what removing it changes. */
  warn?: string
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export async function findHidden(type: DocType, bytes: Uint8Array): Promise<CleanItem[]> {
  const out: CleanItem[] = []
  const add = (i: CleanItem) => out.push(i)
  if (type === 'pdf') {
    for (const e of await inspectPdf(bytes)) {
      if (e.id === 'info' || e.id === 'xmp') { if (!out.some((o) => o.id === 'properties')) add({ id: 'properties', label: 'Document properties', detail: 'Author, title, the program that made it, dates and XMP metadata.', removable: true, defaultOn: true }) }
      else if (e.id === 'annotations') add({ id: 'annotations', label: plural(e.count, 'comment or annotation', 'comments and annotations'), detail: 'Sticky notes, highlights, drawings and stamps.', removable: true, defaultOn: true })
      else if (e.id === 'form') add({ id: 'form', label: plural(e.count, 'form field'), detail: 'Filled-in values stay visible on the page but can no longer be edited or read as data.', removable: true, defaultOn: true })
      else if (e.id === 'attachments') add({ id: 'attachments', label: plural(e.count, 'attachment'), detail: 'Files embedded in the PDF.', removable: true, defaultOn: true })
      else if (e.id === 'javascript') add({ id: 'javascript', label: 'JavaScript or actions that run on opening', removable: true, defaultOn: true })
      else if (e.id === 'outlines') add({ id: 'bookmarks', label: 'Bookmarks', detail: 'Usually wanted; remove them only if a bookmark title gives something away.', removable: true, defaultOn: false })
      else if (e.id === 'links') add({ id: 'links', label: plural(e.count, 'link'), detail: 'Links are kept. Check where they point before sharing.', removable: false, defaultOn: false })
      else if (e.id === 'layers') add({ id: 'layers', label: 'Hidden layers', detail: 'Layers can hide content that’s still in the file. Use Redact, which rebuilds the PDF from what’s shown.', removable: false, defaultOn: false })
    }
  } else if (type === 'docx') {
    const f = await inspectDocx(bytes)
    if (f.properties.length) add({ id: 'properties', label: 'Document properties', detail: cap(f.properties.join(', ')), removable: true, defaultOn: true })
    if (f.comments) add({ id: 'comments', label: plural(f.comments, 'comment'), removable: true, defaultOn: true })
    if (f.trackedChanges) add({ id: 'acceptChanges', label: plural(f.trackedChanges, 'tracked change'), detail: 'Accepted, so deleted text goes and inserted text stays, as Word’s “Accept all changes”.', removable: true, defaultOn: true })
    if (f.hiddenText) add({ id: 'hiddenText', label: plural(f.hiddenText, 'piece of hidden text', 'pieces of hidden text'), detail: 'Text formatted as hidden, which anyone can show again.', removable: true, defaultOn: true })
    if (f.revisionIds) add({ id: 'revisionIds', label: 'Revision IDs', detail: 'Codes Word adds per editing session; they can link copies of a document.', removable: true, defaultOn: true })
    if (f.template) add({ id: 'template', label: 'Template path', detail: 'Can include a user name or server name.', removable: true, defaultOn: true })
    if (f.docVars) add({ id: 'docVars', label: 'Document variables', removable: true, defaultOn: true })
    if (f.customXml) add({ id: 'customXml', label: 'Custom XML data', detail: 'Often SharePoint or records-management properties.', removable: true, defaultOn: true })
    if (f.embedded) add({ id: 'embedded', label: plural(f.embedded, 'embedded object'), detail: 'Other files inside the document, such as a spreadsheet behind a chart.', removable: true, defaultOn: true })
    if (f.images.length) add({ id: 'images', label: plural(f.images.length, 'picture'), detail: 'Text inside pictures can’t be read or checked. To remove pictures, use Redact.', removable: false, defaultOn: false })
  } else if (type === 'xlsx') {
    const f = await inspectXlsx(bytes)
    if (f.properties.length) add({ id: 'properties', label: 'Document properties', detail: cap(f.properties.join(', ')), removable: true, defaultOn: true })
    if (f.comments) add({ id: 'comments', label: plural(f.comments, 'comment or note', 'comments and notes'), removable: true, defaultOn: true })
    if (f.hiddenSheets.length) add({ id: 'deleteHiddenSheets', label: `Hidden ${f.hiddenSheets.length === 1 ? 'sheet' : 'sheets'}: ${f.hiddenSheets.join(', ')}`, detail: 'Anyone can unhide them.', removable: true, defaultOn: false, warn: 'Deleting them breaks formulas that use them.' })
    if (f.hiddenRows || f.hiddenCols) add({ id: 'unhideRowsCols', label: [f.hiddenRows && plural(f.hiddenRows, 'hidden row'), f.hiddenCols && plural(f.hiddenCols, 'hidden column')].filter(Boolean).join(' and '), detail: 'Unhiding them shows you, and whoever you send it to, what’s there.', removable: true, defaultOn: false })
    if (f.pivotCaches) add({ id: 'pivot', label: plural(f.pivotCaches, 'pivot table cache'), detail: 'Pivot tables keep a copy of their source data in the file. Use Redact if that data is sensitive.', removable: false, defaultOn: false })
    if (f.externalLinks) add({ id: 'external', label: plural(f.externalLinks, 'link to another workbook', 'links to other workbooks'), detail: 'They can show file paths and server names.', removable: false, defaultOn: false })
  } else if (type === 'pptx') {
    const f = await inspectPptx(bytes)
    if (f.properties.length) add({ id: 'properties', label: 'Document properties', detail: cap(f.properties.join(', ')), removable: true, defaultOn: true })
    if (f.notes) add({ id: 'notes', label: `Speaker notes on ${plural(f.notes, 'slide')}`, removable: true, defaultOn: true })
    if (f.comments) add({ id: 'comments', label: plural(f.comments, 'comment'), removable: true, defaultOn: true })
    if (f.hiddenSlides.length) add({ id: 'hiddenSlides', label: `Hidden ${f.hiddenSlides.length === 1 ? 'slide' : 'slides'}: ${f.hiddenSlides.join(', ')}`, detail: 'Hidden slides are still in the file. Delete them in PowerPoint if they shouldn’t go.', removable: false, defaultOn: false })
  } else if (type === 'png' || type === 'jpeg' || type === 'webp') {
    const found = inspectImage(bytes)
    if (found.length) add({ id: 'metadata', label: cap(found.map((e) => e.label).join(', ')), detail: found.some((e) => e.id === 'gps') ? 'This photo records where it was taken.' : undefined, removable: true, defaultOn: true })
  }
  return out
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export type CleanResult = { bytes: Uint8Array | null; removed: string[]; still: string[] }

/**
 * Remove the ticked items, then inspect the output: `still` lists anything ticked that's somehow still there (the
 * download is blocked if it isn't empty). `bytes` is null only for a rotated JPEG, which the browser redraws.
 */
export async function applyClean(type: DocType, bytes: Uint8Array, chosen: Set<string>): Promise<CleanResult> {
  const before = await findHidden(type, bytes)
  const on = (id: string) => chosen.has(id)
  let out: Uint8Array | null = bytes
  if (type === 'pdf') {
    out = await cleanPdf(bytes, { ...PDF_CLEAN_DEFAULT, properties: on('properties'), annotations: on('annotations'), form: on('form'), attachments: on('attachments'), javascript: on('javascript'), bookmarks: on('bookmarks') })
  } else if (type === 'docx') {
    const pkg = await openPkg(bytes)
    await cleanDocx(pkg, { ...DOCX_CLEAN_ALL, properties: on('properties'), comments: on('comments'), acceptChanges: on('acceptChanges'), hiddenText: on('hiddenText'), revisionIds: on('revisionIds'), template: on('template'), docVars: on('docVars'), customXml: on('customXml'), embedded: on('embedded'), removeImages: [] })
    out = await savePkg(pkg)
  } else if (type === 'xlsx') {
    const pkg = await openPkg(bytes)
    await cleanXlsx(pkg, { properties: on('properties'), comments: on('comments'), deleteHiddenSheets: on('deleteHiddenSheets'), unhideRowsCols: on('unhideRowsCols'), calcChain: on('deleteHiddenSheets') })
    out = await savePkg(pkg)
  } else if (type === 'pptx') {
    const pkg = await openPkg(bytes)
    await cleanPptx(pkg, { properties: on('properties'), notes: on('notes'), comments: on('comments') })
    out = await savePkg(pkg)
  } else if (on('metadata')) {
    out = stripImageMetadata(bytes)
  }
  if (!out) return { bytes: null, removed: [], still: [] }
  return verifyClean(type, out, before, chosen)
}

/** Inspect a cleaned file: what was removed, and anything ticked that's still there. */
export async function verifyClean(type: DocType, out: Uint8Array, before: CleanItem[], chosen: Set<string>): Promise<CleanResult> {
  const after = new Set((await findHidden(type, out)).map((i) => i.id))
  const ticked = before.filter((i) => i.removable && chosen.has(i.id))
  // Unhiding rows and columns doesn't remove anything to check for; deleting hidden sheets is checked like the rest.
  const still = ticked.filter((i) => i.id !== 'unhideRowsCols' ? after.has(i.id) : false).map((i) => i.label)
  return { bytes: out, removed: ticked.filter((i) => !after.has(i.id)).map((i) => i.label), still }
}

/** A short plain-text report of a clean, for the download. */
export function cleanReport(name: string, out: string, r: CleanResult, kept: CleanItem[]): string {
  const lines = [`Cleaned with Techies Help Document Studio, in the browser.`, '', `Original: ${name}`, `Cleaned: ${out}`, '', 'Removed and checked:', ...(r.removed.length ? r.removed.map((x) => `- ${x}`) : ['- nothing'])]
  if (kept.length) lines.push('', 'Left in (not ticked, or not something Clean removes):', ...kept.map((k) => `- ${k.label}${k.detail ? `: ${k.detail}` : ''}`))
  lines.push('', 'Clean removes hidden information. It doesn’t remove anything you can see on the page: use Redact for that.')
  return lines.join('\r\n') + '\r\n'
}
