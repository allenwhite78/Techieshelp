'use client'
/**
 * Cost Explorer C3 views: Teams (business mapping with a live preview, sharing rules and the allocation flow), Tags
 * (coverage and merge rules), Commitments (utilisation, coverage, end dates), Budgets (status and burn) and Unit
 * costs (a business metric by month). Everything is saved in the project; billing data never leaves the browser.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from '@/components/Link'
import type { SqlEngine } from '@/engines/sql/engine'
import { track } from '@/lib/track'
import { DIMENSION_LABEL, allDays, dailySeries, filterOptions, periodTotal, type CostFilters, type Day, type Dimension } from '../analysis'
import {
  FIELD_LABEL, NO_TAG_RULES, UNMAPPED, allocate, budgetStatus, canonicalKeys, commitmentCoverage, commitments, cumulative, daysUntil, keyStem, mappedFlows,
  monthlyTotals, parseMetricCsv, percentTotal, previewRules, rawKeySpend, rawValueSpend, scopeWhere, suggestMerges, tagCoverage, unitCosts, valueStem,
  type Budget, type BudgetScope, type BusinessMap, type Commitment, type Coverage, type MapRule, type MatchField, type MatchOp, type Metric, type RulePreview,
  type ShareRule, type SplitMethod, type TagRules,
} from '../business'
import { forecastMonth } from '../insights'
import { cryptoId, type CostProject } from '../project'
import { monthName } from './format'
import { commitmentDates, commitmentIcs } from '../tools'
import { download } from './SqlConsole'
import { BudgetBurn, CommitmentTimeline, UnitCostChart } from './charts/BusinessCharts'
import Sankey, { type Flow } from './charts/Sankey'

type Common = { engine: SqlEngine; project: CostProject; onProject: (p: CostProject) => void; period: string; filters: CostFilters; money: (n: number) => string; version: number }

const pct = (n: number) => `${Math.round(n * 100)}%`
const useDebounced = <T,>(v: T, ms = 250) => { const [d, setD] = useState(v); useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t) }, [v, ms]); return d }

// ─── Teams ───────────────────────────────────────────────────────────────────────────────────────────────────────

export function TeamsView({ engine, project, onProject, period, filters, money, version }: Common) {
  const tags = project.tagRules ?? NO_TAG_RULES
  const maps = project.maps ?? []
  const map = maps.find((m) => m.id === project.activeMap) ?? maps[0]
  const settings = project.settings
  const [keys, setKeys] = useState<string[]>([])
  const [preview, setPreview] = useState<RulePreview | null>(null)
  const [flows, setFlows] = useState<{ source: string; target: string; cost: number }[]>([])
  const debounced = useDebounced(JSON.stringify([map, tags]))

  useEffect(() => { void rawKeySpend(engine, filters, settings, period).then((k) => setKeys(canonicalKeys(k.map((x) => x.name), tags))) }, [engine, version, period, JSON.stringify(filters), JSON.stringify(settings), JSON.stringify(tags)]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!map) return
    let live = true
    void Promise.all([previewRules(engine, filters, settings, period, map, tags), mappedFlows(engine, filters, settings, period, map, tags)]).then(([p, f]) => { if (live) { setPreview(p); setFlows(f) } })
    return () => { live = false }
  }, [engine, version, period, debounced, JSON.stringify(filters), JSON.stringify(settings)]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = (m: BusinessMap) => onProject({ ...project, maps: maps.map((x) => (x.id === m.id ? m : x)), activeMap: m.id })
  const start = async (fromTag: boolean) => {
    const id = cryptoId()
    let rules: MapRule[] = []
    const teamKey = keys.find((k) => keyStem(k) === 'team')
    if (fromTag && teamKey) {
      const values = await rawValueSpend(engine, filters, settings, period, teamKey, tags)
      rules = values.map((v) => ({ id: cryptoId(), target: v.name.charAt(0).toUpperCase() + v.name.slice(1), field: 'tag', tagKey: teamKey, op: 'is', value: v.name }))
    }
    const m: BusinessMap = { id, name: 'Team', rules, shares: [] }
    onProject({ ...project, maps: [...maps, m], activeMap: id })
    track('cost_mapping_created')
  }

  const alloc = useMemo(() => {
    const direct = new Map<string, number>()
    for (const f of flows) direct.set(f.target, (direct.get(f.target) ?? 0) + f.cost)
    return allocate([...direct.entries()].map(([target, cost]) => ({ target, cost })), map?.shares ?? [])
  }, [flows, map])
  const targets = useMemo(() => [...new Set((map?.rules ?? []).map((r) => r.target.trim()).filter(Boolean))], [map])
  const pools = useMemo(() => new Set((map?.shares ?? []).map((s) => s.source || UNMAPPED)), [map])

  if (!map) {
    return (
      <section className="ce-card">
        <h2>Map spend to teams, products or cost centres</h2>
        <p>Rules match accounts, services, regions, resources or tags. The first rule that matches a line wins, and you see straight away how much each rule catches and what’s left. Shared costs can then be split among teams evenly, in proportion to their spend, or by fixed percentages.</p>
        <div className="ce-controls">
          {keys.some((k) => keyStem(k) === 'team') && <button type="button" className="btn" onClick={() => void start(true)}>Start from the “{keys.find((k) => keyStem(k) === 'team')}” tag</button>}
          <button type="button" className="btn ghost" onClick={() => void start(false)}>Start with no rules</button>
        </div>
      </section>
    )
  }

  const caught = preview ? preview.total - preview.unmapped : 0
  const left: Flow[] = flows.map((f) => ({ from: `0:${f.source}`, to: `1:${f.target}`, value: f.cost }))
  const right: Flow[] = alloc.flows.map((f) => ({ from: `1:${f.from}`, to: `2:${f.to}`, value: f.pence / 100 }))
  const label = monthName(period)

  return (
    <>
      <section className="ce-card">
        <div className="ce-card-head">
          <h2>Business mapping</h2>
          <div className="ce-controls">
            {maps.length > 1 && <label>Mapping <select value={map.id} onChange={(e) => onProject({ ...project, activeMap: e.target.value })}>{maps.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>}
            <label>Name <input value={map.name} onChange={(e) => save({ ...map, name: e.target.value })} aria-describedby="ce-map-name-help" /></label>
            <button type="button" className="btn ghost sm" onClick={() => void start(false)}>New mapping</button>
            <button type="button" className="btn ghost sm" onClick={() => { const rest = maps.filter((m) => m.id !== map.id); onProject({ ...project, maps: rest, activeMap: rest[0]?.id }) }}>Delete this mapping</button>
          </div>
        </div>
        <p id="ce-map-name-help" className="muted small">For example Team, Product or Cost centre. Rules are checked top to bottom; the first match wins.</p>
        {preview && <p className="ce-headline">{pct(preview.total ? caught / preview.total : 0)} of {label}’s spend is mapped. <b>{money(preview.unmapped)}</b> isn’t yet.</p>}
        <ol className="ce-rules">
          {map.rules.map((r, i) => (
            <RuleRow key={r.id} rule={r} keys={keys} catches={preview?.byRule[i]} money={money}
              onChange={(nr) => save({ ...map, rules: map.rules.map((x) => (x.id === r.id ? nr : x)) })}
              onMove={(d) => { const rs = [...map.rules]; const j = i + d; if (j < 0 || j >= rs.length) return; [rs[i], rs[j]] = [rs[j]!, rs[i]!]; save({ ...map, rules: rs }) }}
              onDelete={() => save({ ...map, rules: map.rules.filter((x) => x.id !== r.id) })} first={i === 0} last={i === map.rules.length - 1} />
          ))}
        </ol>
        <button type="button" className="btn ghost sm" onClick={() => save({ ...map, rules: [...map.rules, { id: cryptoId(), target: '', field: 'account', op: 'is', value: '' }] })}>Add a rule</button>
      </section>

      <section className="ce-card">
        <h2>Shared costs</h2>
        <p className="muted small">Split a shared pool (a target such as “Shared platform”, or the spend no rule catches) among the other targets. Splits always add up to exactly what was shared.</p>
        <ul className="ce-rules">
          {map.shares.map((s) => <ShareRow key={s.id} share={s} targets={targets} pools={pools} onChange={(ns) => save({ ...map, shares: map.shares.map((x) => (x.id === s.id ? ns : x)) })} onDelete={() => save({ ...map, shares: map.shares.filter((x) => x.id !== s.id) })} />)}
        </ul>
        <button type="button" className="btn ghost sm" onClick={() => save({ ...map, shares: [...map.shares, { id: cryptoId(), source: '', method: 'proportional', to: [] }] })}>Add a sharing rule</button>
        {alloc.problems.map((p) => <p key={p} className="ce-problem" role="status">⚠ {p}</p>)}
      </section>

      <Sankey title={`Where ${label}’s spend goes, by ${map.name.toLowerCase() || 'target'}`} left={left} right={right} pools={pools} unmapped={UNMAPPED} money={money}
        summary={<p>Left: the biggest services. Middle: what your rules call them. Right: who carries the cost once shared costs are split. {alloc.totals[0] ? `${alloc.totals[0].target} carries the most: ${money(alloc.totals[0].pence / 100)}.` : ''} Credits and refunds are in the table, not drawn.</p>}
        table={<ShowbackTable totals={alloc.totals} money={money} name={map.name} />} />
      <section className="ce-card">
        <h2>{map.name || 'Target'} totals for {label}</h2>
        <ShowbackTable totals={alloc.totals} money={money} name={map.name} />
      </section>
    </>
  )
}

function ShowbackTable({ totals, money, name }: { totals: { target: string; pence: number; direct: number; shared: number }[]; money: (n: number) => string; name: string }) {
  const sum = totals.reduce((a, t) => a + t.pence, 0)
  return (
    <div className="ce-table-wrap" tabIndex={0} role="region" aria-label={`${name} totals`}>
      <table className="ce-table">
        <thead><tr><th scope="col">{name || 'Target'}</th><th scope="col" className="num">Direct</th><th scope="col" className="num">Shared in</th><th scope="col" className="num">Total</th><th scope="col" className="num">Share</th></tr></thead>
        <tbody>{totals.map((t) => <tr key={t.target}><th scope="row">{t.target}</th><td className="num">{money(t.direct / 100)}</td><td className="num">{t.shared ? money(t.shared / 100) : '–'}</td><td className="num"><b>{money(t.pence / 100)}</b></td><td className="num">{sum ? pct(t.pence / sum) : '–'}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row">Total</th><td /><td /><td className="num"><b>{money(sum / 100)}</b></td><td className="num">100%</td></tr></tfoot>
      </table>
    </div>
  )
}

function RuleRow({ rule, keys, catches, money, onChange, onMove, onDelete, first, last }: { rule: MapRule; keys: string[]; catches?: number; money: (n: number) => string; onChange: (r: MapRule) => void; onMove: (d: number) => void; onDelete: () => void; first: boolean; last: boolean }) {
  const n = `Rule ${rule.target || 'without a target'}`
  return (
    <li className="ce-rule">
      <span>If</span>
      <select aria-label={`${n}: field`} value={rule.field} onChange={(e) => onChange({ ...rule, field: e.target.value as MatchField })}>{(Object.keys(FIELD_LABEL) as MatchField[]).map((f) => <option key={f} value={f}>{FIELD_LABEL[f]}</option>)}</select>
      {rule.field === 'tag' && <select aria-label={`${n}: tag key`} value={rule.tagKey ?? ''} onChange={(e) => onChange({ ...rule, tagKey: e.target.value })}><option value="">Choose a key</option>{keys.map((k) => <option key={k}>{k}</option>)}</select>}
      <select aria-label={`${n}: match`} value={rule.op} onChange={(e) => onChange({ ...rule, op: e.target.value as MatchOp })}><option value="is">is</option><option value="contains">contains</option><option value="starts">starts with</option></select>
      <input type="text" aria-label={`${n}: value`} value={rule.value} placeholder="value" onChange={(e) => onChange({ ...rule, value: e.target.value })} />
      <span aria-hidden="true">→</span>
      <input type="text" aria-label={`${n}: map to`} value={rule.target} placeholder="team or product" onChange={(e) => onChange({ ...rule, target: e.target.value })} />
      <span className={`ce-catch${catches === 0 ? ' none' : ''}`}>{catches === undefined ? '' : catches === 0 ? 'Catches nothing' : `Catches ${money(catches)}`}</span>
      <button type="button" className="btn ghost sm" disabled={first} onClick={() => onMove(-1)} aria-label={`Move ${n} up`}>↑</button>
      <button type="button" className="btn ghost sm" disabled={last} onClick={() => onMove(1)} aria-label={`Move ${n} down`}>↓</button>
      <button type="button" className="btn ghost sm" onClick={onDelete} aria-label={`Delete ${n}`}>✕</button>
    </li>
  )
}

function ShareRow({ share, targets, pools, onChange, onDelete }: { share: ShareRule; targets: string[]; pools: Set<string>; onChange: (s: ShareRule) => void; onDelete: () => void }) {
  const recipients = (share.to.length ? share.to : targets).filter((t) => !pools.has(t))
  const total = percentTotal(share, recipients)
  const name = share.source || UNMAPPED
  return (
    <li className="ce-rule" style={{ display: 'block' }}>
      <div className="ce-controls">
        <label>Share <select value={share.source} onChange={(e) => onChange({ ...share, source: e.target.value })}><option value="">{UNMAPPED}</option>{targets.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>split <select value={share.method} onChange={(e) => onChange({ ...share, method: e.target.value as SplitMethod })}><option value="even">evenly</option><option value="proportional">in proportion to their spend</option><option value="fixed">by fixed percentages</option></select></label>
        <label>among <select value={share.to.length ? 'some' : 'all'} onChange={(e) => onChange({ ...share, to: e.target.value === 'all' ? [] : targets.filter((t) => !pools.has(t)) })}><option value="all">every other target</option><option value="some">chosen targets</option></select></label>
        <button type="button" className="btn ghost sm" onClick={onDelete} aria-label={`Delete the sharing rule for ${name}`}>✕</button>
      </div>
      {(share.to.length > 0 || share.method === 'fixed') && (
        <fieldset className="ce-controls" style={{ border: 0, padding: '6px 0 0', margin: 0 }}>
          <legend className="muted small">{share.method === 'fixed' ? `Percentages (now ${Math.round(total * 100) / 100}%; must be 100%)` : 'Recipients'}</legend>
          {targets.filter((t) => !pools.has(t)).map((t) => (
            <label key={t}>
              {share.to.length > 0 && <input type="checkbox" checked={share.to.includes(t)} onChange={(e) => onChange({ ...share, to: e.target.checked ? [...share.to, t] : share.to.filter((x) => x !== t) })} />}
              {t}
              {share.method === 'fixed' && recipients.includes(t) && <input type="number" min={0} max={100} step="any" aria-label={`${t} percentage`} value={share.percents?.[t] ?? ''} onChange={(e) => onChange({ ...share, percents: { ...share.percents, [t]: Number(e.target.value) } })} />}
            </label>
          ))}
          {share.method === 'fixed' && <button type="button" className="btn ghost sm" onClick={() => { const even = Math.floor(10000 / recipients.length) / 100; const p: Record<string, number> = {}; recipients.forEach((t, i) => { p[t] = i === 0 ? Math.round((100 - even * (recipients.length - 1)) * 100) / 100 : even }); onChange({ ...share, percents: p }) }}>Fill evenly</button>}
        </fieldset>
      )}
    </li>
  )
}

// ─── Tags ────────────────────────────────────────────────────────────────────────────────────────────────────────

export function TagsView({ engine, project, onProject, period, filters, money, version }: Common) {
  const rules = project.tagRules ?? NO_TAG_RULES
  const settings = project.settings
  const [raw, setRaw] = useState<{ name: string; cost: number }[]>([])
  const [after, setAfter] = useState<Coverage[]>([])
  const [before, setBefore] = useState<Coverage[]>([])
  const [pickedKey, setValueKey] = useState('')
  const [values, setValues] = useState<{ name: string; cost: number }[]>([])
  const keys = useMemo(() => canonicalKeys(raw.map((r) => r.name), rules), [raw, rules])
  const valueKey = pickedKey && keys.includes(pickedKey) ? pickedKey : keys[0] ?? ''

  useEffect(() => {
    let live = true
    void (async () => {
      const r = await rawKeySpend(engine, filters, settings, period)
      const k = canonicalKeys(r.map((x) => x.name), rules)
      const [a, b] = await Promise.all([tagCoverage(engine, filters, settings, period, k, rules), tagCoverage(engine, filters, settings, period, r.map((x) => x.name), NO_TAG_RULES)])
      if (live) { setRaw(r); setAfter(a); setBefore(b) }
    })()
    return () => { live = false }
  }, [engine, version, period, JSON.stringify(filters), JSON.stringify(settings), JSON.stringify(rules)]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (valueKey) void rawValueSpend(engine, filters, settings, period, valueKey, rules).then(setValues) }, [engine, version, period, valueKey, JSON.stringify(filters), JSON.stringify(settings), JSON.stringify(rules)]) // eslint-disable-line react-hooks/exhaustive-deps

  const setRules = (r: TagRules) => { onProject({ ...project, tagRules: r }); track('cost_tag_rule_saved') }
  const merged = new Set(rules.keys.flatMap((r) => r.from))
  const keySuggestions = suggestMerges(raw.filter((k) => !merged.has(k.name)), keyStem)
  const valueSuggestions = suggestMerges(values, valueStem).filter((s) => !rules.values.some((v) => v.key === valueKey && s.from.every((f) => v.from.includes(f.name) || v.to === f.name)))
  const total = after[0]?.total ?? before[0]?.total ?? 0
  const label = monthName(period)

  return (
    <>
      <section className="ce-card" aria-labelledby="ce-cov-h">
        <h2 id="ce-cov-h">Tag coverage, {label}</h2>
        <p className="muted small">The share of usage spend ({money(total)}) carrying each key, with your merge rules applied. Tax, credits and commitment fees usually can’t be tagged, so they aren’t counted.</p>
        {after.length === 0 ? <p>No tags in this month’s usage.</p> : (
          <div className="ce-bars" role="list">
            {after.map((c) => {
              const variants = rules.keys.find((r) => r.to === c.key)?.from ?? [c.key]
              const b = before.filter((x) => x.key === c.key || variants.includes(x.key)).sort((p, q) => q.share - p.share)[0]
              return (
                <div key={c.key} role="listitem" style={{ display: 'contents' }}>
                  <span>{c.key}{rules.keys.some((r) => r.to === c.key) && <span className="muted small"> (merged)</span>}</span>
                  <span className="ce-meter after" aria-hidden="true"><span style={{ width: pct(c.share) }} />{b && b.share < c.share && <i style={{ left: pct(b.share) }} />}</span>
                  <span className="num">{pct(c.share)}</span>
                </div>
              )
            })}
          </div>
        )}
        <p className="muted small">A thin mark shows the coverage before merging, where a merge raised it.</p>
      </section>

      <div className="ce-two">
        <section className="ce-card" aria-labelledby="ce-keys-h">
          <h2 id="ce-keys-h">Key spellings</h2>
          {keySuggestions.length === 0 && rules.keys.length === 0 && <p>No keys look like the same thing spelt differently.</p>}
          {keySuggestions.map((s) => <MergeCard key={s.stem} kind="key" suggestion={s} money={money} total={total} onMerge={(to) => setRules({ ...rules, keys: [...rules.keys, { id: cryptoId(), to, from: s.from.map((f) => f.name) }] })} />)}
          {rules.keys.length > 0 && <h3 className="small">Merged</h3>}
          <ul className="ce-notes">{rules.keys.map((r) => <li key={r.id}><span>{r.from.join(', ')} → <b>{r.to}</b></span><button type="button" className="linkish" onClick={() => setRules({ ...rules, keys: rules.keys.filter((x) => x.id !== r.id) })}>Undo</button></li>)}</ul>
        </section>
        <section className="ce-card" aria-labelledby="ce-vals-h">
          <h2 id="ce-vals-h">Value spellings</h2>
          <label className="ce-inline">Key <select value={valueKey} onChange={(e) => setValueKey(e.target.value)}>{keys.map((k) => <option key={k}>{k}</option>)}</select></label>
          {valueSuggestions.length === 0 && <p>No values of {valueKey || 'this key'} look like the same thing spelt differently.</p>}
          {valueSuggestions.map((s) => <MergeCard key={s.stem} kind="value" suggestion={s} money={money} total={total} onMerge={(to) => setRules({ ...rules, values: [...rules.values, { id: cryptoId(), key: valueKey, to, from: s.from.map((f) => f.name).filter((f) => f !== to) }] })} />)}
          <ul className="ce-notes">{rules.values.filter((v) => v.key === valueKey).map((r) => <li key={r.id}><span>{r.from.join(', ')} → <b>{r.to}</b></span><button type="button" className="linkish" onClick={() => setRules({ ...rules, values: rules.values.filter((x) => x.id !== r.id) })}>Undo</button></li>)}</ul>
          <p className="muted small">Merges apply to coverage, mapping rules and team budgets in this project. Your bills aren’t changed.</p>
        </section>
      </div>
    </>
  )
}

function MergeCard({ kind, suggestion, money, total, onMerge }: { kind: 'key' | 'value'; suggestion: { to: string; from: { name: string; cost: number }[] }; money: (n: number) => string; total: number; onMerge: (to: string) => void }) {
  const [to, setTo] = useState(suggestion.to)
  const sum = suggestion.from.reduce((a, f) => a + f.cost, 0)
  return (
    <div className="ce-rule" style={{ display: 'block', margin: '8px 0' }}>
      <div className="ce-bars">
        {suggestion.from.map((f) => (
          <div key={f.name} style={{ display: 'contents' }}>
            <span><code>{f.name}</code></span>
            <span className="ce-meter" aria-hidden="true"><span style={{ width: total ? pct(f.cost / total) : '0' }} /></span>
            <span className="num">{money(f.cost)}</span>
          </div>
        ))}
        <span>→ <b>{to || '…'}</b></span>
        <span className="ce-meter after" aria-hidden="true"><span style={{ width: total ? pct(Math.min(1, sum / total)) : '0' }} /></span>
        <span className="num">{money(sum)}</span>
      </div>
      <div className="ce-controls" style={{ marginTop: 6 }}>
        <label>Merge into <input type="text" value={to} onChange={(e) => setTo(e.target.value)} aria-label={`Merged ${kind} name`} list={`ce-merge-${suggestion.to}`} /></label>
        <datalist id={`ce-merge-${suggestion.to}`}>{suggestion.from.map((f) => <option key={f.name} value={f.name} />)}</datalist>
        <button type="button" className="btn sm" disabled={!to.trim()} onClick={() => onMerge(to.trim())}>Merge {suggestion.from.length} {kind === 'key' ? 'keys' : 'values'}</button>
      </div>
    </div>
  )
}

// ─── Commitments ─────────────────────────────────────────────────────────────────────────────────────────────────

export function CommitmentsView({ engine, project, onProject, period, filters, money, version }: Common) {
  const [items, setItems] = useState<Commitment[] | null>(null)
  const [cov, setCov] = useState<{ covered: number; onDemand: number; share: number | null } | null>(null)
  const settings = project.settings
  const typed = project.commitmentEnds ?? {}
  useEffect(() => {
    let live = true
    void Promise.all([commitments(engine, filters, settings, period, typed), commitmentCoverage(engine, filters, settings, period)]).then(([c, v]) => { if (live) { setItems(c); setCov(v) } })
    return () => { live = false }
  }, [engine, version, period, JSON.stringify(filters), JSON.stringify(settings), JSON.stringify(typed)]) // eslint-disable-line react-hooks/exhaustive-deps
  const today = new Date().toISOString().slice(0, 10)
  if (!items) return <p aria-busy="true">Working it out…</p>
  if (!items.length) return <section className="ce-card"><h2>Commitments</h2><p>No reservations or savings plans in {monthName(period)}’s bill. If you’re weighing one up, the <Link href="/apps/reservation-breakeven">Reservations &amp; Savings Plan Break-even</Link> tool shows when it pays off.</p></section>
  const used = items.reduce((a, c) => a + c.used, 0)
  const unused = items.reduce((a, c) => a + c.unused, 0)
  const util = used + unused > 0 ? used / (used + unused) : null
  const soon = items.filter((c) => c.ends && daysUntil(c.ends, today) >= 0 && daysUntil(c.ends, today) <= 90)
  return (
    <>
      <section className="ce-gauges" aria-label="Commitments at a glance">
        <div className="ce-gauge"><span className="muted small">Utilisation, {monthName(period)}</span><b>{util == null ? '–' : pct(util)}</b><span className="ce-meter" aria-hidden="true"><span style={{ width: util == null ? 0 : pct(util) }} /></span><span className="muted small">{money(unused)} of commitment went unused</span></div>
        <div className="ce-gauge"><span className="muted small">Covered share</span><b>{cov?.share == null ? '–' : pct(cov.share)}</b><span className="ce-meter" aria-hidden="true"><span style={{ width: cov?.share == null ? 0 : pct(cov.share) }} /></span><span className="muted small">Of usage on services with a commitment, {money(cov?.onDemand ?? 0)} was still on demand</span></div>
        <div className={`ce-gauge`}><span className="muted small">Ending within 90 days</span><b>{soon.length}</b>{soon.length > 0 ? <span className="ce-state warning"><span className="dot" aria-hidden="true" />⚠ {soon.map((c) => `${c.name} on ${c.ends}`).join('; ')}</span> : <span className="muted small">Nothing ending soon</span>}</div>
      </section>
      <CommitmentTimeline items={items} today={today} money={money}
        summary={<p>{items.length} commitment{items.length === 1 ? '' : 's'} in {monthName(period)}. {soon.length ? `${soon.map((c) => `${c.name} ends on ${c.ends}`).join('; ')}: decide whether to renew before then.` : 'None ends in the next 90 days.'} Billing data can show what a commitment covered, not what it could have covered; check your provider’s recommendations before buying more.</p>} />
      {items.some((c) => !c.endsFromBill) && (
        <section className="ce-card">
          <h2>End dates not in the bill</h2>
          <p className="muted small">Azure cost details and FOCUS exports don’t carry commitment end dates. Type them in from your provider’s portal and they’re kept in this project.</p>
          <div className="ce-form">
            {items.filter((c) => !c.endsFromBill).map((c) => <label key={c.id}>{c.name}<input type="date" value={typed[c.id] ?? ''} onChange={(e) => onProject({ ...project, commitmentEnds: { ...typed, [c.id]: e.target.value } })} /></label>)}
          </div>
        </section>
      )}
      <CalendarCard project={project} items={items} />
      <p className="muted small ce-pad-x">Weighing up a renewal or a new commitment? The <Link href="/apps/reservation-breakeven">Reservations &amp; Savings Plan Break-even</Link> tool works out when it pays off.</p>
    </>
  )
}

/** Commitment end dates into the IT Calendar (same browser, its own store) or any calendar app (.ics). */
function CalendarCard({ project, items }: { project: CostProject; items: Commitment[] }) {
  const dates = commitmentDates(project.id, project.name, items)
  const [done, setDone] = useState('')
  if (!dates.length) return null
  const add = async () => {
    try {
      const { saveCustom, listCustom } = await import('@/itcal/ui/store')
      const have = new Map((await listCustom()).map((c) => [c.id, c]))
      const now = new Date().toISOString()
      for (const d of dates) await saveCustom({ ...d, createdAt: have.get(d.id)?.createdAt ?? now, updatedAt: now })
      setDone(`Added ${dates.length} date${dates.length === 1 ? '' : 's'} to your IT Calendar. Adding again updates them rather than doubling up.`)
      track('cost_dates_to_calendar', { count: dates.length })
    } catch { setDone('Couldn’t reach the IT Calendar’s storage in this browser. Download the .ics file instead.') }
  }
  return (
    <section className="ce-card" aria-labelledby="ce-cal-h">
      <h2 id="ce-cal-h">End dates in your calendar</h2>
      <p className="muted small">{dates.length} commitment{dates.length === 1 ? ' has' : 's have'} an end date. Put {dates.length === 1 ? 'it' : 'them'} next to your other contract dates so the renewal decision doesn’t sneak up on you.</p>
      <div className="ce-controls">
        <button type="button" className="btn sm" onClick={() => void add()}>Add to my IT Calendar</button>
        <button type="button" className="btn ghost sm" onClick={() => { download(`commitment-end-dates.ics`, commitmentIcs(project.name, dates), 'text/calendar;charset=utf-8'); track('cost_dates_ics') }}>Download .ics (reminders 90 and 30 days before)</button>
      </div>
      {done && <p className="small" role="status">{done} {done.startsWith('Added') && <Link href="/studio/it-calendar">Open the IT Calendar</Link>}</p>}
    </section>
  )
}

