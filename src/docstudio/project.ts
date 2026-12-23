/**
 * Document Studio projects (handoff §1). A project remembers its settings and the files it worked on. The files'
 * bytes are kept only when "Store data in this browser" is on (off by default: they're the reader's own
 * documents); otherwise a project remembers what to do, not the files.
 */
import { TYPE_LABEL } from './intake'
import type { Workflow } from './workflows'
import type { AnswerSet } from './forms'
import type { Policy } from './policy'
import type { Recipe } from './sheet/recipe'
import type { RedactLists, RedactSettings } from './redact'
import type { DocType, FileRef, ModuleId, TrayFile } from './types'

export type DocSettings = {
  /** Flatten-and-rebuild quality for PDFs, in dots per inch (handoff §2.4: 200 by default; 150 or 300). */
  quality: 150 | 200 | 300
  pageSize: 'A4' | 'Letter'
}

export type DocProject = {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  /** The per-project switch (studio default: off). */
  storeData?: boolean
  settings: DocSettings
  files: FileRef[]
  /** Redact's settings: which rules are on, output style, label codes. No content. */
  redact?: RedactSettings
  /** Redact's lists, searches and patterns. Content, so kept only when the project stores data (see forStorage). */
  redactLists?: RedactLists
  /** Redact policies the reader saved on purpose (they can hold names from the lists, so the page says where they're kept). */
  policies?: Policy[]
  /** Workflows the reader saved: steps only, no content. */
  workflows?: Workflow[]
  /** Spreadsheet recipes the reader saved on purpose: column names and any find-and-replace text, never rows. */
  recipes?: Recipe[]
  /** Saved form answers (Fill, annotate and sign). Content, so kept only when the project stores data. */
  formAnswers?: AnswerSet[]
}

/** What's written to this browser: everything, or without the reader's lists and form answers when the project doesn't store data. */
export function forStorage(p: DocProject): DocProject {
  if (p.storeData) return p
  const { redactLists: _lists, formAnswers: _answers, ...rest } = p
  return rest
}

export const DEFAULT_SETTINGS: DocSettings = { quality: 200, pageSize: 'A4' }

export function newProject(id: string, now: string, name = 'Untitled documents'): DocProject {
  return { id, name, createdAt: now, updatedAt: now, settings: { ...DEFAULT_SETTINGS }, files: [] }
}

/** A tray file without its bytes, as the project keeps it. */
export const toRef = ({ bytes: _bytes, ...ref }: TrayFile): FileRef => ref

/** "3 files: 2 PDF, 1 Word" for the project library. */
export function libraryDetail(p: Pick<DocProject, 'files'>): string {
  if (!p.files.length) return 'No files yet'
  const counts = new Map<string, number>()
  for (const f of p.files) counts.set(TYPE_LABEL[f.type], (counts.get(TYPE_LABEL[f.type]) ?? 0) + 1)
  return `${p.files.length} file${p.files.length === 1 ? '' : 's'}: ${[...counts].map(([t, n]) => `${n} ${t}`).join(', ')}`
}

/** One line for a file's card: type, size and what it holds. */
export function describeFile(f: Pick<FileRef, 'type' | 'size' | 'info'>): string {
  const size = f.size < 1024 ? `${f.size} bytes` : f.size < 1048576 ? `${Math.round(f.size / 1024)} KB` : `${(f.size / 1048576).toFixed(1)} MB`
  const i = f.info
  const what = i.pages !== undefined ? `${i.pages} page${i.pages === 1 ? '' : 's'}`
    : i.sheets !== undefined ? `${i.sheets} sheet${i.sheets === 1 ? '' : 's'}`
    : i.slides !== undefined ? `${i.slides} slide${i.slides === 1 ? '' : 's'}`
    : i.width && i.height ? `${i.width} × ${i.height}`
    : i.rows !== undefined ? `${i.rows} row${i.rows === 1 ? '' : 's'}`
    : i.paragraphs !== undefined ? `${i.paragraphs} paragraph${i.paragraphs === 1 ? '' : 's'}`
    : i.lines !== undefined ? `${i.lines} line${i.lines === 1 ? '' : 's'}` : ''
  return [TYPE_LABEL[f.type], size, what].filter(Boolean).join(' · ')
}

