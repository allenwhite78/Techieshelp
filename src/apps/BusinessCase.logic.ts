/**
 * Business case maths (NPV, payback, ROI, IRR, sensitivity) and a five-case-model write-up
 * in the style of HM Treasury's Green Book.
 */
export type Option = {
  name: string
  summary: string
  upfront: number // one-off cost in year 0
  upfrontY1: number // one-off cost in year 1
  run: number // recurring cost per year
  benefit: number // cash benefit per year at full run rate
  ramp: number // years to reach full benefit (0 = immediate from year 1)
  optimism: number // optimism bias uplift on costs, %
  risk: 'low' | 'medium' | 'high'
  nonCash: string
}
export type Case = {
  title: string; sponsor: string; problem: string; objectives: string; constraints: string
  years: number; rate: number; currency: string
  options: Option[]; preferred: number
  procurement: string; milestones: string; risks: string
}

export const blankOption = (name: string): Option => ({ name, summary: '', upfront: 0, upfrontY1: 0, run: 0, benefit: 0, ramp: 1, optimism: 0, risk: 'medium', nonCash: '' })

export const SAMPLE: Case = {
  title: 'Replace the Contoso service desk tool', sponsor: 'Head of IT Operations',
  problem: 'The on-premises service desk tool is out of support in March 2027, needs two servers and a part-time administrator, and has no self-service portal, so 60% of contacts are phone calls.',
  objectives: 'Move to a supported platform before March 2027\nCut phone contacts by 30% with self-service and a knowledge base\nMeet P1 response targets 95% of the time',
  constraints: 'Budget approved for this financial year: £120,000\nMust integrate with Entra ID and the HR system',
  years: 5, rate: 3.5, currency: '£',
  options: [
    { ...blankOption('Do nothing'), summary: 'Extend support with a third party and keep the current tool.', run: 38000, risk: 'high', nonCash: 'None; risk of an unsupported system grows each year' },
    { ...blankOption('Do minimum: upgrade in place'), summary: 'Upgrade to the vendor’s last on-premises version.', upfront: 45000, run: 36000, benefit: 12000, ramp: 1, optimism: 20, risk: 'medium', nonCash: 'Supported until 2029' },
    { ...blankOption('Preferred: SaaS service desk'), summary: 'Move to a SaaS ITSM platform with self-service and knowledge.', upfront: 85000, upfrontY1: 15000, run: 52000, benefit: 95000, ramp: 2, optimism: 15, risk: 'medium', nonCash: 'Better user experience, mobile access, vendor-managed security' },
  ],
  preferred: 2,
  procurement: 'Call-off from a public sector framework, or competitive tender with three shortlisted suppliers.',
  milestones: 'Contract signed: Jan 2027\nDesign and build: Feb–Apr 2027\nGo-live: May 2027\nLegacy decommissioned: Jun 2027',
  risks: 'Data migration quality: trial migration in month 2\nAdoption of self-service: comms plan and knowledge base before launch\nIntegration delays with HR: early API proof of concept',
}

export type Flow = { year: number; cost: number; benefit: number; net: number; discounted: number; cumulative: number }
export type Result = { flows: Flow[]; cost: number; benefit: number; npv: number; roi: number; payback: number | null; irr: number | null; bcr: number }

/** Year-by-year cash flows (year 0 is now, undiscounted). Costs include the optimism bias uplift. */
export function flows(o: Option, c: Pick<Case, 'years' | 'rate'>, adj = { cost: 1, benefit: 1 }): Flow[] {
  const up = 1 + o.optimism / 100
  const out: Flow[] = []
  let cum = 0
  for (let y = 0; y < c.years; y++) {
    const oneOff = (y === 0 ? o.upfront : y === 1 ? o.upfrontY1 : 0) * up
    const cost = (oneOff + (y > 0 ? o.run * up : 0)) * adj.cost
    const share = y === 0 ? 0 : o.ramp <= 0 ? 1 : Math.min(1, y / o.ramp)
    const benefit = o.benefit * share * adj.benefit
    const net = benefit - cost
    const discounted = net / (1 + c.rate / 100) ** y
    cum += net
    out.push({ year: y, cost, benefit, net, discounted, cumulative: cum })
  }
  return out
}

export function npvOf(f: Flow[], rate: number) { return f.reduce((s, x) => s + x.net / (1 + rate / 100) ** x.year, 0) }

export function irr(f: Flow[]): number | null {
  const at = (r: number) => f.reduce((s, x) => s + x.net / (1 + r) ** x.year, 0)
  let lo = -0.99, hi = 10
  if (Math.sign(at(lo)) === Math.sign(at(hi))) return null
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (Math.sign(at(mid)) === Math.sign(at(lo))) lo = mid; else hi = mid }
  return ((lo + hi) / 2) * 100
}

