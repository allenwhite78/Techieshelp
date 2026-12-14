/**
 * IT Calendar end-to-end pass (handoff §9, launch readiness). Run against a running site:
 *   node scripts/smoke/itcal-e2e.mjs --base=http://localhost:3001 [--shots=/tmp/itcal-shots]
 *
 * Desktop: the landing page's sample link builds the Contoso stack; list, month and timeline views; the risk
 * summary; zoom; a saved view; the stack's .ics download (checked by content); the settings file; reload and the
 * stack is still there; a public category feed parses; "Clear all data" empties it.
 * Phone: the landing page, the horizon list and the risk summary don't overflow sideways.
 * Privacy: every request the page makes is recorded, and none may carry the stack's name, product ids or the saved
 * view's name in its URL or body (the reader's data stays in the browser). Exits 1 on any failure.
 */
import { mkdir, readFile } from 'node:fs/promises'
import { chromium, devices } from 'playwright'

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d
const BASE = arg('base', 'http://localhost:3000').replace(/\/$/, '')
const SHOTS = arg('shots', '')
let failed = 0
const ok = (m) => console.log(`  ✓ ${m}`)
const fail = (m) => { failed++; console.log(`  ✗ ${m}`) }
const check = (cond, m) => (cond ? ok(m) : fail(m))
if (SHOTS) await mkdir(SHOTS, { recursive: true })

const browser = await chromium.launch()
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1400, height: 900 } })
const page = await ctx.newPage()
const requests = []
page.on('request', (r) => requests.push({ url: r.url(), method: r.method(), body: r.postData() ?? '' }))
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))

console.log('Desktop')
await page.goto(`${BASE}/apps/it-deadline-calendar`, { waitUntil: 'domcontentloaded', timeout: 120_000 })
check(await page.getByRole('link', { name: /Open the IT Calendar studio/ }).count() > 0, 'landing page has the "Open the studio" hero')
check(await page.locator('#feeds li').count() > 3, 'landing page lists the public feeds')
await page.getByRole('link', { name: 'Try it with a sample stack' }).click()
await page.waitForSelector('.ic-risk', { timeout: 60_000 })
check(/Contoso sample stack/.test(await page.locator('.ic-stack-pick select').innerText()), 'sample link builds the Contoso stack')
check(!page.url().includes('sample='), 'sample parameter removed from the address')
check(await page.locator('.ic-risk-card').count() === 3, 'risk summary shows three horizons')
check(await page.locator('.ic-row').count() > 5, 'list view shows dates')
await page.getByRole('tab', { name: 'Month' }).click()
check(await page.locator('.ic-month').waitFor({ timeout: 10_000 }).then(() => true, () => false), 'month view opens')
await page.getByRole('tab', { name: 'Timeline' }).click()
await page.waitForSelector('.ic-timeline canvas', { timeout: 20_000 })
const canvas = page.locator('.ic-timeline canvas')
const box = await canvas.boundingBox()
check(box && box.height > 100, `timeline drawn (${Math.round(box?.height ?? 0)}px tall)`)
await page.getByRole('button', { name: '10 years' }).click()
await page.getByRole('button', { name: 'Zoom in' }).click()
await canvas.focus()
await page.keyboard.press('ArrowRight')
await page.locator('.ic-tl-table summary').click()
check(await page.locator('.ic-tl-table tbody tr').count() > 3, 'timeline table gives the same rows as text')
if (SHOTS) await page.screenshot({ path: `${SHOTS}/timeline.png` })
// Click a row's milestone area to open the detail panel.
await canvas.click({ position: { x: Math.round(box.width * 0.6), y: 30 + 17 } })
await page.waitForTimeout(300)
ok(`detail panel after a timeline click: ${await page.locator('.ic-detail').count() ? 'opened' : 'not on a milestone (fine)'}`)