// ─── Budgets ─────────────────────────────────────────────────────────────────────────────────────────────────────

const STATUS_WORD = { good: 'On track', warning: 'Getting close', critical: 'Heading over' } as const
const statusWord = (st: keyof typeof STATUS_WORD, spent: number, monthly: number) => (st === 'critical' && spent > monthly ? 'Over budget' : STATUS_WORD[st])

export function BudgetsView({ engine, project, onProject, period, filters, money, version }: Common) {
  const budgets = project.budgets ?? []
  const maps = project.maps ?? []
  const tags = project.tagRules ?? NO_TAG_RULES
  const settings = project.settings
  const [rows, setRows] = useState<{ b: Budget; spent: number; forecast: number; actual: Day[]; projected: Day[]; days: number }[]>([])
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    void (async () => {
      const out = []
      for (const b of budgets) {
        const f = { ...filters, sql: scopeWhere(b.scope, maps, tags) }
        const [t, cur, hist] = await Promise.all([periodTotal(engine, f, settings, period), dailySeries(engine, f, settings, period), allDays(engine, f, settings)])
        const fc = forecastMonth(hist.filter((d) => d.day <= (cur.at(-1)?.day ?? `${period}-31`)), period)
        const spent = Number(t[0]?.total ?? 0)
        const run = cumulative(cur)
        const base = run.at(-1)?.cost ?? 0
        let acc = base
        const projected = fc.complete ? [] : fc.projected.map((d) => ({ day: d.day, cost: (acc += d.cost) }))
        const [y, m] = period.split('-').map(Number) as [number, number]
        out.push({ b, spent, forecast: fc.complete ? spent : spent + Math.max(0, fc.total - fc.observed), actual: run, projected, days: new Date(Date.UTC(y, m, 0)).getUTCDate() })
      }
      if (live) setRows(out)
    })()
    return () => { live = false }
  }, [engine, version, period, JSON.stringify(budgets), JSON.stringify(filters), JSON.stringify(settings), JSON.stringify(maps), JSON.stringify(tags)]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = (b: Budget) => { onProject({ ...project, budgets: [...budgets, b] }); setOpen(b.id); track('cost_budget_created') }
  const shown = rows.find((r) => r.b.id === open) ?? rows[0]
  const scopeLabel = (s: BudgetScope) => (s.kind === 'all' ? 'Everything in view' : s.kind === 'dimension' ? `${DIMENSION_LABEL[s.dim]}: ${s.value}` : `${maps.find((m) => m.id === s.mapId)?.name ?? 'Mapping'}: ${s.value}`)
  return (
    <>
      <section className="ce-card">
        <h2>Budgets for {monthName(period)}</h2>
        {rows.length === 0 && <p>No budgets yet. A budget is a monthly amount for everything in view, an account or service, or a team from your mapping. Amber and red levels are only highlights here; nothing is sent anywhere. To set real alerts in your cloud, the <Link href="/apps/budget-alert-generator">Cloud Budget &amp; Alert Generator</Link> writes them as code.</p>}
        {rows.length > 0 && (
          <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Budgets">
            <table className="ce-table">
              <thead><tr><th scope="col">Budget</th><th scope="col">Scope</th><th scope="col" className="num">Monthly</th><th scope="col" className="num">Spent</th><th scope="col" className="num">Month-end estimate</th><th scope="col">Status</th><th scope="col"><span className="ce-sr">Actions</span></th></tr></thead>
              <tbody>{rows.map(({ b, spent, forecast }) => { const s = budgetStatus(spent, forecast, b); return (
                <tr key={b.id}>
                  <th scope="row"><button type="button" className="linkish" aria-pressed={shown?.b.id === b.id} onClick={() => setOpen(b.id)}>{b.name}</button></th>
                  <td>{scopeLabel(b.scope)}</td><td className="num">{money(b.monthly)}</td><td className="num">{money(spent)} ({Math.round(s.used)}%)</td><td className="num">{money(forecast)} ({Math.round(s.projected)}%)</td>
                  <td><span className={`ce-state ${s.status}`}><span className="dot" aria-hidden="true" />{s.status === 'good' ? '✓' : '⚠'} {statusWord(s.status, spent, b.monthly)}</span></td>
                  <td><button type="button" className="btn ghost sm" onClick={() => onProject({ ...project, budgets: budgets.filter((x) => x.id !== b.id) })} aria-label={`Delete budget ${b.name}`}>✕</button></td>
                </tr>) })}</tbody>
            </table>
          </div>
        )}
        <BudgetForm engine={engine} project={project} onAdd={add} />
      </section>
      {shown && (
        <BudgetBurn title={`${shown.b.name}: running total for ${monthName(period)}`} actual={shown.actual} projected={shown.projected} budget={shown.b.monthly} amber={shown.b.amber} days={shown.days} money={money}
          summary={<p>{money(shown.spent)} spent of {money(shown.b.monthly)}. {shown.projected.length ? `At this rate the month ends at about ${money(shown.forecast)}.` : 'The month is complete.'} Status: {statusWord(budgetStatus(shown.spent, shown.forecast, shown.b).status, shown.spent, shown.b.monthly)}.</p>} />
      )}
    </>
  )
}

