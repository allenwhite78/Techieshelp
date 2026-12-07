/**
 * IT strategy on a page: vision, drivers, principles, objectives with measures,
 * initiatives on a quarterly roadmap, risks and what you’ll stop doing.
 */
export type Objective = { name: string; measure: string; target: string; by: string }
export type Initiative = { name: string; objective: number; start: string; end: string; owner: string; cost: number }
export type Risk = { risk: string; impact: 1 | 2 | 3; likelihood: 1 | 2 | 3; mitigation: string }
export type Strategy = {
  org: string; period: string; vision: string; drivers: string; principles: string; stop: string
  objectives: Objective[]; initiatives: Initiative[]; risks: Risk[]
}

export const EMPTY: Strategy = { org: '', period: '', vision: '', drivers: '', principles: '', stop: '', objectives: [], initiatives: [], risks: [] }

export const SAMPLE: Strategy = {
  org: 'Contoso', period: '2027 to 2029',
  vision: 'Technology that lets every colleague serve customers quickly and safely, from anywhere.',
  drivers: 'Grow online sales from 30% to 50% of revenue\nOpen 12 new sites without adding IT headcount\nMeet Cyber Essentials Plus and customer security reviews\nReduce cost to serve by 10%',
  principles: 'Cloud and SaaS first; build only what differentiates us\nOne identity for every person and device\nAutomate anything done more than twice a month\nData has an owner and a contract\nSecure by default, not by exception',
  stop: 'Running our own email and file servers\nBespoke reports built by hand each month\nAccepting new suppliers without a security review',
  objectives: [
    { name: 'Faster delivery to customers', measure: 'Lead time from idea to production', target: 'Under 2 weeks', by: '2028 Q4' },
    { name: 'Secure by default', measure: 'Critical vulnerabilities older than 14 days', target: 'Zero', by: '2027 Q4' },
    { name: 'Reliable services', measure: 'Availability of customer-facing services', target: '99.9%', by: '2028 Q2' },
    { name: 'Lower cost to serve', measure: 'IT cost per employee', target: '−10%', by: '2029 Q2' },
  ],
  initiatives: [
    { name: 'Move remaining servers to Azure', objective: 3, start: '2027 Q1', end: '2028 Q1', owner: 'Infrastructure lead', cost: 420000 },
    { name: 'Phishing-resistant MFA and device compliance', objective: 1, start: '2027 Q1', end: '2027 Q3', owner: 'Security lead', cost: 80000 },
    { name: 'CI/CD platform and environments on demand', objective: 0, start: '2027 Q2', end: '2028 Q1', owner: 'Platform lead', cost: 250000 },
    { name: 'Observability and SLOs for customer services', objective: 2, start: '2027 Q3', end: '2028 Q2', owner: 'SRE lead', cost: 120000 },
    { name: 'Self-service catalogue and automation', objective: 3, start: '2027 Q4', end: '2028 Q4', owner: 'Service desk manager', cost: 90000 },
    { name: 'Data platform and reporting', objective: 0, start: '2028 Q3', end: '2029 Q2', owner: 'Data lead', cost: 300000 },
  ],
  risks: [
    { risk: 'Not enough cloud and automation skills in the team', impact: 3, likelihood: 2, mitigation: 'Certification plan, pairing with a partner for the first migrations' },
    { risk: 'Business priorities pull people onto unplanned work', impact: 2, likelihood: 3, mitigation: 'Quarterly prioritisation with the exec, a capacity reserve of 20%' },
    { risk: 'Migration disrupts trading', impact: 3, likelihood: 1, mitigation: 'Migrate outside peak seasons, rehearse cut-overs' },
  ],
}

export const lines = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
const words = (s: string) => (s.match(/\S+/g) ?? []).length

/** "2027 Q3" → index of the quarter since year 0. */
export const qIndex = (s: string) => { const m = s.match(/(\d{4})\s*Q([1-4])/i); return m ? Number(m[1]) * 4 + Number(m[2]) - 1 : null }
export const qLabel = (i: number) => `${Math.floor(i / 4)} Q${(i % 4) + 1}`

export function quarters(s: Strategy) {
  const idx = s.initiatives.flatMap((x) => [qIndex(x.start), qIndex(x.end)]).filter((x): x is number => x !== null)
  if (!idx.length) return []
  const from = Math.min(...idx), to = Math.max(...idx)
  return Array.from({ length: Math.min(24, to - from + 1) }, (_, k) => from + k)
}

