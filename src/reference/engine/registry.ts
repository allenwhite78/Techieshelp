import { dataMarkdownBody } from './markdown'
import { FRAMEWORKS } from '../pages'
import { REFERENCES } from '../data'
import { brokenLinks, registerReferenceTitle } from './links'
import type { CatalogueItem, FrameworkNode, RefGroup, RefLinks, ReferenceData } from './types'

/** The hub's groups, in order (handoff §R0.1). */
export const GROUPS: { id: RefGroup; name: string; intro: string }[] = [
  { id: 'architecture', name: 'Architecture notations', intro: 'Languages and methods for describing and governing architecture.' },
  { id: 'cloud', name: 'Cloud', intro: 'What each cloud calls its services, and how they line up.' },
  { id: 'microsoft', name: 'Microsoft identity and 365', intro: 'Entra ID, Microsoft Graph and Microsoft 365 licences.' },
  { id: 'security', name: 'Security frameworks', intro: 'Frameworks and lists that security teams work to.' },
]

/** The three hand-built pages keep their own code and URLs; they sit in the Architecture group. */
const BUILT_IN: Record<string, RefGroup> = { archimate: 'architecture', c4: 'architecture', togaf: 'architecture' }

/** Ids no data file may use: the hand-built pages and the hub's own paths. */
export const RESERVED_IDS = new Set([...FRAMEWORKS.map((f) => f.id), 'index'])

for (const f of FRAMEWORKS) registerReferenceTitle(f.id, f.title)
for (const r of REFERENCES) if (r.published) registerReferenceTitle(r.id, r.title)

export const publishedReferences = (all: ReferenceData[] = REFERENCES) => all.filter((r) => r.published)
export const getReference = (id: string, all: ReferenceData[] = REFERENCES): ReferenceData | null => all.find((r) => r.id === id && r.published) ?? null

export type HubCard = { id: string; title: string; tagline: string; group: RefGroup; builtIn: boolean; updated: string }
export function hubCards(all: ReferenceData[] = REFERENCES): HubCard[] {
  return [
    ...FRAMEWORKS.map((f) => ({ id: f.id, title: f.title, tagline: f.tagline, group: BUILT_IN[f.id] ?? 'architecture', builtIn: true, updated: f.updated })),
    ...publishedReferences(all).map((r) => ({ id: r.id, title: r.title, tagline: r.tagline, group: r.group, builtIn: false, updated: r.updated })),
  ]
}

// ---------- Walking the data ----------

export function flatNodes(nodes: FrameworkNode[], depth = 0, parent?: FrameworkNode): { node: FrameworkNode; depth: number; parent?: FrameworkNode }[] {
  return nodes.flatMap((n) => [{ node: n, depth, parent }, ...flatNodes(n.children ?? [], depth + 1, n)])
}

/** Every anchorable term on the page: catalogue items, or framework nodes at every depth. */
export function terms(r: ReferenceData): { id: string; name: string; summary: string }[] {
  if (r.kind === 'catalogue') return r.items.map((i) => ({ id: i.id, name: i.name, summary: i.summary }))
  return flatNodes(r.nodes).map(({ node }) => ({ id: node.id, name: node.code ? `${node.code} ${node.name}` : node.name, summary: node.summary }))
}

/** Source keys an item relies on: its own, its note's and every cell's. */
export function itemSourceKeys(i: CatalogueItem): string[] {
  return [...new Set([...(i.src ?? []), ...(i.noteSrc ?? []), ...Object.values(i.equivalents ?? {}).flatMap((c) => c?.src ?? [])])]
}

/** Every source key used anywhere on the page, main sources first. */
export function usedSourceKeys(r: ReferenceData): string[] {
  const used = r.kind === 'catalogue' ? r.items.flatMap(itemSourceKeys) : flatNodes(r.nodes).flatMap(({ node }) => node.src ?? [])
  return [...new Set([...r.mainSources, ...used])]
}

// ---------- Checks (run by the tests for every entry, published or not) ----------