// Release 2 (K4a): your own date, notes and status, table, heat strip, product view, share link.
const ownName = 'Northwind support contract'
const ownNote = 'Renewal quote from Litware'
await page.locator('.ic-bar').getByRole('button', { name: /^Your own dates/ }).click()
const ownForm = page.locator('.ic-own-form')
await ownForm.getByLabel('Name').fill(ownName)
await ownForm.getByLabel('Date', { exact: true }).fill('2027-03-31')
await ownForm.getByLabel('Notes').fill(ownNote)
await page.getByRole('button', { name: 'Add date' }).click()
check(await page.locator('.ic-bar').getByRole('button', { name: 'Your own dates (1)' }).waitFor({ timeout: 5000 }).then(() => true, () => false), 'own date added')
await page.getByRole('button', { name: 'Close your own dates' }).click()
await page.getByRole('tab', { name: 'List' }).click()
await page.getByRole('button', { name: new RegExp(ownName) }).first().click()
check(await page.locator('.ic-detail h2').innerText().then((t) => t.includes(ownName)), 'own date shows in the list and opens')
await page.getByRole('button', { name: 'Close details' }).click()
// Notes and status on a stack item.
await page.locator('.ic-row.mine button').first().click()
const noteBox = page.locator('.ic-note')
await noteBox.getByLabel('Status').selectOption('in-progress')
await noteBox.getByLabel('Owner').fill('Sam')
await noteBox.getByLabel('Notes').fill('Litware quote pending')
await noteBox.getByLabel('Owner').focus()
await page.waitForTimeout(200)
check(await page.locator('.ic-row.mine .ic-status-badge').count() >= 1, 'status shows on the list row')
await page.getByRole('button', { name: 'Every version on one timeline' }).click()
check(await page.locator('.ic-product canvas').count() === 1, 'product view shows every version on a timeline')
await page.getByRole('button', { name: 'Close product view' }).click()
await page.getByRole('button', { name: 'Close details' }).click()
// Table view, sorting.
await page.getByRole('tab', { name: 'Table' }).click()
await page.locator('.ic-table').waitFor({ timeout: 10_000 })
await page.getByRole('button', { name: /^Your status/ }).click()
await page.getByRole('button', { name: /^Your status/ }).click()
check(await page.locator('.ic-table th[aria-sort="descending"]').count() === 1, 'table sorts by a column')
check(await page.locator('.ic-table tbody tr').first().innerText().then((t) => t.includes('In progress')), 'table shows your status first when sorted')
// Heat strip.
await page.getByRole('tab', { name: 'List' }).click()
const cell = page.locator('.ic-heat-cell').first()
check(await cell.count() === 1, 'heat strip shows busy months')
await cell.click()
await page.locator('.ic-month').waitFor({ timeout: 10_000 }).catch(() => undefined)
check(await page.locator('.ic-month').count() === 1, 'a heat strip square opens that month, filtered')
await page.getByRole('button', { name: 'Clear filters' }).click()
check(await page.locator('.ic-countdown').count() >= 1, 'countdown cards show the next deadlines')
// Share link: copies (or shows) a link with the view only.
await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined)
await page.locator('.ic-more:not(.ic-export) summary').click()
await page.getByRole('button', { name: 'Copy a link to this view' }).click()
const statusText = await page.locator('.ic-status').innerText()
const shared = await page.evaluate(() => navigator.clipboard.readText()).catch(() => statusText)
check(/#v=/.test(shared) && !shared.includes('Contoso') && !shared.includes('Northwind'), 'share link carries the view only')
await page.getByRole('tab', { name: 'List' }).click()

// Saved view.
await page.getByRole('button', { name: /^Saved views/ }).click()
const viewName = 'Fabrikam renewals view'
await page.locator('.ic-panel input[type="text"], .ic-panel input:not([type])').first().fill(viewName)
await page.getByRole('button', { name: /Save (this )?view/ }).click()
await page.waitForTimeout(300)
check(/Saved views \(1\)/.test(await page.getByRole('button', { name: /^Saved views/ }).innerText()), 'view saved')

// .ics download.
await page.locator('.ic-more:not(.ic-export) summary').click()
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Add my stack to my calendar/ }).click()])
const ics = await readFile(await dl.path(), 'utf8')
const vevents = (ics.match(/BEGIN:VEVENT/g) ?? []).length
check(ics.startsWith('BEGIN:VCALENDAR') && vevents > 5 && ics.includes('BEGIN:VALARM'), `stack .ics has ${vevents} events with reminders`)