export function load(s: Strategy) {
  return quarters(s).map((q) => ({ q, count: s.initiatives.filter((x) => { const a = qIndex(x.start), b = qIndex(x.end); return a !== null && b !== null && a <= q && q <= b }).length }))
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }
const GENERIC = /\b(innovat\w*|best[- ]in[- ]class|world[- ]class|synerg\w*|leverag\w*|cutting[- ]edge|digital transformation|customer[- ]centric|excellence|agile)\b/i

export function checks(s: Strategy): Advice[] {
  const out: Advice[] = []
  if (!s.vision.trim() && !s.objectives.length) return [{ level: 'info', text: 'Start with the vision: one sentence about what technology will do for the organisation.' }]
  if (!s.vision.trim()) out.push({ level: 'warn', text: 'No vision. One sentence that says what technology will make possible for the organisation.' })
  else if (words(s.vision) > 30) out.push({ level: 'info', text: `The vision is ${words(s.vision)} words. Under 25 is memorable; save detail for the objectives.` })
  if (GENERIC.test(s.vision)) out.push({ level: 'info', text: `“${s.vision.match(GENERIC)![0]}” in the vision says little. Describe the outcome for customers or colleagues instead.` })
  if (!lines(s.drivers).length) out.push({ level: 'warn', text: 'No business drivers. An IT strategy should start from what the organisation is trying to achieve.' })
  const ps = lines(s.principles)
  if (ps.length > 7) out.push({ level: 'info', text: `${ps.length} principles is a lot to remember; five or six works best.` })
  const generic = ps.filter((p) => GENERIC.test(p) && words(p) < 6)
  if (generic.length) out.push({ level: 'info', text: `“${generic[0]}” is hard to disagree with, so it won’t guide a decision. A good principle rules something out.` })
  if (s.objectives.length > 5) out.push({ level: 'warn', text: `${s.objectives.length} objectives. More than five usually means nothing is a priority.` })
  const unmeasured = s.objectives.filter((o) => o.name.trim() && (!o.measure.trim() || !o.target.trim()))
  if (unmeasured.length) out.push({ level: 'warn', text: `No measure or target for: ${unmeasured.map((o) => o.name).join(', ')}. Without one, you can’t tell whether it worked.` })
  const undated = s.objectives.filter((o) => o.name.trim() && !qIndex(o.by))
  if (undated.length) out.push({ level: 'info', text: `Give ${undated.map((o) => o.name).join(', ')} a target date like “2028 Q2”.` })
  const orphan = s.objectives.filter((_, i) => !s.initiatives.some((x) => x.objective === i))
  if (orphan.length && s.initiatives.length) out.push({ level: 'warn', text: `No initiatives deliver: ${orphan.map((o) => o.name).join(', ')}. Either add work or drop the objective.` })
  const bad = s.initiatives.filter((x) => !s.objectives[x.objective])
  if (bad.length) out.push({ level: 'warn', text: `${bad.map((x) => x.name).join(', ')} ${bad.length === 1 ? 'isn’t' : 'aren’t'} linked to an objective. Work that serves no objective is a candidate to stop.` })
  const badDates = s.initiatives.filter((x) => qIndex(x.start) === null || qIndex(x.end) === null || qIndex(x.end)! < qIndex(x.start)!)
  if (badDates.length) out.push({ level: 'warn', text: `Check the quarters for ${badDates.map((x) => x.name).join(', ')} (use “2027 Q1”).` })
  const peak = load(s).reduce((m, x) => (x.count > m.count ? x : m), { q: 0, count: 0 })
  if (peak.count > 4) out.push({ level: 'warn', text: `${peak.count} initiatives run at once in ${qLabel(peak.q)}. Most IT teams can drive three or four major changes at a time; stagger them.` })
  const noOwner = s.initiatives.filter((x) => !x.owner.trim())
  if (noOwner.length) out.push({ level: 'warn', text: `No owner for ${noOwner.map((x) => x.name).join(', ')}.` })
  if (!lines(s.stop).length) out.push({ level: 'info', text: 'Nothing on the “stop doing” list. Saying what you’ll stop makes room for the new work and makes the strategy credible.' })
  if (!s.risks.length) out.push({ level: 'info', text: 'No risks. Skills, capacity, funding and supplier dependencies are the usual ones.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `${s.objectives.length} measurable objectives, each delivered by owned initiatives.` })
  return out
}

// ---------- Outputs ----------

export const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
const riskScore = (r: Risk) => r.impact * r.likelihood

export function markdown(s: Strategy): string {
  const L = [`# ${s.org ? `${s.org} ` : ''}IT strategy${s.period ? `, ${s.period}` : ''}`, '', `> ${s.vision || 'Vision to be agreed'}`, '']
  const list = (h: string, t: string) => { if (lines(t).length) L.push(`## ${h}`, '', ...lines(t).map((x) => `- ${x}`), '') }
  list('What the organisation needs', s.drivers)
  list('Principles', s.principles)
  if (s.objectives.length) L.push('## Objectives', '', '| Objective | Measure | Target | By |', '|---|---|---|---|', ...s.objectives.map((o) => `| ${o.name} | ${o.measure} | ${o.target} | ${o.by} |`), '')
  if (s.initiatives.length) L.push('## Initiatives', '', '| Initiative | Delivers | When | Owner | Cost |', '|---|---|---|---|---|', ...s.initiatives.map((x) => `| ${x.name} | ${s.objectives[x.objective]?.name ?? '—'} | ${x.start} to ${x.end} | ${x.owner || '—'} | ${x.cost ? gbp(x.cost) : '—'} |`), '', `Total investment: ${gbp(s.initiatives.reduce((a, b) => a + b.cost, 0))}`, '')
  if (s.risks.length) L.push('## Risks', '', ...[...s.risks].sort((a, b) => riskScore(b) - riskScore(a)).map((r) => `- **${r.risk}** (impact ${r.impact}/3, likelihood ${r.likelihood}/3): ${r.mitigation}`), '')
  list('We will stop', s.stop)
  return L.join('\n')
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function onePage(s: Strategy): string {
  const qs = quarters(s)
  const cols = qs.length
  const ul = (t: string) => `<ul>${lines(t).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
  const road = cols ? `<table class="road"><thead><tr><th></th>${qs.map((q) => `<th>${qLabel(q).replace(' ', '<br>')}</th>`).join('')}</tr></thead><tbody>${s.initiatives.map((x) => {
    const a = qIndex(x.start) ?? qs[0], b = qIndex(x.end) ?? a
    return `<tr><td>${esc(x.name)}</td>${qs.map((q) => `<td class="${q >= a && q <= b ? `on o${x.objective % 5}` : ''}"></td>`).join('')}</tr>`
  }).join('')}</tbody></table>` : ''
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(s.org || 'IT')} strategy on a page</title>
<style>
@page { size: A4 landscape; margin: 10mm; }
* { box-sizing: border-box; } body { font: 11px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1a1a1a; margin: 14px; }
h1 { font-size: 20px; margin: 0; } .vision { font-size: 15px; margin: 4px 0 10px; color: #2f4f7f; }
.grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
section { border: 1px solid #bbb; border-radius: 4px; padding: 6px 8px; break-inside: avoid; }
h2 { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; margin: 0 0 4px; color: #444; }
ul { margin: 0; padding-left: 14px; } li { margin: 1px 0; }
table { border-collapse: collapse; width: 100%; } td, th { border: 1px solid #ddd; padding: 2px 4px; text-align: left; vertical-align: top; }
.road td { height: 14px; } .road th { font-weight: 500; font-size: 9px; text-align: center; }
.on.o0 { background: #6b8cc7; } .on.o1 { background: #3fa86b; } .on.o2 { background: #d9a441; } .on.o3 { background: #b26bc7; } .on.o4 { background: #e5534b; }
.wide { grid-column: span 3; }
</style></head><body>
<h1>${esc(s.org ? `${s.org} IT strategy` : 'IT strategy')}${s.period ? ` · ${esc(s.period)}` : ''}</h1>
<p class="vision">${esc(s.vision)}</p>
<div class="grid">
<section><h2>What the organisation needs</h2>${ul(s.drivers)}</section>
<section><h2>Principles</h2>${ul(s.principles)}</section>
<section><h2>We will stop</h2>${ul(s.stop)}</section>
<section class="wide"><h2>Objectives</h2><table><tr><th>Objective</th><th>Measure</th><th>Target</th><th>By</th></tr>${s.objectives.map((o, i) => `<tr><td class="on o${i % 5}" style="color:#fff">${esc(o.name)}</td><td>${esc(o.measure)}</td><td>${esc(o.target)}</td><td>${esc(o.by)}</td></tr>`).join('')}</table></section>
<section class="wide"><h2>Roadmap</h2>${road}</section>
<section class="wide"><h2>Risks</h2><table><tr><th>Risk</th><th>Impact</th><th>Likelihood</th><th>Mitigation</th></tr>${[...s.risks].sort((a, b) => riskScore(b) - riskScore(a)).map((r) => `<tr><td>${esc(r.risk)}</td><td>${r.impact}/3</td><td>${r.likelihood}/3</td><td>${esc(r.mitigation)}</td></tr>`).join('')}</table></section>
</div></body></html>
`
}
