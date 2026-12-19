import { TOOLS } from '../../seed/roadmap'
import { GUIDE_PLAN } from '../../guides/catalogue'
import { TEMPLATES as DOC_TEMPLATES } from '../../templates/catalogue'
import { TEMPLATES as STUDIO_TEMPLATES } from '../../studio/templates'
import { WALKTHROUGHS } from '../../walkthroughs/catalogue'
import { CHEATSHEETS } from '../../cheatsheets/catalogue'
import { studioPages } from '../../studio/platform/pages'
import type { RefLinks } from './types'

/** A resolved link into our own content. */
export type Resolved = { kind: keyof RefLinks; href: string; title: string }

const KIND_LABEL: Record<keyof RefLinks, string> = {
  tools: 'Tool', guides: 'Guide', templates: 'Template', studioTemplates: 'Diagram Studio template', walkthroughs: 'Walkthrough', cheatSheets: 'Cheat sheet', references: 'Reference',
}
export const linkKindLabel = (k: keyof RefLinks) => KIND_LABEL[k]

let maps: Record<keyof RefLinks, Map<string, Omit<Resolved, 'kind'>>> | null = null
/** Reference titles are registered by the registry (to avoid an import cycle). */
const refTitles = new Map<string, string>()
export function registerReferenceTitle(id: string, title: string) { refTitles.set(id, title) }

function build() {
  const m = <T,>(list: T[], key: (x: T) => string, href: (x: T) => string, title: (x: T) => string) => new Map(list.map((x) => [key(x), { href: href(x), title: title(x) }]))
  return {
    // Only what readers can open: live tools, live guides, shipped walkthroughs and live cheat sheets.
    // Tools, plus live studios' landing pages and Document Studio's module pages (studio/platform/pages.ts):
    // 'cloud-cost-explorer', 'document-studio', 'redact-documents', 'remove-document-metadata'…
    tools: new Map([
      ...m(TOOLS.filter((t) => t.status === 'live' || t.status === 'beta'), (t) => t.slug, (t) => `/apps/${t.slug}`, (t) => t.name),
      ...m(studioPages(), (p) => p.slug, (p) => p.href, (p) => p.title),
    ]),
    guides: m(GUIDE_PLAN.filter((g) => g.status === 'live'), (g) => g.slug, (g) => `/guides/${g.slug}`, (g) => g.title),
    templates: m(DOC_TEMPLATES.filter((t) => t.status === 'live'), (t) => t.slug, (t) => `/templates/${t.slug}`, (t) => t.title),
    studioTemplates: m(STUDIO_TEMPLATES, (t) => t.id, (t) => `/studio#template=${t.id}`, (t) => t.name),
    walkthroughs: m(WALKTHROUGHS.filter((w) => w.status !== 'planned'), (w) => w.slug, (w) => `/walkthroughs/${w.slug}`, (w) => w.title),
    cheatSheets: m(CHEATSHEETS.filter((c) => c.status === 'live'), (c) => c.slug, (c) => `/cheat-sheets/${c.slug}`, (c) => c.title),
    references: new Map<string, Omit<Resolved, 'kind'>>(),
  }
}

/** One link, or null if it doesn't point at anything live. */
export function resolveLink(kind: keyof RefLinks, slug: string): Resolved | null {
  maps ??= build()
  if (kind === 'references') {
    const [id, anchor] = slug.split('#')
    const title = refTitles.get(id!)
    return title ? { kind, href: `/reference/${id}${anchor ? `#${anchor}` : ''}`, title } : null
  }
  const hit = maps[kind].get(slug)
  return hit ? { kind, ...hit } : null
}

/** Every link in a RefLinks block, resolved; ones that don't resolve are dropped (the tests catch them first). */
export function resolveLinks(l: RefLinks | undefined): Resolved[] {
  if (!l) return []
  return (Object.keys(KIND_LABEL) as (keyof RefLinks)[]).flatMap((k) => (l[k] ?? []).map((s) => resolveLink(k, s)).filter((x): x is Resolved => !!x))
}

/** The links that don't resolve, as "guide foo" strings (for tests). */
export function brokenLinks(l: RefLinks | undefined): string[] {
  if (!l) return []
  return (Object.keys(KIND_LABEL) as (keyof RefLinks)[]).flatMap((k) => (l[k] ?? []).filter((s) => !resolveLink(k, s)).map((s) => `${KIND_LABEL[k].toLowerCase()} ${s}`))
}