export type ModuleInfo = { id: ModuleId; name: string; summary: string; types: DocType[]; release: string }

/** The studio's modules (handoff §2–3). Release 1's two open in later PRs (DS2–DS4); the cards show what's coming. */
export const MODULES: ModuleInfo[] = [
  {
    id: 'redact', name: 'Redact', release: 'Release 1',
    summary: 'Find and remove names, contact details, ID numbers, card numbers, IP addresses and secrets, then check the output for anything left behind.',
    types: ['pdf', 'docx', 'xlsx', 'csv', 'png', 'jpeg', 'webp', 'text', 'eml', 'json', 'markdown'],
  },
  {
    id: 'clean', name: 'Clean before sharing', release: 'Release 1',
    summary: 'See what’s hidden in a file (author, comments, tracked changes, hidden sheets, photo location) and remove it.',
    types: ['pdf', 'docx', 'xlsx', 'pptx', 'png', 'jpeg', 'webp'],
  },
  {
    id: 'pdf', name: 'PDF workbench', release: 'Release 2',
    summary: 'Reorder, turn, delete and extract pages; merge and split; add page numbers, headers and watermarks; compress; convert to and from pictures.',
    types: ['pdf', 'png', 'jpeg', 'webp'],
  },
  {
    id: 'bundle', name: 'Bundle builder', release: 'Release 2',
    summary: 'Documents in sections become one PDF with a cover, an index, page or Bates numbers, bookmarks and an evidence manifest of SHA-256 hashes.',
    types: ['pdf', 'png', 'jpeg', 'webp', 'docx'],
  },
  {
    id: 'compare', name: 'Compare versions', release: 'Release 3',
    summary: 'Two versions of a Word file, PDF or text, side by side or as one redline: insertions, deletions, moved paragraphs, and changed numbers and dates picked out. Export Word with tracked changes, a marked-up PDF or a report.',
    types: ['docx', 'pdf', 'text', 'markdown'],
  },
  {
    id: 'sign', name: 'Fill, annotate and sign', release: 'Release 4',
    summary: 'Fill in PDF forms and save your answers for next time; add text, highlights, arrows and stamps; place a picture of your signature. Flatten it so nothing can be edited.',
    types: ['pdf'],
  },
  {
    id: 'images', name: 'Images and screenshots', release: 'Release 4',
    summary: 'Add step numbers, arrows, callouts and solid redaction boxes to screenshots; crop them; resize, convert and shrink many pictures at once; or turn screenshots into a step-by-step Word document or PDF.',
    types: ['png', 'jpeg', 'webp'],
  },
  {
    id: 'sheet', name: 'Spreadsheet workbench', release: 'Release 5',
    summary: 'Tidy a CSV or Excel sheet: trim, split, join and replace; give dates, phone numbers, postcodes and names one format; find duplicates and near duplicates. Redact columns, match two lists, compare two versions, merge, split and summarise. Save the steps and run them on next month’s file.',
    types: ['csv', 'xlsx'],
  },
  {
    id: 'merge', name: 'Mail merge', release: 'Release 6',
    summary: 'Fill a Word template from a spreadsheet: one letter per row, as separate Word files or one document to print. It checks for missing columns, empty values and repeated file names first, shows any row before you start, and never sends anything.',
    types: ['docx', 'csv', 'xlsx'],
  },
]

/** The modules that can open a file of this type (the studio suggests them when a file is dropped, handoff §1). */
export const modulesFor = (type: DocType): ModuleInfo[] => MODULES.filter((m) => m.types.includes(type))

/** "report.pdf" + "redacted" → "report-redacted.pdf" (handoff §1: original name plus a suffix). */
export function outputName(name: string, suffix: string, newExt?: string): string {
  const m = /^(.*?)(\.[^.]+)?$/.exec(name)!
  return `${m[1] || 'document'}-${suffix}${newExt ?? m[2] ?? ''}`
}