function BudgetForm({ engine, project, onAdd }: { engine: SqlEngine; project: CostProject; onAdd: (b: Budget) => void }) {
  const [name, setName] = useState('')
  const [monthly, setMonthly] = useState('')
  const [kind, setKind] = useState<'all' | Dimension | string>('all')
  const [value, setValue] = useState('')
  const [amber, setAmber] = useState(80)
  const [red, setRed] = useState(100)
  const [dimOptions, setDimOptions] = useState<{ kind: string; values: string[] }>({ kind: '', values: [] })
  const maps = project.maps ?? []
  const map = maps.find((m) => `map:${m.id}` === kind)
  const isDim = kind !== 'all' && !kind.startsWith('map:')
  useEffect(() => { if (isDim) void filterOptions(engine, kind as Dimension, project.settings).then((values) => setDimOptions({ kind, values })) }, [kind]) // eslint-disable-line react-hooks/exhaustive-deps
  const options = map ? [...new Set(map.rules.map((r) => r.target.trim()).filter(Boolean)), UNMAPPED] : isDim && dimOptions.kind === kind ? dimOptions.values : []
  const ok = name.trim() && Number(monthly) > 0 && (kind === 'all' || value) && amber > 0 && red >= amber
  const submit = () => {
    if (!ok) return
    const scope: BudgetScope = kind === 'all' ? { kind: 'all' } : kind.startsWith('map:') ? { kind: 'map', mapId: kind.slice(4), value } : { kind: 'dimension', dim: kind as Dimension, value }
    onAdd({ id: cryptoId(), name: name.trim(), monthly: Number(monthly), scope, amber, red })
    setName(''); setMonthly(''); setValue('')
  }
  return (
    <form className="ce-form" onSubmit={(e) => { e.preventDefault(); submit() }} aria-label="Add a budget">
      <label>Name<input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Platform team" /></label>
      <label>Monthly amount<input type="number" min={0} step="any" value={monthly} onChange={(e) => setMonthly(e.target.value)} /></label>
      <label>For<select value={kind} onChange={(e) => { setKind(e.target.value); setValue('') }}><option value="all">Everything in view</option>{(['account', 'service', 'provider', 'region'] as Dimension[]).map((d) => <option key={d} value={d}>One {DIMENSION_LABEL[d].toLowerCase()}</option>)}{maps.map((m) => <option key={m.id} value={`map:${m.id}`}>One {m.name.toLowerCase() || 'mapped target'}</option>)}</select></label>
      {kind !== 'all' && <label>Which<select value={value} onChange={(e) => setValue(e.target.value)}><option value="">Choose…</option>{options.map((o) => <option key={o}>{o}</option>)}</select></label>}
      <label>Amber at %<input type="number" min={1} max={500} value={amber} onChange={(e) => setAmber(Number(e.target.value))} /></label>
      <label>Red at %<input type="number" min={1} max={500} value={red} onChange={(e) => setRed(Number(e.target.value))} /></label>
      <button type="submit" className="btn" disabled={!ok}>Add budget</button>
    </form>
  )
}

