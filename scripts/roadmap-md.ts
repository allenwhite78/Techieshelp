/** Regenerates ROADMAP.md from src/seed/roadmap.ts:  npm run roadmap */
import { writeFileSync } from 'fs'
import { CATEGORIES, CHEATSHEETS, CONTENT_TYPES, DIAGRAM_STUDIO, GUIDE_PLAN, TEMPLATES, FUTURE_FEATURES, SITE_WORK, TOOLS, WALKTHROUGHS, WAVES, type Wave } from '../src/seed/roadmap'
import { AREA_LABELS } from '../src/cheatsheets/types'
import { CATEGORY_LABELS as TEMPLATE_CATEGORIES, FORMAT_LABELS } from '../src/templates/types'
import { CATEGORY_LABELS } from '../src/walkthroughs/types'

const STATUS: Record<string, string> = { live: '✅ Live', beta: '🧪 Beta', 'coming-soon': '🛠 In development', planned: '📋 Planned' }
const cat = (slug: string) => CATEGORIES.find((c) => c.slug === slug)!.name
const lines: string[] = []
const shipped = TOOLS.filter((t) => t.status === 'live' || t.status === 'beta').length

lines.push('# Techies Help: tool roadmap', '')
lines.push('> Generated from `src/seed/roadmap.ts` (run `npm run roadmap`). The live version is at `/roadmap` on the site.', '')
lines.push(`**${TOOLS.length} tools in ${CATEGORIES.length} categories.** ${shipped} live · ${TOOLS.filter((t) => t.status === 'coming-soon').length} in development · ${TOOLS.filter((t) => t.status === 'planned').length} planned.`, '')
lines.push('Rules: one job per tool · runs in the browser unless stated · every tool page gets a guide, how-to and FAQs · planned tools are listed on /roadmap but not indexed until they ship.', '')

lines.push('## Delivery waves', '')
for (const w of Object.keys(WAVES) as Wave[]) {
  const list = TOOLS.filter((t) => t.wave === w)
  lines.push(`### ${WAVES[w].name}`, '', `_${WAVES[w].goal}_`, '')
  for (const t of list) lines.push(`- ${STATUS[t.status]} **${t.name}** (${cat(t.categories[0])})`)
  lines.push('')
}

lines.push('## By category', '')
for (const c of CATEGORIES) {
  const list = TOOLS.filter((t) => t.categories[0] === c.slug)
  lines.push(`### ${c.icon} ${c.name}`, '', c.description, '', '| Tool | What it does | Wave | Status | Also in | Tags |', '|---|---|---|---|---|---|')
  for (const t of list) {
    const also = t.categories.slice(1).map(cat).join(', ')
    lines.push(`| **${t.name}** <br>\`/apps/${t.slug}\` | ${t.summary}${t.note ? ` _${t.note}_` : ''} | ${t.wave} | ${STATUS[t.status]} | ${also} | ${t.tags.join(', ')} |`)
  }
  lines.push('')
}

