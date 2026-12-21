/**
 * Compare versions (handoff §6): turning a file into the paragraphs it compares. Word: the body's paragraphs as
 * Word shows them with tracked changes accepted (deleted text left out, inserted text in). Text and Markdown:
 * paragraphs split on blank lines. PDF: lines from PDF.js rebuilt into paragraphs (src/docstudio/ui/pdfjs.ts).
 */
import { textParagraphs, type CompareDoc } from './compare'
import { decodeText } from './intake'
import { docxParagraphs } from './preview'
import type { DocType } from './types'

/** The file types Compare reads. */
export const COMPARE_TYPES: DocType[] = ['docx', 'pdf', 'text', 'markdown']

export async function docxCompareDoc(name: string, bytes: Uint8Array): Promise<CompareDoc> {
  const all = await docxParagraphs(bytes)
  const body = all.filter((p) => p.part === 'body').map((p) => p.text.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const other = all.filter((p) => p.part !== 'body' && p.text.trim()).length
  const notes = ['Compared as if every tracked change were accepted.']
  if (other) notes.push('Headers, footers, footnotes and comments aren’t compared, only the body text.')
  return { name, paragraphs: body, notes }
}

export function textCompareDoc(name: string, bytes: Uint8Array): CompareDoc {
  return { name, paragraphs: textParagraphs(decodeText(bytes)) }
}
