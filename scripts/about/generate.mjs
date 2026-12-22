/**
 * Release history for the "About this tool" panel (claude/build-handoff-tool-about-panel.md §1), from git:
 *   released  the day the component's file was added;
 *   changes   the last three visible changes to its own files (titles.mjs decides what's visible);
 *   tested    with --tested YYYY-MM-DD, for tools that have a test file. Only the image workflow passes it, straight
 *             after the tests have passed; without it the panel hides the row.
 * Writes src/apps/about/about.generated.json. Needs the full history: `git fetch --unshallow`, or fetch-depth: 0 in CI.
 *
 *   node scripts/about/generate.mjs [--tested 2026-12-22]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { plainTitle } from './titles.mjs'

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 })
const i = process.argv.indexOf('--tested')
const tested = i > 0 ? process.argv[i + 1] : undefined
if (tested && !/^\d{4}-\d{2}-\d{2}$/.test(tested)) throw new Error('--tested needs a date: YYYY-MM-DD')
if (git('rev-parse', '--is-shallow-repository').trim() === 'true') throw new Error('The history is shallow: fetch all of it first (fetch-depth: 0).')

/** Studios and tools whose code lives in a folder of its own. */
const EXTRA = {
  'it-deadline-calendar': ['src/itcal/'],
}
const STUDIOS = { 'studio:diagram': ['src/studio/'], 'studio:it-calendar': ['src/itcal/'], 'studio:cloud-costs': ['src/cost/'], 'studio:documents': ['src/docstudio/'], 'studio:patch-tuesday': ['src/patch-tuesday/'] }
const SHARED = ['src/studio/platform/']

const commits = git('log', '--first-parent', '--reverse', '--format=\x01%as\t%s', '--name-status', '--', 'src/apps', 'src/studio', 'src/itcal', 'src/cost', 'src/docstudio', 'src/patch-tuesday')
  .split('\x01').slice(1).map((c) => {
    const [head, ...files] = c.trim().split('\n')
    const [date, ...title] = head.split('\t')
    return { date, title: title.join('\t'), files: files.filter(Boolean).map((l) => { const p = l.split('\t'); return { added: p[0][0] === 'A' || p[0][0] === 'R', path: p[p.length - 1] } }) }
  })
/** A change named after a studio belongs to that studio, even when it also touched a file it shares with a tool. */
const NAMED = [[/^document studio/i, ['studio:documents']], [/^diagram studio/i, ['studio:diagram']], [/^cloud cost explorer/i, ['studio:cloud-costs']], [/^it calendar|^end-of-support pages/i, ['studio:it-calendar', 'it-deadline-calendar']]]
const belongs = (key, title) => { const n = NAMED.find(([re]) => re.test(title)); return !n || n[1].includes(key) }
const isTest = (p) => /\.test\.tsx?$/.test(p)

function history(key, own) {
  let released
  const changes = []
  for (const c of commits) {
    const mine = c.files.filter((f) => own(f.path) && !isTest(f.path) && !SHARED.some((s) => f.path.startsWith(s)))
    if (!mine.length) continue
    if (!released) { released = c.date; continue } // the change that added it is "Released", not a change
    const text = belongs(key, c.title) ? plainTitle(c.title) : null
    if (text) changes.push({ date: c.date, text })
  }
  return released ? { released, changes: changes.reverse().filter((c, k, all) => all.findIndex((x) => x.text === c.text) === k).slice(0, 3) } : undefined
}

const out = {}
const registry = readFileSync('src/apps/registry.tsx', 'utf8')
for (const [, key, file] of registry.matchAll(/'([a-z0-9-]+)':\s*dynamic\(\(\) => import\('\.\/([A-Za-z0-9]+)'\)/g)) {
  const re = new RegExp(`^src/apps/${file}\\.[A-Za-z.]*tsx?$`)
  const h = history(key, (p) => re.test(p) || (EXTRA[key] ?? []).some((d) => p.startsWith(d)))
  if (!h) continue
  const hasTests = existsSync(`src/apps/${file}.logic.test.ts`) || existsSync(`src/apps/${file}.test.ts`) || existsSync(`src/apps/${file}.data.test.ts`)
  out[key] = { file: `src/apps/${file}.tsx`, ...h, ...(tested && hasTests ? { tested } : {}) }
}
for (const [key, dirs] of Object.entries(STUDIOS)) {
  const h = history(key, (p) => dirs.some((d) => p.startsWith(d)))
  if (h) out[key] = { file: dirs[0].replace(/\/$/, ''), ...h, ...(tested ? { tested } : {}) }
}
writeFileSync('src/apps/about/about.generated.json', JSON.stringify(out, null, 1) + '\n')
console.log(`About panel: ${Object.keys(out).length} histories${tested ? `, tests passed ${tested}` : ''}`)