// Exports (K4b): each downloads (or opens, for PDF) and has the right signature.
for (const [label, ext, sig] of [
  ['Excel workbook', 'xlsx', (b) => b[0] === 0x50 && b[1] === 0x4b],
  ['Word report', 'docx', (b) => b[0] === 0x50 && b[1] === 0x4b],
  ['PowerPoint briefing', 'pptx', (b) => b[0] === 0x50 && b[1] === 0x4b],
  ['CSV', 'csv', (b) => b.toString('utf8').includes('Date,Date shown,Precision')],
  ['Timeline picture (PNG)', 'png', (b) => b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47],
  ['JSON', 'json', (b) => JSON.parse(b.toString('utf8')).schema === 1],
]) {
  await page.locator('.ic-export summary').click()
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.getByRole('menuitem', { name: new RegExp(label.replace(/[()]/g, '.')) }).click()])
  const buf = await readFile(await d.path())
  check(d.suggestedFilename().endsWith(`.${ext}`) && sig(buf) && buf.length > 200, `${label} export (${Math.round(buf.length / 1024)} KB)`)
  if (SHOTS) await (await import('node:fs/promises')).writeFile(`${SHOTS}/${d.suggestedFilename()}`, buf)
}
{
  await page.locator('.ic-export summary').click()
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('menuitem', { name: /PDF report/ }).click()])
  await popup.waitForLoadState()
  check(await popup.locator('h1').innerText().then((t) => /IT lifecycle report/.test(t)), 'PDF report opens ready to print')
  if (SHOTS) await popup.pdf({ path: `${SHOTS}/report.pdf`, format: 'A4' })
  await popup.close()
}

// Settings file.
await page.locator('.ic-more:not(.ic-export) summary').click()
const [dl2] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download settings' }).click()])
const settings = JSON.parse(await readFile(await dl2.path(), 'utf8'))
check(settings.stacks?.length === 1 && settings.views?.length === 1 && settings.custom?.length === 1 && settings.notes?.length >= 1, 'settings file has the stack, view, own date and notes')

// Reload.
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.ic-risk', { timeout: 60_000 })
check(/Contoso sample stack/.test(await page.locator('.ic-stack-pick select').innerText()), 'stack still there after reload')

// Public feed.
const feed = await page.request.get(`${BASE}/data/it-calendar/feeds/patch-tuesday.ics`)
const feedText = await feed.text()
check(feed.ok() && feed.headers()['content-type']?.startsWith('text/calendar') && feedText.includes('BEGIN:VEVENT'), 'Patch Tuesday feed is a calendar')
const missing = await page.request.get(`${BASE}/data/it-calendar/feeds/nope.ics`)
check(missing.status() === 404, 'unknown feed is a 404')

// Privacy: nothing the reader made leaves the browser.
const stackProducts = settings.stacks[0].items.map((i) => i.product)
const secrets = ['Contoso sample stack', viewName, ownName, ownNote, 'Litware quote pending', ...stackProducts.filter((p) => p.length > 6)]
const leaks = requests.filter((r) => !r.url.endsWith('/data/it-calendar/events.json')).filter((r) => secrets.some((s) => r.url.includes(encodeURIComponent(s)) || r.url.includes(s) || r.body.includes(s)))
check(!leaks.length, `no request carries the stack, its products or the view name (${requests.length} requests checked)`)
for (const l of leaks.slice(0, 5)) console.log(`      leak: ${l.method} ${l.url.slice(0, 120)}`)
const offsite = requests.filter((r) => !r.url.startsWith(BASE) && !r.url.startsWith('data:') && !r.url.startsWith('blob:'))
check(!offsite.length, `no off-site requests${offsite.length ? `: ${offsite.slice(0, 3).map((r) => r.url).join(', ')}` : ''}`)

// Clear all data.
page.once('dialog', (d) => d.accept())
await page.locator('.ic-more:not(.ic-export) summary').click()
await page.getByRole('button', { name: 'Settings', exact: true }).click()
await page.getByRole('button', { name: /Clear all data|Delete all/ }).click()
await page.waitForTimeout(500)
check(await page.locator('.ic-welcome').count() === 1, '"Clear all data" empties the studio')
check(!errors.length, `no page errors${errors.length ? `: ${errors[0]}` : ''}`)

console.log('Phone')
const phone = await browser.newContext({ ...devices['Pixel 7'] })
const p2 = await phone.newPage()
const overflow = () => p2.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
await p2.goto(`${BASE}/apps/it-deadline-calendar`, { waitUntil: 'domcontentloaded', timeout: 120_000 })
check(await overflow() <= 1, 'landing page fits a phone')
await p2.goto(`${BASE}/studio/it-calendar?sample=1`, { waitUntil: 'domcontentloaded' })
await p2.waitForSelector('.ic-risk', { timeout: 60_000 })
check(await overflow() <= 1, 'studio list and risk summary fit a phone')
if (SHOTS) await p2.screenshot({ path: `${SHOTS}/phone.png`, fullPage: false })

await browser.close()
console.log(failed ? `\n${failed} check(s) failed` : '\nAll IT Calendar checks passed')
process.exit(failed ? 1 : 0)
