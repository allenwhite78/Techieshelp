/**
 * The reference engine (reference guides handoff §R0): a new reference is a data file, not code.
 * Two page kinds share the same page furniture (In short, FAQs, sources, notice, Markdown twin, JSON-LD):
 * - Catalogue: flat items with a category, optional equivalents per provider, filter and search (cloud services,
 *   roles, permissions, error codes).
 * - Framework: a hierarchy of nodes, each with an anchor (NIST CSF, Cyber Essentials, ATT&CK, OWASP, BPMN).
 *
 * Add a data file under src/reference/data/, list it in src/reference/data/index.ts, and set `published: true`
 * in the PR that makes it live. Unpublished references are tested but have no page, sitemap entry or twin.
 */

/** Hub groups on /reference, in this order. */
export type RefGroup = 'architecture' | 'cloud' | 'microsoft' | 'security'

export type RefSource = { title: string; url: string }

/** A link into our own content. The engine turns it into a URL and a title, and the tests check it exists. */
export type RefLinks = {
  tools?: string[]
  guides?: string[]
  /** Document templates (/templates/<slug>). */
  templates?: string[]
  /** Diagram Studio templates, by template id (/studio#template=<id>). */
  studioTemplates?: string[]
  walkthroughs?: string[]
  cheatSheets?: string[]
  /** Other reference pages, optionally with an anchor: 'nist-csf#pr-aa'. */
  references?: string[]
}

export type RefFaq = { question: string; answer: string }

type RefBase<K extends string> = {
  kind: K
  /** URL slug: /reference/<id>. Never change it once published. */
  id: string
  group: RefGroup
  /** Plain H1 (plain-headings rule), also the card title on the hub. */
  title: string
  /** Shorter name for breadcrumbs and the hub card. */
  shortName: string
  /** One sentence under the H1 and on the hub card. */
  tagline: string
  /** Meta description (about 150 characters). */
  description: string
  inShort: string
  /** The version or edition covered, shown on the page ("CSF 2.0", "ATT&CK v18", "checked 16 Dec 2026"). */
  version: string
  /** When the content was last checked against its sources (ISO date). */
  updated: string
  faqs: RefFaq[]
  /** Every source, by key. Items point at these keys. */
  sources: Record<string, RefSource>
  /** Keys of the sources shown first on the page (the owner's main pages). Others are listed after them. */
  mainSources: string[]
  /** Trademark, licence or attribution line, exactly as the owner asks. */
  notice: string
  /** Name for the JSON-LD DefinedTermSet, e.g. "Cloud service equivalents". */
  termSetName: string
  /** Pages go live only when this is true (C2 flips it in its content PR). */
  published: boolean
  /** Links shown under "Keep going". */
  related?: RefLinks
}

// ---------- Catalogue ----------

export type RefStatus = 'preview' | 'retiring' | 'retired' | 'closed-to-new'

/** One provider's entry in a row. `null` means no official source maps one yet (shown as a dash), not "none". */
export type RefCell = {
  name: string
  /** Source keys. */
  src: string[]
  status?: RefStatus
  statusNote?: string
  /** True only where a provider page says there's no equivalent. */
  none?: boolean
  /** Vendor icon key in public/icons/<provider>/studio/ (AWS and Azure only); the name is always shown with it. */
  icon?: string
}

export type CatalogueItem = {
  /** Anchor: /reference/<ref>#<id>. Lower case, digits and hyphens. */
  id: string
  name: string
  category: string
  /** One line, our own words. */
  summary: string
  /** Optional vendor icon for single-vendor catalogues (AWS and Azure only). */
  icon?: { pack: 'aws' | 'azure'; key: string }
  equivalents?: Record<string, RefCell | null>
  /** "Close but not the same": where people get caught. */
  note?: string
  noteSrc?: string[]
  /** Source keys for the row itself (needed when there are no equivalents). */
  src?: string[]
  /** Extra detail lines, e.g. an error code's causes and fixes. */
  details?: { label: string; text: string }[]
  links?: RefLinks
}

export type CatalogueRef = RefBase<'catalogue'> & {
  /** Column headings for `equivalents`, in order. Leave empty for a single-vendor catalogue. */
  providers: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  /** What one item is called, for the search box and counts ("service", "role", "error code"). */
  itemNoun: { one: string; many: string }
  items: CatalogueItem[]
}

// ---------- Framework ----------

export type FrameworkNode = {
  /** Anchor; also unique across the whole page. */
  id: string
  /** The owner's identifier, e.g. "PR.AA-01", "T1566", "A01:2025". */
  code?: string
  name: string
  /** One line, our own words. */
  summary: string
  /** What good looks like, where the source supports it. */
  good?: string
  details?: { label: string; text: string }[]
  src?: string[]
  /** Link to the owner's page for this node (e.g. attack.mitre.org/techniques/T1566). */
  ownerUrl?: string
  links?: RefLinks
  children?: FrameworkNode[]
}

export type FrameworkRef = RefBase<'framework'> & {
  /** What each depth is called, from the top: ['Function', 'Category', 'Subcategory']. */
  levels: string[]
  nodes: FrameworkNode[]
}

export type ReferenceData = CatalogueRef | FrameworkRef
