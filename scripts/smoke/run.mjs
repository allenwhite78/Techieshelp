/**
 * Browser smoke test and accessibility check (CIO review 1, C.1.3). Runs in the SEO guard job on pull
 * requests against the built, seeded site, and locally:  node scripts/smoke/run.mjs --base http://localhost:3000
 *
 * 1. Pages: home, a tool, a guide and the Diagram Studio landing page load with status 200, show their
 *    heading, and throw no uncaught errors.
 * 2. Accessibility: axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on the same pages. Critical and serious issues
 *    fail the run (the baseline was clean on 11 Dec 2026); moderate and minor ones are listed.
 * 3. Diagram Studio: start a blank C4 project, place a shape, export PNG and Word (real downloads, checked for
 *    size and file signature), reload, and check the project is still in the library.
 */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'

const require = createRequire(import.meta.url)
const AXE = require.resolve('axe-core/axe.min.js')
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d }
const BASE = arg('base', 'http://localhost:3000').replace(/\/$/, '')
const PAGES = [
  { path: '/', heading: /./ },
  { path: '/apps/cidr-subnet-planner', heading: /subnet/i },
  { path: '/guides/azure-arc-servers', heading: /arc/i },
  { path: '/diagram-studio', heading: /diagram/i },
  { path: '/studio/it-calendar', heading: /IT Calendar/ },
  { path: '/apps/it-deadline-calendar', heading: /calendar/i },
  { path: '/studios', heading: /Studios/ },
  { path: '/this-month-in-it', heading: /This month in IT/ },
  { path: '/end-of-support', heading: /End of support/ },
  { path: '/end-of-support/windows-server', heading: /Windows Server end of support/ },
  { path: '/studio/cloud-costs', heading: /Cloud Cost Explorer/ },
  { path: '/embed/it-calendar?category=windows-server&kinds=ends,arrives&n=6&theme=light', heading: /Upcoming dates: Windows Server/ },
]

const failures = []
const fail = (m) => { failures.push(m); console.log(`  ✗ ${m}`) }
const ok = (m) => console.log(`  ✓ ${m}`)

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
// Accept nothing optional: the consent banner stays out of the way and no third-party scripts load.
await ctx.addInitScript(() => { try { localStorage.setItem('th-consent', JSON.stringify({ analytics: false, ads: false, v: 1 })) } catch {} })

console.log('Pages and accessibility')
for (const pg of PAGES) {
  let page = await ctx.newPage()
  let errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let res = await page.goto(BASE + pg.path, { waitUntil: 'networkidle', timeout: 120_000 }).catch((e) => fail(`${pg.path}: ${e.message}`))
  if (!res) { await page.close(); continue }
  // React hydration error #418 has appeared now and then on the studio pages in CI only (never reproduced locally in
  // 25 loads and 3 full runs, 15 Dec). Load the page once more in a fresh tab: if it happens again it's a real bug
  // and fails; if not, it's reported as a warning so it stays visible without blocking unrelated PRs.
  if (errors.length && errors.every((m) => /Minified React error #418/.test(m))) {
    const first = errors.join(' | ').slice(0, 200)
    await page.close()
    page = await ctx.newPage()
    errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    res = await page.goto(BASE + pg.path, { waitUntil: 'networkidle', timeout: 120_000 }).catch((e) => fail(`${pg.path}: ${e.message}`))
    if (!res) { await page.close(); continue }
    if (!errors.length) console.log(`  ! ${pg.path}: hydration error #418 on the first load only (passed on a fresh load): ${first}`)
  }
  if (res.status() !== 200) fail(`${pg.path}: status ${res.status()}`)
  const h1 = (await page.locator('h1').first().textContent().catch(() => '')) ?? ''
  if (!pg.heading.test(h1)) fail(`${pg.path}: heading "${h1.trim()}" doesn't match ${pg.heading}`)
  if (errors.length) fail(`${pg.path}: uncaught errors: ${errors.join(' | ').slice(0, 300)}`)
  await page.addScriptTag({ path: AXE })
  const result = await page.evaluate(async () => {
    // eslint-disable-next-line no-undef
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, target: v.nodes[0]?.target?.join(' ') }))
  })
  const bad = result.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  const minor = result.filter((v) => !bad.includes(v))
  for (const v of bad) fail(`${pg.path}: axe ${v.impact} ${v.id} ×${v.n} (${v.help}) e.g. ${v.target}`)
  for (const v of minor) console.log(`  ! ${pg.path}: axe ${v.impact} ${v.id} ×${v.n} (${v.help}) e.g. ${v.target}`)
  if (!bad.length) ok(`${pg.path}: ${res.status()}, "${h1.trim().slice(0, 50)}", axe: 0 critical or serious, ${minor.length} minor`)
  await page.close()
}

console.log('Diagram Studio')
try {
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${BASE}/studio`, { waitUntil: 'networkidle', timeout: 120_000 })
  // A first visit opens the new-project picker; otherwise open it.
  if (!(await page.locator('.sd-tpl.blank').count())) await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('tab', { name: /^C4/ }).first().click()
  await page.locator('.sd-tpl.blank').first().click()
  await page.waitForSelector('.sd-canvas', { timeout: 30_000 })
  const name = `Smoke test ${Date.now()}`
  await page.getByLabel('Project name').fill(name)
  await page.locator('.sd-shape').first().click()
  const box = await page.locator('.sd-canvas').boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await page.waitForTimeout(500)
  const shapes = await page.locator('.sd-canvas [data-el]').count().catch(() => 0)
  shapes > 0 ? ok(`placed a shape (${shapes} on the canvas)`) : fail('placing a shape added nothing to the canvas')

  const exportAs = async (label, sig) => {
    await page.locator('summary', { hasText: 'Export' }).click()
    await page.getByRole('menuitem', { name: label, exact: true }).click()
    const dialog = page.getByRole('dialog')
    const dl = page.waitForEvent('download', { timeout: 60_000 })
    if (await dialog.count()) await dialog.getByRole('button', { name: new RegExp(`^Download ${label}`) }).click()
    const d = await dl
    const buf = await readFile(await d.path())
    const good = buf.length > 1000 && buf.subarray(0, sig.length).equals(sig)
    good ? ok(`exported ${label}: ${d.suggestedFilename()} (${buf.length} bytes)`) : fail(`${label} export looks wrong: ${d.suggestedFilename()}, ${buf.length} bytes`)
  }
  await exportAs('PNG', Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  await exportAs('Word', Buffer.from('PK'))

  await page.waitForTimeout(1500) // autosave
  await page.goto(`${BASE}/studio/projects`, { waitUntil: 'networkidle' })
  ;(await page.getByText(name).count()) ? ok('the project is in the library after a reload') : fail('the project was not in the library after a reload')
  if (errors.length) fail(`studio: uncaught errors: ${errors.join(' | ').slice(0, 300)}`)
  await page.close()
} catch (e) {
  fail(`studio: ${e.message.split('\n')[0]}`)
}

await browser.close()
if (failures.length) {
  console.log(`\n${failures.length} problem(s).`)
  process.exit(1)
}
console.log('\nAll smoke checks passed.')
