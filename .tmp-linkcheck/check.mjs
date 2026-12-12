import { readFileSync, writeFileSync } from 'node:fs'
const links = JSON.parse(readFileSync('.tmp-linkcheck/links.json', 'utf8'))
const urls = Object.keys(links)
const out = []
const UA = 'techieshelp.com link check (+https://techieshelp.com/about)'
async function check(u) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,*/*' }, signal: AbortSignal.timeout(25000) })
      const body = r.status === 200 ? (await r.text()).slice(0, 200000) : ''
      const title = (/<title[^>]*>([^<]*)<\/title>/i.exec(body) || [])[1] || ''
      return { u, status: r.status, final: r.url, title: title.trim().slice(0, 120) }
    } catch (e) { if (attempt) return { u, status: 0, final: '', title: String(e.message || e).slice(0, 120) } }
  }
}
const queue = [...urls]
async function worker() { while (queue.length) { const u = queue.shift(); out.push({ ...(await check(u)), files: links[u] }); await new Promise((r) => setTimeout(r, 300)) } }
await Promise.all([1, 2, 3, 4].map(worker))
const bad = out.filter((x) => x.status !== 200 || /not found|404|page not found/i.test(x.title))
const moved = out.filter((x) => x.status === 200 && x.final && x.final.replace(/\/$/, '').toLowerCase() !== x.u.replace(/\/$/, '').toLowerCase())
writeFileSync('linkcheck-report.json', JSON.stringify({ total: out.length, bad, moved }, null, 1))
console.log(`checked ${out.length}; problems ${bad.length}; redirected ${moved.length}`)
for (const x of bad) console.log('BAD', x.status, x.u, '->', x.final, '|', x.title, '|', x.files.join(','))
for (const x of moved) console.log('MOVED', x.u, '->', x.final, '|', x.title)
