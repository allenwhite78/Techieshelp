/**
 * Document Studio's shared types (handoff §1). Everything here describes files the reader dropped in; nothing is
 * uploaded, and a file's bytes stay in this tab unless the project stores data in this browser.
 */

/** The file types release 1 reads (handoff §2.1). `pptx` is read by Clean before sharing (DS4) only. */
export type DocType = 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'csv' | 'png' | 'jpeg' | 'webp' | 'text' | 'eml' | 'json' | 'markdown'

/** How each type is shown in the viewer. */
export type ViewKind = 'pdf' | 'image' | 'document' | 'table' | 'text'

/** The modules, in the order the studio home shows them (handoff §12). Release 1: redact and clean; release 2: pdf and bundle; release 3: compare; release 4: sign and images; release 5: sheet; release 6: merge. */
export type ModuleId = 'redact' | 'clean' | 'pdf' | 'bundle' | 'compare' | 'sign' | 'images' | 'sheet' | 'merge'

/** What the tray knows about a file: enough to describe it without reading it again. */
export type FileInfo = {
  /** PDF pages. */
  pages?: number
  /** Images, in pixels. */
  width?: number
  height?: number
  /** Excel and PowerPoint: sheet or slide count. */
  sheets?: number
  slides?: number
  /** CSV: rows (a quoted field can span lines). */
  rows?: number
  /** Word: paragraphs with text. Text types: lines. */
  paragraphs?: number
  lines?: number
  /** A PDF page count where no page has text: probably scanned (handoff §2.4 step 6). */
  scannedPages?: number
  /** Warnings to show on the file's card, in plain words. */
  notes: string[]
}

/** One file in the shared tray (handoff §1: dropped once, used by every module). */
export type TrayFile = {
  id: string
  name: string
  type: DocType
  size: number
  /** The file's bytes. Kept in memory; written to IndexedDB only when the project stores data. */
  bytes: Uint8Array
  info: FileInfo
  /** Steps applied so far, in order, e.g. ['redacted', 'cleaned']. */
  steps: string[]
  addedAt: string
}

/** A tray file as a project remembers it when its bytes aren't stored. */
export type FileRef = Omit<TrayFile, 'bytes'>
