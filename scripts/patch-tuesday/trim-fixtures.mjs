// Trims a raw capture (capture-fixtures.mjs) into small committed fixtures under scripts/patch-tuesday/fixtures/.
// CVRF documents are 5–30 MB, so each keeps a representative subset of vulnerabilities (every exploited,
// disclosed, critical or customer-action CVE, plus a spread across products) and only the products they
// reference. HTML pages lose <script>, <style>, <svg> and comments; their structure is kept intact.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

// Three real documents are enough for the normaliser tests (the backfill itself runs live in Actions).
const KEEP_DOCS = ['cvrf-2026-Nov.json', 'cvrf-2026-Jul.json', 'cvrf-2017-May-B.json']

const [IN = 'pt-capture', OUT = 'scripts/patch-tuesday/fixtures'] = process.argv.slice(2)
await mkdir(join(OUT, 'cvrf'), { recursive: true })
await mkdir(join(OUT, 'html'), { recursive: true })

const files = await readdir(IN)
const probe = { docs: {}, car: {}, remediationShapes: {}, severities: {}, threatTypes: {}, remediationTypes: {}, noteTypes: {}, noteTitles: {}, scoreKeys: {}, sample: null }

for (const f of files.filter((f) => KEEP_DOCS.includes(f))) {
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
  const note = (v, type) => (v.Notes ?? []).filter((n) => n.Type === type).map((n) => n.Title)
  const threat = (v, type) => (v.Threats ?? []).filter((t) => t.Type === type).map((t) => t.Description?.Value ?? '')
  const car = (v) => (v.Notes ?? []).find((n) => n.Title === 'Customer Action Required')?.Value
  for (const v of vulns) {
    const key = `${note(v, 8)[0] ?? '?'}|CAR=${car(v)}`
    probe.car[key] = (probe.car[key] ?? 0) + 1
    for (const r of v.Remediations ?? []) {
      const k = `${r.Type}|${r.SubType ?? ''}|${(r.Description?.Value ?? '').slice(0, 20).replace(/\d+/g, '#')}`
      probe.remediationShapes[k] = (probe.remediationShapes[k] ?? 0) + 1
    }
    for (const sev of threat(v, 3)) probe.severities[sev] = (probe.severities[sev] ?? 0) + 1
  }
  // Older documents (2017) carry no CNA note; everything in them is Microsoft's.
  const ms = vulns.map((v, i) => [v, i]).filter(([v]) => (note(v, 8)[0] ?? 'Microsoft') === 'Microsoft')
  const keep = new Set()
  const flags = (v) => threat(v, 1).join(';')
  for (const [v, i] of ms) if (/Exploited:Yes|Publicly Disclosed:Yes/.test(flags(v))) keep.add(i)
  for (const [v, i] of ms.filter(([v]) => threat(v, 3).includes('Critical')).slice(0, 15)) keep.add(i)
  for (const [v, i] of ms.filter(([v]) => /More Likely/.test(flags(v))).slice(0, 8)) keep.add(i)
  for (const [v, i] of ms.filter(([v]) => car(v) && car(v) !== 'Yes').slice(0, 6)) keep.add(i)
  // One per product tag (Type 7 note), so every family appears.
  const seenTag = new Set()
  for (const [v, i] of ms) { const t = note(v, 7)[0]; if (t && !seenTag.has(t)) { seenTag.add(t); keep.add(i) } }
  // A few non-Microsoft CNA records (Chrome/Edge, Mariner) so the filter is tested.
  for (const cna of ['Chrome', 'Mariner', 'Linux']) { const hit = vulns.findIndex((v) => note(v, 8)[0] === cna || note(v, 7)[0] === cna); if (hit >= 0) keep.add(hit) }
  // Set insertion order is priority order (flags first), so the cap drops the least interesting records.
  const kept = [...keep].slice(0, 160).sort((a, b) => a - b).map((i) => vulns[i])
  const msFlags = ms.map(([v]) => flags(v))
  const totals = {
    all: vulns.length,
    microsoft: ms.length,
    exploited: msFlags.filter((f) => /Exploited:Yes/.test(f)).length,
    disclosed: msFlags.filter((f) => /Publicly Disclosed:Yes/.test(f)).length,
    critical: ms.filter(([v]) => threat(v, 3).includes('Critical')).length,
  }
  const ids = new Set(kept.flatMap((v) => [...(v.ProductStatuses ?? []).flatMap((s) => s.ProductID ?? []), ...(v.Remediations ?? []).flatMap((r) => r.ProductID ?? []), ...(v.Threats ?? []).flatMap((t) => t.ProductID ?? [])]))
  const pruneBranch = (b) => (b ?? []).map((x) => ({ ...x, Items: (x.Items ?? []).filter((i) => ids.has(i.ProductID)), Branch: pruneBranch(x.Branch) })).filter((x) => x.Items.length || x.Branch.length)
  const out = {
    ...doc,
    ProductTree: { ...doc.ProductTree, Branch: pruneBranch(doc.ProductTree?.Branch), FullProductName: (doc.ProductTree?.FullProductName ?? []).filter((p) => ids.has(p.ProductID)) },
    Vulnerability: kept,
    _trim: { totals, kept: kept.length },
  }
  probe.docs[f] = { title: doc.DocumentTitle?.Value, totals, kept: kept.length, tracking: doc.DocumentTracking }
  if (!probe.sample) probe.sample = kept.find((v) => /Exploited:Yes/.test(flags(v)))
  await writeFile(join(OUT, 'cvrf', f + '.gz'), gzipSync(JSON.stringify(out), { level: 9 }))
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