lines.push('## Content beyond tools', '', '| Content | Path | Wave | Status | What it is |', '|---|---|---|---|---|')
const CSTATUS: Record<string, string> = { live: '✅ Live', beta: '🧪 Beta', 'in-development': '🛠 In development', planned: '📋 Planned' }
for (const c of CONTENT_TYPES) lines.push(`| **${c.name}** | \`${c.path}\` | ${c.wave} | ${CSTATUS[c.status]} | ${c.summary} |`)
lines.push('')
lines.push('### Walkthroughs', '', `${WALKTHROUGHS.filter((w) => w.status !== 'planned').length} of ${WALKTHROUGHS.length} built. Scenes live in \`src/walkthroughs/scenes\`; run \`npm run sync:walkthroughs\` after a release.`, '', '| # | Walkthrough | Category | Notation | Status |', '|---|---|---|---|---|')
WALKTHROUGHS.forEach((w, i) => lines.push(`| ${i + 1} | **${w.title}** <br>\`/walkthroughs/${w.slug}\` | ${CATEGORY_LABELS[w.category]} | ${w.notation} | ${CSTATUS[w.status]} |`))
lines.push('')
lines.push('### Cheat sheets', '', `${CHEATSHEETS.filter((c) => c.status === 'live').length} of ${CHEATSHEETS.length} built. Content lives in \`src/cheatsheets/sheets\`; run \`npm run sync:cheatsheets\` after a release.`, '', '| # | Cheat sheet | Area | Status |', '|---|---|---|---|')
CHEATSHEETS.forEach((c, i) => lines.push(`| ${i + 1} | **${c.title}** <br>\`/cheat-sheets/${c.slug}\` | ${AREA_LABELS[c.area]} | ${CSTATUS[c.status]} |`))
lines.push('')
lines.push('### Templates', '', `${TEMPLATES.filter((t) => t.status === 'live').length} of ${TEMPLATES.length} built. Content lives in \`templates/content\`; build with \`npm run templates:build\`, run \`npm run sync:templates\` after a release, then tick "QA checked" in the admin after testing in real Office.`, '', '| # | Template | Format | Category | Status |', '|---|---|---|---|---|')
TEMPLATES.forEach((t, i) => lines.push(`| ${i + 1} | **${t.title}** <br>\`/templates/${t.slug}\` | ${FORMAT_LABELS[t.format]} | ${TEMPLATE_CATEGORIES[t.category]} | ${CSTATUS[t.status]} |`))
lines.push('')
lines.push('### Setup guides', '', `${GUIDE_PLAN.filter((g) => g.status === 'live').length} of ${GUIDE_PLAN.length} planned so far are live. Content lives in \`src/seed/guides\`, diagrams in \`src/guides/scenes\`; run \`npm run sync:guides\` after a release. Lock-out-risk guides stay drafts until Chalks approves them.`, '', '| # | Guide | Wave | Type | Status |', '|---|---|---|---|---|')
GUIDE_PLAN.forEach((g, i) => lines.push(`| ${i + 1} | **${g.title}**${g.lockoutRisk ? ' 🔒' : ''} <br>\`/guides/${g.slug}\` | ${g.wave} | ${g.guideType} | ${CSTATUS[g.status]} |`))
lines.push('')
lines.push('### Site-wide work', '', '| Item | Status | What it is |', '|---|---|---|')
for (const w of SITE_WORK) lines.push(`| **${w.name}** | ${CSTATUS[w.status]} | ${w.summary} |`)
lines.push('')
lines.push('### Diagram Studio', '', '_The C4 & ArchiMate generator grows into a free, in-browser modelling app at /studio._', '', '| Step | Status | What |', '|---|---|---|')
for (const w of DIAGRAM_STUDIO) lines.push(`| **${w.name}** | ${CSTATUS[w.status]} | ${w.summary} |`)
lines.push('')
lines.push('### Future ideas (backlog only)', '')
for (const [n, d] of FUTURE_FEATURES) lines.push(`- 📋 **${n}**: ${d}`)
lines.push('')

lines.push('## How to ship a tool', '', 'Every tool follows [APP_PRINCIPLES.md](APP_PRINCIPLES.md) and its Definition of Done checklist.', '')
lines.push('1. Build `src/apps/<Name>.tsx` (client component, shared `.tool` styles) and register it in `src/apps/registry.tsx` + `src/apps/options.ts`.')
lines.push('2. In the admin, open the tool (already created from this roadmap), set **Component**, add features, how-to steps, guide and FAQs.')
lines.push('3. Change status to **Live** (or Beta). It then appears in listings, the sitemap, `llms.txt` and is auto-linked from articles.')
lines.push('4. Update the status here in `roadmap.ts` and run `npm run roadmap`.', '')

writeFileSync('ROADMAP.md', lines.join('\n'))
console.log(`ROADMAP.md written: ${TOOLS.length} tools`)
