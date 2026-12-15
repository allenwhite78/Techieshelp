'use client'
import { useState } from 'react'
import { Field, OutputBox } from './kit'
import {
  CARD_GROUPS, CARD_LABEL, CONTAINERS, DASH_EXAMPLES, ENERGY, FEATURES, SCREENS, card, cardYaml, dashboardChecks, dashboardYaml, normaliseView, vis,
  type Card, type Feature, type Section, type View, type Vis,
} from './HomeAssistant.dashboard.logic'
import { unknownIn } from './HomeAssistant.paste.logic'

const TOOL = 'home-assistant-yaml'
const MAX_DEPTH = 2

function In({ v, on, ph, mono = true, w, label }: { v: string; on: (x: string) => void; ph: string; mono?: boolean; w?: number; label?: string }) {
  return <input aria-label={label ?? ph} className={mono ? 'mono' : undefined} style={w ? { maxWidth: w } : undefined} value={v} placeholder={ph} list={/entit/i.test(`${ph} ${label ?? ''}`) ? 'ha-entities' : undefined} onChange={(e) => on(e.target.value)} />
}
function Area({ v, on, ph, label, rows = 2 }: { v: string; on: (x: string) => void; ph: string; label: string; rows?: number }) {
  return <textarea aria-label={label} className="mono ha-area" rows={rows} value={v} placeholder={ph} spellCheck={false} onChange={(e) => on(e.target.value)} />
}
const Del = ({ on, what }: { on: () => void; what: string }) => <button type="button" className="btn ghost sm" aria-label={`Remove ${what}`} onClick={on}>✕</button>
const Check = ({ v, on, label }: { v: boolean; on: (b: boolean) => void; label: string }) => <label className="ha-check"><input type="checkbox" checked={v} onChange={(e) => on(e.target.checked)} /> {label}</label>

function VisList({ list, on, what }: { list: Vis[]; on: (l: Vis[]) => void; what: string }) {
  const up = (i: number, p: Partial<Vis>) => on(list.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <div className="ha-list">
      {list.map((v, i) => (
        <div key={i} className="ha-row">
          <select aria-label={`${what} type`} value={v.kind} onChange={(e) => up(i, { kind: e.target.value as Vis['kind'] })}>
            <option value="state">Entity is (not) a state</option><option value="numeric_state">Number above/below</option><option value="screen">Screen size</option><option value="user">User</option>
          </select>
          {(v.kind === 'state' || v.kind === 'numeric_state') && <In v={v.entity} on={(x) => up(i, { entity: x })} ph="entity_id" w={220} label="Condition entity" />}
          {v.kind === 'state' && <><Check v={v.not} on={(b) => up(i, { not: b })} label="not" /><In v={v.state} on={(x) => up(i, { state: x })} ph="state" w={110} label="Condition state" /></>}
          {v.kind === 'numeric_state' && <><In v={v.above} on={(x) => up(i, { above: x })} ph="above" w={80} label="Above" /><In v={v.below} on={(x) => up(i, { below: x })} ph="below" w={80} label="Below" /></>}
          {v.kind === 'screen' && <select aria-label="Screen size" value={SCREENS.some(([q]) => q === v.media) ? v.media : ''} onChange={(e) => up(i, { media: e.target.value })}>{SCREENS.map(([q, l]) => <option key={q} value={q}>{l}</option>)}{!SCREENS.some(([q]) => q === v.media) && <option value="">Custom</option>}</select>}
          {v.kind === 'user' && <In v={v.users} on={(x) => up(i, { users: x })} ph="user IDs, comma-separated" label="User IDs" />}
          <Del on={() => on(list.filter((_, k) => k !== i))} what={what} />
        </div>
      ))}
      <button type="button" className="btn ghost sm" onClick={() => on([...list, vis({})])}>+ {what}</button>
    </div>
  )
}