/** Payback in years (fractional), counted from year 0, or null if it never pays back. */
export function payback(f: Flow[]): number | null {
  if (!f.length || f[f.length - 1].cumulative < 0 || f.every((x) => x.net === 0)) return null
  if (f.every((x) => x.cumulative >= 0)) return 0
  // After the last year that is still under water.
  let last = -1
  f.forEach((x, i) => { if (x.cumulative < 0) last = i })
  return last + 1 >= f.length ? null : last + -f[last].cumulative / f[last + 1].net
}

export function evaluate(o: Option, c: Case, adj = { cost: 1, benefit: 1 }): Result {
  const f = flows(o, c, adj)
  const cost = f.reduce((s, x) => s + x.cost, 0), benefit = f.reduce((s, x) => s + x.benefit, 0)
  const pvCost = f.reduce((s, x) => s + x.cost / (1 + c.rate / 100) ** x.year, 0), pvBen = f.reduce((s, x) => s + x.benefit / (1 + c.rate / 100) ** x.year, 0)
  return { flows: f, cost, benefit, npv: npvOf(f, c.rate), roi: cost ? ((benefit - cost) / cost) * 100 : 0, payback: payback(f), irr: irr(f), bcr: pvCost ? pvBen / pvCost : 0 }
}

/** Each option compared with the first one (normally do nothing): the extra cost and benefit it brings. */
export function incremental(c: Case, i: number, adj = { cost: 1, benefit: 1 }): Result {
  const base = flows(c.options[0], c), mine = flows(c.options[i], c, adj)
  let cum = 0
  const f = mine.map((x, y) => {
    const cost = x.cost - base[y].cost, benefit = x.benefit - base[y].benefit, net = benefit - cost
    cum += net
    return { year: y, cost, benefit, net, discounted: net / (1 + c.rate / 100) ** y, cumulative: cum }
  })
  const cost = f.reduce((s, x) => s + x.cost, 0), benefit = f.reduce((s, x) => s + x.benefit, 0)
  return { flows: f, cost, benefit, npv: npvOf(f, c.rate), roi: cost > 0 ? ((benefit - cost) / cost) * 100 : 0, payback: payback(f), irr: irr(f), bcr: 0 }
}

export function sensitivity(c: Case, i: number) {
  const o = c.options[i]
  const scen = [
    { label: 'As planned', adj: { cost: 1, benefit: 1 } },
    { label: 'Costs 20% higher', adj: { cost: 1.2, benefit: 1 } },
    { label: 'Benefits 20% lower', adj: { cost: 1, benefit: 0.8 } },
    { label: 'Both', adj: { cost: 1.2, benefit: 0.8 } },
  ]
  // Options are judged against the baseline (option 1), so sensitivity uses the incremental flows.
  const run = (adj: { cost: number; benefit: number }) => (i > 0 ? incremental(c, i, adj) : evaluate(o, c, adj))
  // Benefit level at which NPV is zero (switching value).
  const npvAt = (b: number) => run({ cost: 1, benefit: b }).npv
  let lo = 0, hi = 5
  let switching: number | null = null
  if (npvAt(lo) < 0 && npvAt(hi) > 0) { for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (npvAt(m) < 0) lo = m; else hi = m } switching = (lo + hi) / 2 }
  return { rows: scen.map((s) => ({ ...s, r: run(s.adj) })), switching }
}

export function checks(c: Case): string[] {
  const w: string[] = []
  if (c.options.length < 3) w.push('Treasury guidance expects a long list cut to a short list of at least do nothing (or business as usual), a do-minimum and a preferred option.')
  if (!/do nothing|business as usual|bau/i.test(c.options[0]?.name ?? '')) w.push('The first option should be the do-nothing or business-as-usual baseline: every other option is compared with it.')
  c.options.forEach((o, i) => {
    if (i > 0 && !o.optimism && o.upfront > 0) w.push(`“${o.name}” has no optimism bias. IT projects usually overrun: 10–40% on costs is common, higher for novel work.`)
    if (o.benefit > 0 && !o.nonCash && !o.summary) w.push(`“${o.name}” has cash benefits but no description of where they come from.`)
  })
  if (c.rate !== 3.5) w.push(`Discount rate is ${c.rate}%. The Green Book public sector rate is 3.5%; private companies usually use their cost of capital (often 8–12%).`)
  const pref = c.options[c.preferred]
  if (pref && c.options.length > 1) {
    const best = c.options.map((o, i) => ({ i, npv: i ? incremental(c, i).npv : 0 })).sort((a, b) => b.npv - a.npv)[0]
    if (best.i !== c.preferred) w.push(`“${c.options[best.i].name}” has a higher NPV than the preferred option. Explain the non-cash reasons for preferring “${pref.name}”.`)
  }
  return w
}

