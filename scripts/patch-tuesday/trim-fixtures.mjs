// Trims a raw capture (capture-fixtures.mjs) into small committed fixtures under scripts/patch-tuesday/fixtures/.
// CVRF documents are 5–30 MB, so each keeps a representative subset of vulnerabilities (every exploited,
// disclosed, critical or customer-action CVE, plus a spread across products) and only the products they
// reference. HTML pages lose <script>, <style>, <svg> and comments; their structure is kept intact.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const [IN = 'pt-capture', OUT = 'scripts/patch-tuesday/fixtures'] = process.argv.slice(2)
await mkdir(join(OUT, 'cvrf'), { recursive: true })
await mkdir(join(OUT, 'html'), { recursive: true })

const files = await readdir(IN)
const probe = { docs: {}, threatTypes: {}, remediationTypes: {}, noteTypes: {}, noteTitles: {}, scoreKeys: {}, sample: null }

for (const f of files.filter((f) => f.startsWith('cvrf-') && f !== 'cvrf-updates.json')) {
  const doc = JSON.parse(await readFile(join(IN, f), 'utf8'))
  const vulns = doc.Vulnerability ?? []
  for (const v of vulns) {
    for (const t of v.Threats ?? []) probe.threatTypes[t.Type] = (probe.threatTypes[t.Type] ?? 0) + 1
    for (const r of v.Remediations ?? []) probe.remediationTypes[r.Type] = (probe.remediationTypes[r.Type] ?? 0) + 1
    for (const n of v.Notes ?? []) {
      probe.noteTypes[n.Type] = (probe.noteTypes[n.Type] ?? 0) + 1
      probe.noteTitles[n.Title] = (probe.noteTitles[n.Title] ?? 0) + 1
    }
    for (const s of v.CVSSScoreSets ?? []) for (const k of Object.keys(s)) probe.scoreKeys[k] = 1
  }
  const text = (v) => JSON.stringify(v.Threats ?? []) + JSON.stringify(v.Notes ?? [])
  const keep = new Set()
  vulns.forEach((v, i) => {
    const t = text(v)
    if (/Exploited:Yes|Publicly Disclosed:Yes/.test(t) || /Critical/.test(t) || /Customer Action Required/i.test(JSON.stringify(v))) keep.add(i)
  })
  // Spread: every 25th vulnerability so families like Edge, Azure, .NET, Office, SQL appear.
  vulns.forEach((_, i) => { if (i % 25 === 0) keep.add(i) })
  const kept = vulns.filter((_, i) => keep.has(i)).slice(0, 120)
  const ids = new Set(kept.flatMap((v) => [...(v.ProductStatuses ?? []).flatMap((s) => s.ProductID ?? []), ...(v.Remediations ?? []).flatMap((r) => r.ProductID ?? []), ...(v.Threats ?? []).flatMap((t) => t.ProductID ?? [])]))
  const pruneBranch = (b) => (b ?? []).map((x) => ({ ...x, Items: (x.Items ?? []).filter((i) => ids.has(i.ProductID)), Branch: pruneBranch(x.Branch) })).filter((x) => x.Items.length || x.Branch.length)
  const out = {
    ...doc,
    ProductTree: { ...doc.ProductTree, Branch: pruneBranch(doc.ProductTree?.Branch), FullProductName: (doc.ProductTree?.FullProductName ?? []).filter((p) => ids.has(p.ProductID)) },
    Vulnerability: kept,
    _trim: { originalVulnerabilityCount: vulns.length, kept: kept.length },
  }
  probe.docs[f] = { title: doc.DocumentTitle?.Value, vulns: vulns.length, kept: kept.length, tracking: doc.DocumentTracking }
  if (!probe.sample) probe.sample = kept.find((v) => /Exploited:Yes/.test(text(v))) ?? kept[0]
  await writeFile(join(OUT, 'cvrf', f), JSON.stringify(out))
}

await writeFile(join(OUT, 'cvrf', 'cvrf-updates.json'), await readFile(join(IN, 'cvrf-updates.json'), 'utf8'))
// KEV: keep the catalogue header and Microsoft entries only.
const kev = JSON.parse(await readFile(join(IN, 'kev.json'), 'utf8'))
await writeFile(join(OUT, 'kev.json'), JSON.stringify({ ...kev, vulnerabilities: kev.vulnerabilities.filter((v) => v.vendorProject === 'Microsoft') }))

for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = (await readFile(join(IN, f), 'utf8'))
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, '<svg></svg>')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n\s*\n+/g, '\n')
  await writeFile(join(OUT, 'html', f), html)
}
await writeFile(join(OUT, 'index.json'), await readFile(join(IN, 'index.json'), 'utf8'))
await writeFile(join(OUT, 'probe.json'), JSON.stringify(probe, null, 1))
console.log(JSON.stringify(probe.docs, null, 1))
