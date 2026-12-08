import 'server-only'
import { SCENES } from '@/walkthroughs/scenes'
import { catalogueItem } from '@/walkthroughs/catalogue'

/**
 * Walkthroughs that use a notation kind, found by scanning the scenes (handoff part 2 §4.1: "auto-linked by
 * scanning scenes for that node kind"). Shipped walkthroughs only.
 */
let index: Map<string, { slug: string; title: string }[]> | null = null
function build() {
  const m = new Map<string, { slug: string; title: string }[]>()
  for (const s of Object.values(SCENES)) {
    const item = catalogueItem(s.slug)
    if (!item || item.status === 'planned') continue
    const kinds = new Set<string>([...s.nodes.map((n) => n.kind), ...s.edges.map((e) => e.kind), ...(s.groups ?? []).map((g) => g.kind)])
    for (const k of kinds) m.set(k, [...(m.get(k) ?? []), { slug: s.slug, title: item.title }])
  }
  return m
}
export function walkthroughsUsing(kind: string, limit = 4): { slug: string; title: string }[] {
  index ??= build()
  return (index.get(kind) ?? []).slice(0, limit)
}