export const money = (v: number, cur = '£') => `${v < 0 ? '−' : ''}${cur}${Math.abs(Math.round(v)).toLocaleString('en-GB')}`
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)

export function markdown(c: Case): string {
  const cur = c.currency
  const pref = c.options[c.preferred]
  const res = c.options.map((o) => evaluate(o, c))
  const pr = res[c.preferred]
  const inc = c.preferred > 0 ? incremental(c, c.preferred) : null
  const sens = sensitivity(c, c.preferred)
  const yrs = (p: number | null) => (p === null ? `doesn’t pay back within ${c.years} years` : `${p.toFixed(1)} years`)
  const out = [
    `# Business case: ${c.title}`, '', `**Sponsor:** ${c.sponsor || '—'}  `, `**Appraisal period:** ${c.years} years · **Discount rate:** ${c.rate}%`, '',
    '## Summary', '',
    pref ? `We recommend **${pref.name}**. Over ${c.years} years it costs ${money(pr.cost, cur)} and returns ${money(pr.benefit, cur)}. ${inc ? `Compared with ${c.options[0].name.toLowerCase()}, its net present value is **${money(inc.npv, cur)}** and it pays back in ${yrs(inc.payback)}.` : `Its net present value is **${money(pr.npv, cur)}** and it ${pr.payback === null ? yrs(null) : `pays back in ${yrs(pr.payback)}`}.`}` : '',
    '', '## 1. Strategic case', '', '### The problem', '', c.problem || '—', '', '### Objectives', '', ...lines(c.objectives).map((x) => `- ${x}`), '', '### Constraints', '', ...lines(c.constraints).map((x) => `- ${x}`),
    '', '## 2. Economic case', '', '### Options', '',
    ...c.options.flatMap((o, i) => [`**${i + 1}. ${o.name}${i === c.preferred ? ' (preferred)' : ''}.** ${o.summary}${o.nonCash ? ` Non-cash benefits: ${o.nonCash}.` : ''}`, '']),
    `| Option | Total cost | Total benefit | NPV vs ${c.options[0]?.name.toLowerCase()} | Payback | Risk |`, '|---|---|---|---|---|---|',
    ...c.options.map((o, i) => { const x = i ? incremental(c, i) : null; return `| ${o.name}${i === c.preferred ? ' ★' : ''} | ${money(res[i].cost, cur)} | ${money(res[i].benefit, cur)} | ${x ? money(x.npv, cur) : 'baseline'} | ${x && x.payback !== null ? `${x.payback.toFixed(1)} yrs` : '—'} | ${o.risk} |` }),
    '', `Costs include optimism bias. Year 0 is now; later years are discounted at ${c.rate}%.`, '',
    '### Sensitivity (preferred option)', '', '| Scenario | NPV | Payback |', '|---|---|---|',
    ...sens.rows.map((s) => `| ${s.label} | ${money(s.r.npv, cur)} | ${s.r.payback === null ? '—' : `${s.r.payback.toFixed(1)} yrs`} |`),
    sens.switching !== null ? `\nThe case breaks even if benefits fall to ${(sens.switching * 100).toFixed(0)}% of the estimate.` : '',
    '', '## 3. Commercial case', '', c.procurement || '—',
    '', '## 4. Financial case', '', `| Year | ${pr ? pr.flows.map((f) => f.year).join(' | ') : ''} |`, `|---|${pr ? pr.flows.map(() => '---').join('|') : ''}|`,
    pr ? `| Cost | ${pr.flows.map((f) => money(f.cost, cur)).join(' | ')} |` : '', pr ? `| Benefit | ${pr.flows.map((f) => money(f.benefit, cur)).join(' | ')} |` : '', pr ? `| Net | ${pr.flows.map((f) => money(f.net, cur)).join(' | ')} |` : '', pr ? `| Cumulative | ${pr.flows.map((f) => money(f.cumulative, cur)).join(' | ')} |` : '',
    '', '## 5. Management case', '', '### Milestones', '', ...lines(c.milestones).map((x) => `- ${x}`), '', '### Key risks and mitigations', '', ...lines(c.risks).map((x) => `- ${x}`), '',
  ]
  return out.filter((x) => x !== undefined).join('\n') + '\n'
}
