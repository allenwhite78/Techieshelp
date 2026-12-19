/**
 * Templates: Word and PowerPoint files in the techieshelp clean house look. The files are built from YAML in
 * templates/content by templates/build (GitHub Actions, never the droplet) and shipped in the site image under
 * public/templates/<slug>/ with a manifest.json. Page copy is curated in src/templates/pages.ts.
 */

export type TemplateFormat = 'word' | 'powerpoint'
export type TemplateCategory = 'architecture' | 'projects-change' | 'operations-incidents' | 'security-risk' | 'strategy-leadership' | 'policies'

export const FORMAT_LABELS: Record<TemplateFormat, string> = { word: 'Word', powerpoint: 'PowerPoint' }
export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  architecture: 'Architecture',
  'projects-change': 'Projects and change',
  'operations-incidents': 'Operations and incidents',
  'security-risk': 'Security and risk',
  'strategy-leadership': 'Strategy and leadership',
  policies: 'Policies',
}

export type CatalogueEntry = { slug: string; title: string; format: TemplateFormat; category: TemplateCategory; summary: string; status: 'live' | 'planned'; licence?: LicenceId }

/** Curated copy for a template's page. Written by hand, never generated. */
export type TemplatePage = {
  slug: string
  /** 2–3 sentences that answer "what is this and when do I use it" on their own. */
  inShort: string
  /** "What it is and when to use it": a paragraph or two. */
  about: string[]
  faqs: { question: string; answer: string }[]
  tools?: string[]
  /** Studio pages that help with this template, by slug (`document-studio`, `redact-documents`…; see studio/platform/pages.ts). */
  studios?: string[]
  walkthroughs?: string[]
  cheatsheets?: string[]
  articles?: string[]
  /** Other template slugs. */
  related?: string[]
  /** Search title when the default "Free <title> template (<format>)" misses how people search (SEO quick win E.4). */
  seoTitle?: string
  /** Search description to use instead of the generic one. 140–160 characters. */
  seoDescription?: string
  /** H1 when it should differ from "<title> template", e.g. to carry a common abbreviation. */
  heading?: string
  /** A filled-in example, shown on the page and in the Markdown twin. Fictional organisations only. */
  example?: { title: string; intro: string; fields: { label: string; value: string }[]; sections: { heading: string; paragraphs?: string[]; items?: string[] }[] }
}

/** Written by scripts/templates/build.ts next to the files. */
export type TemplateManifest = {
  slug: string
  name: string
  format: TemplateFormat
  version: string
  /** Section titles (Word) or slide titles (PowerPoint). */
  contents: string[]
  files: { file: string; label: string; kind: 'docx' | 'dotx' | 'pptx' | 'potx' | 'md' | 'html'; size: 'a4' | 'letter' | 'wide' | 'any'; bytes: number }[]
  pdf: string | null
  previews: string[]
  builtAt: string
}

export const MIME: Record<TemplateManifest['files'][number]['kind'], string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  dotx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.template',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  potx: 'application/vnd.openxmlformats-officedocument.presentationml.template',
  md: 'text/markdown',
  html: 'text/html',
}

export type LicenceId = 'cc-by-4.0' | 'cc-by-sa-4.0'
export type Licence = { id: LicenceId; name: string; url: string }
export const LICENCES: Record<LicenceId, Licence> = {
  'cc-by-4.0': { id: 'cc-by-4.0', name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  'cc-by-sa-4.0': { id: 'cc-by-sa-4.0', name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
}
/** Our default for templates. A template that adapts someone else's share-alike work (arc42) carries their licence instead. */
export const LICENCE = LICENCES['cc-by-4.0']
export const licenceOf = (entry: Pick<CatalogueEntry, 'licence'>): Licence => LICENCES[entry.licence ?? 'cc-by-4.0']
