/**
 * Cheat sheets: dense one- or two-page references, written as typed data so every line is reviewable in a PR.
 * The same data renders the web page (/cheat-sheets/<slug>), the print layout, the PDFs (A4 and US Letter,
 * rendered in GitHub Actions) and the Markdown twin. Inline text supports `code` only.
 */

export type SheetArea = 'networking' | 'windows-m365' | 'linux-devops' | 'cloud' | 'data' | 'architecture'

export const AREA_LABELS: Record<SheetArea, string> = {
  networking: 'Networking',
  'windows-m365': 'Windows and Microsoft 365',
  'linux-devops': 'Linux and DevOps',
  cloud: 'Cloud',
  data: 'Data',
  architecture: 'Architecture',
}

export type Block =
  /** A table. `mono` lists the column indexes shown in a monospaced font. `wide` spans two columns on screen. */
  | { kind: 'table'; title: string; columns: string[]; rows: string[][]; mono?: number[]; note?: string; wide?: boolean }
  /** Commands with a copy button each. */
  | { kind: 'commands'; title: string; lang?: string; items: { cmd: string; desc: string }[]; note?: string }
  /** Term → meaning pairs. */
  | { kind: 'kv'; title: string; items: { k: string; v: string; mono?: boolean }[]; note?: string }
  /** A small SVG diagram drawn by code (light theme; the page wraps it). */
  | { kind: 'diagram'; title: string; svg: () => string; alt: string; note?: string; wide?: boolean }
  /** Symbols with labels, e.g. notation elements. `svg` is a small inline drawing. */
  | { kind: 'symbols'; title: string; items: { label: string; svg: string; desc?: string }[]; note?: string; wide?: boolean }
  /** A short paragraph. */
  | { kind: 'note'; title: string; text: string }
  /** Common mistakes and traps. */
  | { kind: 'gotchas'; title: string; items: string[] }
  /** A plain bullet list. */
  | { kind: 'list'; title: string; items: string[]; ordered?: boolean }

export type Sheet = {
  slug: string
  title: string
  area: SheetArea
  /** One sentence for cards and feeds. */
  summary: string
  /** Meta description, 140–160 characters. */
  description: string
  /** Two or three sentences that answer the topic on their own. */
  inShort: string
  version: string
  /** ISO date the content was last checked against its sources. */
  checked: string
  /** Tool slugs (/apps/<slug>); the first is the "Related tool" card at the top. */
  tools: string[]
  walkthroughs?: string[]
  sheets?: string[]
  /** Article slugs (/articles/<slug>). */
  articles?: string[]
  /** Another version of the same notation or tool (e.g. ArchiMate 3.2 ↔ 4), shown as a pointer near the top. */
  otherVersion?: { slug: string; label: string }
  /** Official sources every line was checked against. */
  sources: { title: string; url: string }[]
  faqs: { question: string; answer: string }[]
  /** Trademark or attribution line shown at the foot (e.g. ArchiMate®, TOGAF®, C4). */
  attribution?: string
  /** Target print length. */
  pages: 1 | 2
  blocks: Block[]
}

export type CatalogueEntry = { slug: string; title: string; area: SheetArea; status: 'live' | 'planned'; summary: string }
