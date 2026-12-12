/**
 * Diagram Studio end-to-end pass (launch readiness, item 5). Run against a running site:
 *   node scripts/smoke/studio-e2e.mjs --base=http://localhost:3001 [--shots=/tmp/studio-shots]
 *
 * For each notation (C4, ArchiMate, AWS, Azure) on desktop: start a blank project, place a shape, export Word,
 * PowerPoint, PNG, SVG, PDF and the project file (real downloads, checked by signature), reload and reopen.
 * On a tablet and a phone: start a template project, check nothing overflows sideways, reload and reopen.
 * Saving safeguards: an edit survives leaving the page straight away; a refused save shows "Not saved" with a
 * download button and recovers; an old project with no downloaded copy shows the backup reminder.
 * Exits 1 on any failure. Separate from run.mjs (the PR smoke test) because it takes a few minutes.
 */
import { mkdir, readFile } from 'node:fs/promises'
import { chromium, devices } from 'playwright'

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d
const BASE = arg('base', 'http://localhost:3000').replace(/\/$/, '')
const SHOTS = arg('shots', '')
let failed = 0
const ok = (m) => console.log(`  ✓ ${m}`)
const fail = (m) => { failed++; console.log(`  ✗ ${m}`) }

const SIG = {
  Word: Buffer.from('PK'), PowerPoint: Buffer.from('PK'), PNG: Buffer.from([0x89, 0x50, 0x4e, 0x47]), PDF: Buffer.from('%PDF'),
}
const browser = await chromium.launch()
if (SHOTS) await mkdir(SHOTS, { recursive: true })

async function newProject(page, notation, blank = true) {
  await page.goto(`${BASE}/studio?new=1`, { waitUntil: 'networkidle', timeout: 120_000 })
  if (!(await page.locator('.sd-tpl').count())) await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('tab', { name: notation, exact: true }).click()
  await page.locator(blank ? '.sd-tpl.blank' : '.sd-tpl:not(.blank)').first().click()
  await page.waitForSelector('.sd-canvas', { timeout: 30_000 })
}
const count = (page) => page.locator('.sd-canvas [data-el]').count()
async function placeShape(page) {
  const before = await count(page)
  // A reopened project opens on the Model tab.
  if (!(await page.locator('.sd-shape').count())) await page.getByRole('tab', { name: 'Shapes' }).click()
  await page.locator('.sd-shape').first().waitFor({ timeout: 20_000 })
  await page.locator('.sd-shape').first().click()
  const box = await page.locator('.sd-canvas').boundingBox()
  await page.mouse.click(box.x + box.width * (0.3 + Math.random() * 0.4), box.y + box.height * (0.3 + Math.random() * 0.4))
  await page.waitForTimeout(300)
  return (await count(page)) - before
}
async function exportAs(page, label) {
  await page.locator('summary', { hasText: 'Export' }).click()
  const item = label === 'Project file' ? page.getByRole('menuitem', { name: /^Project file/ }) : page.getByRole('menuitem', { name: label, exact: true })
  const dl = page.waitForEvent('download', { timeout: 90_000 })
  await item.click()
  const dialog = page.getByRole('dialog')
  if (label !== 'Project file' && (await dialog.count())) await dialog.getByRole('button', { name: new RegExp(`^Download ${label}`) }).click()
  const d = await dl
  const buf = await readFile(await d.path())
  const head = buf.subarray(0, 200).toString('utf8')
  const good = label === 'SVG' ? /<svg/.test(head) : label === 'Project file' ? head.trimStart().startsWith('{') && JSON.parse(buf.toString()).elements?.length > 0 : buf.length > 1000 && buf.subarray(0, SIG[label].length).equals(SIG[label])
  return good ? `${label} ${Math.round(buf.length / 1024)} KB` : (fail(`${label} export looks wrong: ${d.suggestedFilename()}, ${buf.length} bytes`), null)
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null)

// 1. Every notation, every export, reopen (desktop).
console.log('Desktop: each notation, every export, reopen')
for (const notation of ['C4 model', 'ArchiMate', 'AWS', 'Azure']) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await newProject(page, notation)
    const added = (await placeShape(page)) + (await placeShape(page))
    if (added < 2) { fail(`${notation}: placing two shapes added ${added}`); continue }
    const sizes = []
    for (const k of ['Word', 'PowerPoint', 'PNG', 'SVG', 'PDF', 'Project file']) sizes.push(await exportAs(page, k))
    await page.waitForTimeout(1200)
    const n = await count(page)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForSelector('.sd-canvas')
    const after = await count(page)
    await shot(page, `desktop-${notation.replace(/\W+/g, '-').toLowerCase()}`)
    after === n ? ok(`${notation}: ${n} shapes, exports ${sizes.filter(Boolean).join(', ')}; reopened with ${after}`) : fail(`${notation}: ${n} shapes before reload, ${after} after`)
    if (errors.length) fail(`${notation}: uncaught errors: ${errors.join(' | ').slice(0, 300)}`)
  } catch (e) { fail(`${notation}: ${e.message.split('\n')[0]}`) }
  await ctx.close()
}