function FeatureList({ list, on }: { list: Feature[]; on: (l: Feature[]) => void }) {
  const up = (i: number, p: Partial<Feature>) => on(list.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <div className="ha-list">
      {list.map((f, i) => {
        const spec = FEATURES.find((x) => x.type === f.type)
        return (
          <div key={i} className="ha-row">
            <select aria-label="Feature" value={f.type} onChange={(e) => up(i, { type: e.target.value })}>{FEATURES.map((x) => <option key={x.type} value={x.type}>{x.type}</option>)}</select>
            {spec?.listKey && <In v={f.list} on={(x) => up(i, { list: x })} ph={`${spec.listKey}${spec.required ? '' : ' (optional)'}, comma-separated`} label={`Feature ${spec.listKey}`} />}
            <Del on={() => on(list.filter((_, k) => k !== i))} what="feature" />
          </div>
        )
      })}
      <button type="button" className="btn ghost sm" onClick={() => on([...list, { type: 'toggle', list: '' }])}>+ Feature</button>
    </div>
  )
}

function CardEditor({ c, on, onDel, depth, sections }: { c: Card; on: (p: Partial<Card>) => void; onDel: () => void; depth: number; sections: boolean }) {
  const [more, setMore] = useState(false)
  const k = c.kind
  const has = (...ks: Card['kind'][]) => ks.includes(k)
  return (
    <div className="ha-card">
      <div className="ha-row">
        <select aria-label="Card type" value={k} onChange={(e) => on({ kind: e.target.value as Card['kind'] })}>
          {CARD_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{g.kinds.filter(([x]) => depth < MAX_DEPTH || !CONTAINERS.includes(x)).map(([x, l]) => <option key={x} value={x}>{l}</option>)}</optgroup>)}
        </select>
        {has('tile', 'button', 'gauge', 'sensor', 'thermostat', 'light', 'media-control', 'weather-forecast') && <In v={c.entity} on={(x) => on({ entity: x })} ph={k === 'button' ? 'entity_id (optional)' : 'entity_id'} w={260} label="Entity" />}
        {has('tile', 'button', 'gauge', 'sensor', 'thermostat', 'light', 'weather-forecast') && <In v={c.name} on={(x) => on({ name: x })} ph="Name (optional)" mono={false} w={170} label="Card name" />}
        {has('entities', 'glance', 'history-graph', 'statistics-graph', 'map', 'markdown', 'vertical-stack', 'horizontal-stack', 'grid') && <In v={c.title} on={(x) => on({ title: x })} ph="Title (optional)" mono={false} w={200} label="Card title" />}
        {k === 'energy' && <select aria-label="Energy card" value={c.energyType} onChange={(e) => on({ energyType: e.target.value })}>{ENERGY.map((x) => <option key={x}>{x}</option>)}</select>}
        <Del on={onDel} what="card" />
      </div>

      {has('entities', 'glance', 'history-graph', 'statistics-graph', 'map') && <Area v={c.entities} on={(x) => on({ entities: x })} ph="Entities, comma or one per line" label="Entities" />}
      {k === 'markdown' && <Area v={c.content} on={(x) => on({ content: x })} ph="Markdown text; templates such as {{ states('sensor.x') }} work" label="Markdown content" rows={3} />}
      {k === 'picture-elements' && <><In v={c.image} on={(x) => on({ image: x })} ph="/local/floorplan.png" label="Image URL" /><Area v={c.elements} on={(x) => on({ elements: x })} ph={'light.lounge 30% 40%\nlight.kitchen 70% 40%'} label="Elements: entity, left %, top % per line" /></>}

      <div className="ha-row">
        {k === 'tile' && <><In v={c.color} on={(x) => on({ color: x })} ph="colour (optional)" w={140} label="Tile colour" /><Check v={c.vertical} on={(b) => on({ vertical: b })} label="vertical" /><Check v={c.hideState} on={(b) => on({ hideState: b })} label="hide state" /></>}
        {k === 'gauge' && <><In v={c.min} on={(x) => on({ min: x })} ph="min" w={70} label="Gauge minimum" /><In v={c.max} on={(x) => on({ max: x })} ph="max" w={80} label="Gauge maximum" /><In v={c.unit} on={(x) => on({ unit: x })} ph="unit" w={70} label="Gauge unit" />
          <In v={c.green} on={(x) => on({ green: x })} ph="green from" w={100} label="Green from" /><In v={c.yellow} on={(x) => on({ yellow: x })} ph="yellow from" w={100} label="Yellow from" /><In v={c.red} on={(x) => on({ red: x })} ph="red from" w={90} label="Red from" /><Check v={c.needle} on={(b) => on({ needle: b })} label="needle" /></>}
        {(k === 'history-graph' || k === 'sensor' || k === 'map') && <label className="ha-for">Hours <input aria-label="Hours to show" className="mono" value={c.hours} onChange={(e) => on({ hours: e.target.value })} /></label>}
        {k === 'sensor' && <select aria-label="Graph" value={c.chartType === 'none' ? 'none' : 'line'} onChange={(e) => on({ chartType: e.target.value })}><option value="line">with a line graph</option><option value="none">no graph</option></select>}
        {k === 'statistics-graph' && <>
          <select aria-label="Period" value={c.period} onChange={(e) => on({ period: e.target.value })}>{['5minute', 'hour', 'day', 'week', 'month', 'year'].map((x) => <option key={x}>{x}</option>)}</select>
          <label className="ha-for">Days <input aria-label="Days to show" className="mono" value={c.days} onChange={(e) => on({ days: e.target.value })} /></label>
          <In v={c.statTypes} on={(x) => on({ statTypes: x })} ph="mean, min, max" w={170} label="Statistic types" />
          <select aria-label="Chart type" value={c.chartType} onChange={(e) => on({ chartType: e.target.value })}>{['line', 'bar', 'line-stack', 'bar-stack'].map((x) => <option key={x}>{x}</option>)}</select></>}
        {k === 'button' && <><select aria-label="Tap action" value={c.tap} onChange={(e) => on({ tap: e.target.value as Card['tap'] })}><option value="default">tap: default</option><option value="toggle">tap: toggle</option><option value="more-info">tap: more info</option><option value="navigate">tap: go to a page</option><option value="none">tap: nothing</option></select>
          {c.tap === 'navigate' && <In v={c.path} on={(x) => on({ path: x })} ph="/lovelace/energy" w={180} label="Navigation path" />}<In v={c.icon} on={(x) => on({ icon: x })} ph="mdi:…" w={130} label="Button icon" />{c.entity && <Check v={c.showState} on={(b) => on({ showState: b })} label="show state" />}</>}
        {k === 'weather-forecast' && <><select aria-label="Forecast type" value={c.forecastType} onChange={(e) => on({ forecastType: e.target.value })}><option>daily</option><option>hourly</option><option>twice_daily</option></select><Check v={c.showCurrent} on={(b) => on({ showCurrent: b })} label="current" /><Check v={c.showForecast} on={(b) => on({ showForecast: b })} label="forecast" /></>}
        {k === 'map' && <><In v={c.zoom} on={(x) => on({ zoom: x })} ph="zoom" w={70} label="Default zoom" /><select aria-label="Map theme" value={c.themeMode} onChange={(e) => on({ themeMode: e.target.value })}><option value="auto">theme: auto</option><option value="light">light</option><option value="dark">dark</option></select></>}
        {(k === 'grid' || k === 'glance') && <label className="ha-for">Columns <input aria-label="Columns" className="mono" value={c.columns} onChange={(e) => on({ columns: e.target.value })} /></label>}
        {k === 'grid' && <Check v={c.square} on={(b) => on({ square: b })} label="square" />}
      </div>

      {(k === 'tile' || k === 'thermostat') && <><span className="ha-label">Features</span><FeatureList list={c.features} on={(l) => on({ features: l })} /></>}
      {k === 'conditional' && <><span className="ha-label">Show when all are true</span><VisList list={c.conditions} on={(l) => on({ conditions: l })} what="condition" /></>}
      {CONTAINERS.includes(k) && (
        <div className="ha-nest">
          <span className="ha-label">{k === 'conditional' ? 'Card to show' : 'Cards'}</span>
          <CardList list={k === 'conditional' ? c.cards.slice(0, 1) : c.cards} on={(l) => on({ cards: l })} depth={depth + 1} sections={false} max={k === 'conditional' ? 1 : undefined} />
        </div>
      )}

      <details className="ha-more" open={more} onToggle={(e) => setMore((e.target as HTMLDetailsElement).open)}>
        <summary>Visibility{sections && depth === 0 ? ' and size' : ''}{c.visibility.length ? ` (${c.visibility.length})` : ''}</summary>
        <VisList list={c.visibility} on={(l) => on({ visibility: l })} what="visibility condition" />
        {sections && depth === 0 && <div className="ha-row"><label className="ha-for">Width (1–12 columns) <input aria-label="Grid columns" className="mono" value={c.gridCols} placeholder="auto" onChange={(e) => on({ gridCols: e.target.value })} /></label><label className="ha-for">Rows <input aria-label="Grid rows" className="mono" value={c.gridRows} placeholder="auto" onChange={(e) => on({ gridRows: e.target.value })} /></label></div>}
        <OutputBox tool={TOOL} label="This card" value={cardYaml(c)} filename="card.yaml" mime="text/yaml" minRows={4} />
      </details>
    </div>
  )
}