/** Ids that would clash with the page's own section anchors. */
const PAGE_ANCHORS = new Set(['in-short', 'items', 'faqs', 'sources', 'next', 'reference-list', 'main', 'top'])
const ANCHOR = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function problems(r: ReferenceData): string[] {
  const out: string[] = []
  const p = (s: string) => out.push(`${r.id}: ${s}`)
  if (!ANCHOR.test(r.id)) p('id must be lower case, digits and hyphens')
  if (RESERVED_IDS.has(r.id)) p('id is taken by a hand-built reference page')
  if (!r.title.trim() || !r.tagline.trim() || !r.inShort.trim() || !r.notice.trim() || !r.version.trim()) p('title, tagline, In short, version and notice are all needed')
  if (r.description.length < 70 || r.description.length > 170) p(`description should be 70–170 characters (it is ${r.description.length})`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.updated)) p('updated must be an ISO date')
  if (!r.mainSources.length) p('name at least one main source')
  for (const k of r.mainSources) if (!r.sources[k]) p(`main source ${k} isn't in sources`)
  for (const [k, s] of Object.entries(r.sources)) if (!/^https:\/\//.test(s.url) || !s.title.trim()) p(`source ${k} needs a title and an https URL`)
  if (r.published && r.faqs.length < 3) p('a published reference needs at least 3 FAQs')
  for (const b of brokenLinks(r.related)) p(`related link doesn't resolve: ${b}`)

  const ids = terms(r).map((t) => t.id)
  const seen = new Set<string>()
  for (const id of ids) {
    if (!ANCHOR.test(id)) p(`anchor "${id}" must be lower case, digits and hyphens`)
    if (PAGE_ANCHORS.has(id)) p(`anchor "${id}" clashes with a section of the page`)
    if (seen.has(id)) p(`anchor "${id}" is used twice`)
    seen.add(id)
  }
  const checkLinks = (where: string, l?: RefLinks) => { for (const b of brokenLinks(l)) p(`${where}: link doesn't resolve: ${b}`) }
  const checkSrc = (where: string, keys: string[]) => {
    if (!keys.length) p(`${where} has no source`)
    for (const k of keys) if (!r.sources[k]) p(`${where} uses unknown source ${k}`)
  }

  if (r.kind === 'catalogue') {
    const cats = new Set(r.categories.map((c) => c.id))
    const provs = new Set(r.providers.map((x) => x.id))
    if (!r.items.length) p('a catalogue needs items')
    for (const i of r.items) {
      if (!cats.has(i.category)) p(`${i.id}: unknown category ${i.category}`)
      if (!i.summary.trim()) p(`${i.id}: needs a summary`)
      checkSrc(i.id, itemSourceKeys(i))
      for (const [prov, c] of Object.entries(i.equivalents ?? {})) {
        if (!provs.has(prov)) p(`${i.id}: unknown provider ${prov}`)
        if (c && !c.src.length) p(`${i.id}: the ${prov} cell has no source`)
        if (c?.icon && prov !== 'aws' && prov !== 'azure') p(`${i.id}: only AWS and Azure cells can carry an icon`)
      }
      checkLinks(i.id, i.links)
    }
  } else {
    if (!r.nodes.length) p('a framework needs nodes')
    for (const { node, depth } of flatNodes(r.nodes)) {
      if (depth >= r.levels.length) p(`${node.id}: deeper than the levels named (${r.levels.join(', ')})`)
      if (!node.summary.trim()) p(`${node.id}: needs a summary`)
      // A node is sourced by its own source keys, or by a link to the owner's page for it.
      if (!node.src?.length && !node.ownerUrl) p(`${node.id} has no source`)
      for (const k of node.src ?? []) if (!r.sources[k]) p(`${node.id} uses unknown source ${k}`)
      if (node.ownerUrl && !/^https:\/\//.test(node.ownerUrl)) p(`${node.id}: ownerUrl must be https`)
      checkLinks(node.id, node.links)
    }
  }
  return out
}

/** Caps for the structured data on very large references (R5 MITRE ATT&CK has 721 nodes and a 380 KB body). */
export const LD_MAX_TERMS = 300
export const LD_MAX_BODY = 20_000

/**
 * The terms and article body for a reference page's JSON-LD. Large frameworks keep their top two levels as terms,
 * and the body is cut at a line break: the visible page and the Markdown twin carry everything.
 */
export function ldSummary(r: ReferenceData): { terms: { id: string; name: string; summary: string }[]; body: string } {
  const all = terms(r)
  const top = r.kind === 'framework' && all.length > LD_MAX_TERMS ? new Set(flatNodes(r.nodes).filter((x) => x.depth <= 1).map((x) => x.node.id)) : null
  const kept = (top ? all.filter((t) => top.has(t.id)) : all).slice(0, LD_MAX_TERMS)
  let body = dataMarkdownBody(r)
  if (body.length > LD_MAX_BODY) {
    const cut = body.lastIndexOf('\n', LD_MAX_BODY)
    body = body.slice(0, cut > 0 ? cut : LD_MAX_BODY).trimEnd() + '\n\n(The full list is on the page and in its Markdown version.)'
  }
  return { terms: kept, body }
}