// ─── Unit costs ──────────────────────────────────────────────────────────────────────────────────────────────────

export function UnitCostsView({ engine, project, onProject, filters, money, version }: Common) {
  const metrics = project.metrics ?? []
  const [sel, setSel] = useState<string | null>(null)
  const [costs, setCosts] = useState<{ period: string; cost: number }[]>([])
  const [note, setNote] = useState('')
  const m = metrics.find((x) => x.id === sel) ?? metrics[0]
  useEffect(() => { void monthlyTotals(engine, filters, project.settings).then(setCosts) }, [engine, version, JSON.stringify(filters), JSON.stringify(project.settings)]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = (x: Metric) => onProject({ ...project, metrics: metrics.map((y) => (y.id === x.id ? x : y)) })
  const add = () => { const x: Metric = { id: cryptoId(), name: 'Orders', unit: 'order', values: {} }; onProject({ ...project, metrics: [...metrics, x] }); setSel(x.id); track('cost_metric_added') }
  const importCsv = async (file: File) => {
    if (!m) return
    const { values, skipped } = parseMetricCsv(await file.text())
    save({ ...m, values: { ...m.values, ...values } })
    setNote(`Read ${Object.keys(values).length} month${Object.keys(values).length === 1 ? '' : 's'}${skipped ? `; ${skipped} line${skipped === 1 ? '' : 's'} couldn’t be read` : ''}.`)
  }
  const rows = m ? unitCosts(costs, m).map((r) => ({ ...r, label: monthName(r.period) })) : []
  const first = rows[0]
  const last = rows.at(-1)
  const change = first && last && rows.length > 1 ? (last.perUnit - first.perUnit) / first.perUnit : null
  return (
    <>
      <section className="ce-card">
        <div className="ce-card-head">
          <h2>Unit costs</h2>
          <div className="ce-controls">
            {metrics.length > 1 && <label>Metric <select value={m?.id} onChange={(e) => setSel(e.target.value)}>{metrics.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
            <button type="button" className="btn ghost sm" onClick={add}>Add a metric</button>
          </div>
        </div>
        {!m ? <p>Cost per order, per customer or per transaction tells you whether spend is growing faster than the business. Add a metric and type in a number for each month, or import a CSV with a month (or date) and a number on each line. For what-if planning, the <Link href="/apps/unit-economics-calculator">Cloud Unit Economics Calculator</Link> projects unit cost as volume changes.</p> : (
          <>
            <div className="ce-form">
              <label>Metric name<input type="text" value={m.name} onChange={(e) => save({ ...m, name: e.target.value })} /></label>
              <label>One unit is a…<input type="text" value={m.unit} onChange={(e) => save({ ...m, unit: e.target.value })} /></label>
              <label>Import CSV<input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importCsv(f); e.target.value = '' }} /></label>
              <button type="button" className="btn ghost sm" onClick={() => onProject({ ...project, metrics: metrics.filter((x) => x.id !== m.id) })}>Delete metric</button>
            </div>
            {note && <p className="muted small" role="status">{note}</p>}
            <div className="ce-form" role="group" aria-label={`${m.name} by month`}>
              {costs.map((c) => <label key={c.period}>{monthName(c.period)}<input type="number" min={0} step="any" value={m.values[c.period] ?? ''} onChange={(e) => save({ ...m, values: { ...m.values, [c.period]: Number(e.target.value) } })} /></label>)}
            </div>
            <p className="muted small">Your metric is kept in this project in this browser. It isn’t billing data and is never sent anywhere.</p>
          </>
        )}
      </section>
      {m && rows.length > 0 && (
        <UnitCostChart title={`Cost per ${m.unit} by month`} rows={rows} unit={m.unit} money={money}
          summary={<p>{last!.label}: {money(last!.cost)} for {last!.units.toLocaleString('en-GB')} {m.unit}s, {last!.perUnit >= 0.1 ? money(last!.perUnit) : last!.perUnit.toPrecision(3)} per {m.unit}.{change !== null ? ` That’s ${change >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(change * 1000) / 10)}% since ${first!.label}.` : ''}</p>} />
      )}
    </>
  )
}