// 2. Tablet and phone: a template project, no sideways scroll, reopen.
console.log('Tablet and phone')
for (const [label, device] of [['tablet', devices['iPad (gen 7)']], ['phone', devices['Pixel 7']]]) {
  const ctx = await browser.newContext({ ...device, acceptDownloads: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await newProject(page, 'C4 model', false)
    const n = await count(page)
    const ov = await overflow(page)
    await page.waitForTimeout(1200)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForSelector('.sd-canvas')
    const after = await count(page)
    await shot(page, `${label}-studio`)
    await page.goto(`${BASE}/studio/projects`, { waitUntil: 'networkidle' })
    const ovLib = await overflow(page)
    await shot(page, `${label}-library`)
    n > 0 && after === n ? ok(`${label}: template with ${n} shapes reopened with ${after}`) : fail(`${label}: ${n} shapes, ${after} after reload`)
    ov <= 1 && ovLib <= 1 ? ok(`${label}: no sideways scroll (studio ${ov}px, library ${ovLib}px)`) : fail(`${label}: sideways scroll: studio ${ov}px, library ${ovLib}px`)
    if (errors.length) fail(`${label}: uncaught errors: ${errors.join(' | ').slice(0, 300)}`)
  } catch (e) { fail(`${label}: ${e.message.split('\n')[0]}`) }
  await ctx.close()
}

// 3. Saving safeguards.
console.log('Saving safeguards')
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true })
  const page = await ctx.newPage()
  try {
    // a. An edit made just before leaving is kept (flushed on pagehide, inside the 600 ms autosave delay).
    await newProject(page, 'C4 model')
    await placeShape(page)
    await page.waitForTimeout(1200)
    const id = new URL(page.url()).searchParams.get('project')
    await placeShape(page)
    const n = await count(page)
    await page.goto(`${BASE}/studio/projects`, { waitUntil: 'networkidle' })
    await page.goto(`${BASE}/studio?project=${id}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.sd-canvas')
    ;(await count(page)) === n ? ok(`an edit made just before leaving the page was kept (${n} shapes)`) : fail(`an edit made just before leaving was lost: ${n} before, ${await count(page)} after`)

    // b. A refused save says so, offers the download, and recovers.
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      window.__restorePut = () => { IDBObjectStore.prototype.put = put }
      IDBObjectStore.prototype.put = function (...a) { if (this.name === 'projects') throw new DOMException('full', 'QuotaExceededError'); return put.apply(this, a) }
    })
    await placeShape(page)
    await page.waitForTimeout(1200)
    const banner = page.locator('.sd-save-error')
    const status = (await page.locator('.sd-status').textContent())?.trim()
    ;(await banner.count()) && /out of storage space/.test(await banner.textContent()) && status === 'Not saved'
      ? ok('a refused save shows "Not saved" and the out-of-space message')
      : fail(`a refused save wasn't reported (status "${status}", banner ${await banner.count()})`)
    await shot(page, 'safeguard-save-error')
    const dl = page.waitForEvent('download')
    await banner.getByRole('button', { name: 'Download project file' }).click()
    ;(await dl).suggestedFilename().endsWith('.json') ? ok('the banner downloads the project file') : fail('the banner download failed')
    await page.evaluate(() => window.__restorePut())
    await banner.getByRole('button', { name: 'Try saving again' }).click()
    await page.waitForTimeout(800)
    !(await page.locator('.sd-save-error').count()) && (await page.locator('.sd-status').textContent())?.trim() === 'Saved'
      ? ok('"Try saving again" saves and clears the banner')
      : fail('"Try saving again" did not recover')

    // c. Backup reminder: an older project with a few shapes and no downloaded copy.
    const old = await page.evaluate(async (pid) => {
      const req = indexedDB.open('th-studio')
      const d = await new Promise((r) => { req.onsuccess = () => r(req.result) })
      const get = (s, k) => new Promise((r) => { const q = d.transaction(s).objectStore(s).get(k); q.onsuccess = () => r(q.result) })
      const p = await get('projects', pid)
      const copy = { ...p, id: `e2e-old-${Date.now()}`, name: 'Old project', createdAt: new Date(Date.now() - 30 * 864e5).toISOString() }
      while (copy.elements.length < 6) copy.elements = [...copy.elements, { ...copy.elements[0], id: `x${copy.elements.length}` }]
      await new Promise((r) => { const t = d.transaction('projects', 'readwrite'); t.objectStore('projects').put(copy); t.oncomplete = r })
      return copy.id
    }, id)
    await page.goto(`${BASE}/studio?project=${old}`, { waitUntil: 'networkidle' })
    const reminder = page.getByRole('status').filter({ hasText: 'only kept in this browser' })
    await reminder.waitFor({ timeout: 10_000 }).catch(() => {})
    if (await reminder.count()) {
      ok('an old project with no downloaded copy shows the backup reminder')
      await shot(page, 'safeguard-backup-reminder')
      const dl2 = page.waitForEvent('download')
      await reminder.getByRole('button', { name: 'Download a copy' }).click()
      await dl2
      await page.reload({ waitUntil: 'networkidle' })
      await page.waitForSelector('.sd-canvas')
      ;(await page.getByRole('status').filter({ hasText: 'only kept in this browser' }).count()) ? fail('the reminder came back after downloading a copy') : ok('downloading a copy clears the reminder')
    } else fail('no backup reminder on an old project with no downloaded copy')
  } catch (e) { fail(`safeguards: ${e.message.split('\n')[0]}`) }
  await ctx.close()
}

await browser.close()
console.log(failed ? `\n${failed} failed` : '\nAll passed')
process.exit(failed ? 1 : 0)
