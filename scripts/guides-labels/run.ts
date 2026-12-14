/**
 * Label-to-source checklist (C2, after re-audit round 5, 14 Dec 2026).
 * Prints every reader-facing portal path, setting label and value, watch-out, rollback and lock-out line of the
 * given guides, with the step's sources, as a Markdown checklist. Before a guide PR, tick each line against a
 * sentence on a vendor page fetched for that guide; anything that can't be matched is fixed or removed.
 * Usage: npm run guides:labels -- <slug> [<slug> …]
 */
import { GUIDE_SEEDS } from '../../src/seed/guides'

const slugs = process.argv.slice(2)
if (!slugs.length) {
  console.error('Usage: npm run guides:labels -- <slug> [<slug> …]')
  process.exit(1)
}
for (const slug of slugs) {
  const g = GUIDE_SEEDS.find((s) => s.slug === slug)
  if (!g) {
    console.error(`No guide seed called ${slug}`)
    process.exitCode = 1
    continue
  }
  const out: string[] = [`## ${g.title} (${slug})`, '']
  if (g.lockout) out.push(`- [ ] Lock-out, before you start: ${g.lockout.beforeYouStart}`, `- [ ] Lock-out, undo: ${g.lockout.undo}`)
  for (const st of g.steps) {
    out.push('', `### ${st.title}`, `Sources: ${(st.sources ?? []).map((s) => s.url).join(' · ') || 'none'}`)
    const p = st.portal
    if (p?.breadcrumb?.length) out.push(`- [ ] Path: ${p.breadcrumb.map((b) => b.item).join(' → ')}`)
    for (const s of p?.settings ?? []) out.push(`- [ ] ${s.setting}: ${s.value}`)
    if (st.watchOut) out.push(`- [ ] Watch out: ${st.watchOut}`)
    if (st.rollback) out.push(`- [ ] Rollback: ${st.rollback}`)
  }
  if (g.teardown) out.push('', `- [ ] Teardown: ${g.teardown}`)
  console.log(out.join('\n') + '\n')
}
