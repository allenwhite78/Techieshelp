// Fetches real Microsoft source data for fixture-based tests. Runs in GitHub Actions only (the droplet never
// fetches). Polite: one request at a time, a pause between requests, the bot's User-Agent, a few dozen requests.
// Output: a folder of raw files plus index.json, uploaded as a workflow artifact and trimmed by hand into
// scripts/patch-tuesday/fixtures/.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const OUT = process.argv[2] || 'pt-capture'
const UA = 'techieshelp.com patch-tuesday bot (+https://techieshelp.com/patch-tuesday/about)'
const index = []
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url, file, accept = 'text/html') {
  await sleep(1500)
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept }, redirect: 'follow' })
    const body = await res.text()
    await writeFile(join(OUT, file), body)
    index.push({ url, file, status: res.status, finalUrl: res.url, bytes: body.length, etag: res.headers.get('etag'), lastModified: res.headers.get('last-modified') })
    console.log(res.status, body.length, url)
    return res.ok ? body : null
  } catch (e) {
    index.push({ url, file, error: String(e) })
    console.log('ERR', url, e)
    return null
  }
}

await mkdir(OUT, { recursive: true })

// 1. MSRC CVRF list and the last seven monthly documents, plus any non-monthly document in that window.
const listRaw = await get('https://api.msrc.microsoft.com/cvrf/v3.0/updates', 'cvrf-updates.json', 'application/json')
const list = listRaw ? JSON.parse(listRaw).value : []
const recent = list
  .filter((d) => new Date(d.InitialReleaseDate) >= new Date('2026-05-01'))
  .sort((a, b) => a.InitialReleaseDate.localeCompare(b.InitialReleaseDate))
const docs = []
for (const d of recent) {
  const body = await get(d.CvrfUrl, `cvrf-${d.ID}.json`, 'application/json')
  if (body) docs.push({ id: d.ID, title: d.DocumentTitle, doc: JSON.parse(body) })
}
// Also one older out-of-band / "Early" document if the list has one, for the normaliser tests.
// The only non-monthly Microsoft document in the list is 2017-May-B ("May 8 2017 Security Updates", out-of-band).
const early = list.filter((d) => d.ID === '2017-May-B' || /early|out-of-band|oob/i.test(d.DocumentTitle ?? '')).slice(-1)
for (const d of early) if (!docs.some((x) => x.id === d.ID)) await get(d.CvrfUrl, `cvrf-${d.ID}.json`, 'application/json')

// 2. CISA KEV.
await get('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json', 'kev.json', 'application/json')

// 3. Update history pages (KB → build → date).
const history = {
  'win11-24h2': 'https://support.microsoft.com/en-us/help/5045988',
  'win11-25h2': 'https://support.microsoft.com/en-us/help/5065323',
  'win10-22h2': 'https://support.microsoft.com/en-us/help/5018682',
  'server-2025': 'https://support.microsoft.com/help/5047442',
  'server-2022': 'https://support.microsoft.com/en-us/help/5005454',
  'server-2019': 'https://support.microsoft.com/en-us/help/4464619',
}
for (const [k, u] of Object.entries(history)) await get(u, `history-${k}.html`)

// 4. Release health status pages.
const health = ['status-windows-11-24h2', 'status-windows-11-25h2', 'status-windows-server-2025', 'status-windows-server-2022', 'status-windows-10-22h2', 'windows-message-center']
for (const h of health) await get(`https://learn.microsoft.com/en-us/windows/release-health/${h}`, `health-${h}.html`)
await get('https://learn.microsoft.com/en-us/windows/release-health/windows11-release-information', 'lifecycle-windows11.html')

// 5. KB articles from the latest monthly document: one per Windows family, plus Exchange/SharePoint if present.
const latest = docs.filter((d) => /security updates/i.test(d.title ?? '')).at(-1)?.doc
if (latest) {
  const products = Object.fromEntries(flatProducts(latest.ProductTree).map((p) => [p.ProductID, p.Value]))
  const wanted = [/Windows 11 Version 24H2 for x64/i, /Windows Server 2025$/i, /Windows Server 2022$/i, /Windows 10 Version 22H2 for x64/i, /Exchange Server/i, /SharePoint Server Subscription/i]
  const seen = new Set()
  for (const re of wanted) {
    for (const v of latest.Vulnerability ?? []) {
      const r = (v.Remediations ?? []).find((r) => r.URL && /support\.microsoft\.com/.test(r.URL) && (r.ProductID ?? []).some((id) => re.test(products[id] ?? '')))
      if (r && !seen.has(r.URL)) {
        seen.add(r.URL)
        await get(r.URL, `kb-${String(r.Description?.Value ?? seen.size).replace(/\W+/g, '')}.html`)
        break
      }
    }
  }
}

await writeFile(join(OUT, 'index.json'), JSON.stringify({ capturedAt: new Date().toISOString(), files: index }, null, 2))

function flatProducts(tree) {
  const out = [...(tree?.FullProductName ?? [])]
  const walk = (b) => { for (const x of b ?? []) { out.push(...(x.Items ?? []).map((i) => ({ ProductID: i.ProductID, Value: i.Value }))); walk(x.Branch) } }
  walk(tree?.Branch)
  return out
}