function CardList({ list, on, depth, sections, max }: { list: Card[]; on: (l: Card[]) => void; depth: number; sections: boolean; max?: number }) {
  return (
    <div className="ha-list">
      {list.map((c, i) => <CardEditor key={i} c={c} depth={depth} sections={sections} on={(p) => on(list.map((x, k) => (k === i ? { ...x, ...p } : x)))} onDel={() => on(list.filter((_, k) => k !== i))} />)}
      {(max === undefined || list.length < max) && <button type="button" className="btn ghost sm" onClick={() => on([...list, card({ kind: 'tile' })])}>+ Card</button>}
    </div>
  )
}

/** A rough layout preview: boxes, not a copy of Home Assistant's look. */
function PreviewCard({ c }: { c: Card }) {
  const label = c.kind === 'energy' ? c.energyType : CARD_LABEL[c.kind]
  const what = c.name || c.title || c.entity || (c.entities.split(/,|\n/)[0] ?? '').trim()
  if (c.kind === 'vertical-stack' || c.kind === 'horizontal-stack' || c.kind === 'grid' || c.kind === 'conditional') {
    return (
      <div className={`ha-pv-card ha-pv-box${c.visibility.length || c.kind === 'conditional' ? ' ha-pv-cond' : ''}`}>
        <span className="ha-pv-kind">{label}{c.kind === 'conditional' ? ' (when…)' : ''}</span>
        <div className={c.kind === 'vertical-stack' || c.kind === 'conditional' ? 'ha-pv-col' : 'ha-pv-row'} style={c.kind === 'grid' ? { display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, Math.min(6, Number(c.columns) || 3))}, 1fr)` } : undefined}>
          {c.cards.map((x, i) => <PreviewCard key={i} c={x} />)}
        </div>
      </div>
    )
  }
  const span = Math.max(1, Math.min(12, Number(c.gridCols) || (c.kind === 'tile' || c.kind === 'button' ? 6 : 12)))
  return (
    <div className={`ha-pv-card${c.visibility.length ? ' ha-pv-cond' : ''}`} style={{ gridColumn: `span ${span}` }}>
      <span className="ha-pv-kind">{label}</span>
      {what && <span className="ha-pv-what">{what}</span>}
      {c.features.length > 0 && <span className="ha-pv-feat">{c.features.map((f) => f.type).join(' · ')}</span>}
    </div>
  )
}
function Preview({ v }: { v: View }) {
  return (
    <figure className="ha-pv" aria-label="Layout preview: boxes show where each card goes">
      <div className={v.type === 'sections' ? 'ha-pv-sections' : 'ha-pv-masonry'}>
        {v.sections.map((s, i) => (
          <div key={i} className="ha-pv-section">
            {v.type === 'sections' && s.title && <strong className="ha-pv-title">{s.title}</strong>}
            <div className="ha-pv-grid">{s.cards.map((c, k) => <PreviewCard key={k} c={c} />)}</div>
          </div>
        ))}
      </div>
      <figcaption className="muted small">Layout preview. Dashed boxes have visibility conditions. It shows where cards go, not how Home Assistant draws them.</figcaption>
    </figure>
  )
}

export function DashboardTab({ value, onChange, known = [] }: { value: View | undefined; onChange: (v: View) => void; known?: string[] }) {
  const v = normaliseView(value ?? DASH_EXAMPLES[0]!.v)
  const set = (p: Partial<View>) => onChange({ ...v, ...p })
  const upS = (i: number, p: Partial<Section>) => set({ sections: v.sections.map((s, k) => (k === i ? { ...s, ...p } : s)) })
  return (
    <>
      <Field label="Start from">{(id) => <select id={id} value="" onChange={(e) => { const x = DASH_EXAMPLES.find((y) => y.key === e.target.value); if (x) onChange(x.v) }}><option value="">Choose one of {DASH_EXAMPLES.length} example dashboards…</option>{DASH_EXAMPLES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>}</Field>
      <div className="tool-grid">
        <Field label="View title">{(id) => <input id={id} value={v.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
        <Field label="View type">{(id) => <select id={id} value={v.type} onChange={(e) => set({ type: e.target.value as View['type'] })}><option value="sections">Sections (the default)</option><option value="masonry">Masonry</option><option value="panel">Panel (one card, full width)</option></select>}</Field>
        <Field label="Path" hint="The end of the view’s URL">{(id) => <input id={id} className="mono" value={v.path} placeholder={(v.title || 'home').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')} onChange={(e) => set({ path: e.target.value })} />}</Field>
        <Field label="Icon" hint="mdi:… (optional)">{(id) => <input id={id} className="mono" value={v.icon} onChange={(e) => set({ icon: e.target.value })} />}</Field>
        {v.type === 'sections' && <Field label="Max columns" hint="Sections side by side on wide screens">{(id) => <input id={id} className="mono" value={v.maxColumns} onChange={(e) => set({ maxColumns: e.target.value })} />}</Field>}
      </div>

      {v.sections.map((s, i) => (
        <div key={i} className="ha-section">
          <div className="ha-row">
            <h3>{v.type === 'sections' ? `Section ${i + 1}` : 'Cards'}</h3>
            {v.type === 'sections' && <In v={s.title} on={(x) => upS(i, { title: x })} ph="Heading (optional)" mono={false} w={240} label={`Section ${i + 1} heading`} />}
            {v.sections.length > 1 && <Del on={() => set({ sections: v.sections.filter((_, k) => k !== i) })} what={`section ${i + 1}`} />}
          </div>
          <CardList list={s.cards} on={(l) => upS(i, { cards: l })} depth={0} sections={v.type === 'sections'} />
        </div>
      ))}
      {v.type === 'sections' && <button type="button" className="btn ghost sm" onClick={() => set({ sections: [...v.sections, { title: '', cards: [card({})] }] })}>+ Section</button>}
      {v.type !== 'sections' && v.sections.length === 0 && <button type="button" className="btn ghost sm" onClick={() => set({ sections: [{ title: '', cards: [card({})] }] })}>+ Card</button>}

      <h3>Preview</h3>
      <Preview v={v} />

      <h3>Checks</h3>
      <ul className="itb-checks">{[...(unknownIn(dashboardYaml(v), known).length ? [{ level: 'warn', text: `Not in your entity list: ${unknownIn(dashboardYaml(v), known).slice(0, 10).join(', ')}.` }] : []), ...dashboardChecks(v)].map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
      <OutputBox tool={TOOL} label="Dashboard (raw configuration editor)" value={dashboardYaml(v)} filename="dashboard.yaml" mime="text/yaml" minRows={14} />
    </>
  )
}
