'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps, SourceLinks } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, LAST_CHECKED, SOURCES, PRESETS, anthropic, checks, example, gemini, jsonSchema, mcp, openaiChat, openaiResponses, p, typescript, validate, type PType, type Param, type Tool } from './ToolSchema.logic'

const TOOL = 'tool-schema-builder'
const TYPES: PType[] = ['string', 'integer', 'number', 'boolean', 'array', 'object']
type Out = 'openai' | 'responses' | 'anthropic' | 'gemini' | 'mcp' | 'schema' | 'ts'

function Row({ x, onChange, onRemove, nested }: { x: Param; onChange: (x: Param) => void; onRemove: () => void; nested?: boolean }) {
  const up = (q: Partial<Param>) => onChange({ ...x, ...q })
  const rangeLabel = x.type === 'string' ? 'length' : x.type === 'array' ? 'items' : 'value'
  return (
    <div className={`ts-param${nested ? ' nested' : ''}`}>
      <div className="ts-main">
        <input aria-label="Parameter name" className="mono" value={x.name} placeholder="name" onChange={(e) => up({ name: e.target.value })} />
        <select aria-label="Type" value={x.type} onChange={(e) => up({ type: e.target.value as PType })}>{TYPES.filter((t) => !nested || t !== 'object').map((t) => <option key={t}>{t}</option>)}</select>
        <input aria-label="Description" value={x.description} placeholder="What it is, units, format" onChange={(e) => up({ description: e.target.value })} />
        <label className="ts-req"><input type="checkbox" checked={x.required} onChange={(e) => up({ required: e.target.checked })} /> required</label>
        <button type="button" className="btn ghost sm" aria-label={`Remove ${x.name}`} onClick={onRemove}>✕</button>
      </div>
      {x.type !== 'boolean' && x.type !== 'object' && (
        <div className="ts-extra">
          {(x.type === 'string' || x.type === 'integer' || x.type === 'number') && <input aria-label="Allowed values" value={x.enumValues} placeholder="allowed values: a, b, c" onChange={(e) => up({ enumValues: e.target.value })} />}
          {x.type === 'array' && <select aria-label="Item type" value={x.items} onChange={(e) => up({ items: e.target.value as Param['items'] })}>{(['string', 'integer', 'number', 'boolean'] as const).map((t) => <option key={t} value={t}>items: {t}</option>)}</select>}
          <input aria-label={`Minimum ${rangeLabel}`} className="mono" value={x.min} placeholder={`min ${rangeLabel}`} onChange={(e) => up({ min: e.target.value })} />
          <input aria-label={`Maximum ${rangeLabel}`} className="mono" value={x.max} placeholder={`max ${rangeLabel}`} onChange={(e) => up({ max: e.target.value })} />
          {x.type === 'string' && <select aria-label="Format" value={x.format} onChange={(e) => up({ format: e.target.value })}><option value="">no format</option><option>email</option><option>date</option><option>date-time</option><option>uri</option><option>uuid</option></select>}
          {x.type === 'string' && <input aria-label="Pattern" className="mono" value={x.pattern} placeholder="regex pattern" onChange={(e) => up({ pattern: e.target.value })} />}
        </div>
      )}
      {x.type === 'object' && (
        <div className="ts-children">
          {x.children.map((c, i) => <Row key={i} x={c} nested onChange={(n) => up({ children: x.children.map((q, k) => (k === i ? n : q)) })} onRemove={() => up({ children: x.children.filter((_, k) => k !== i) })} />)}
          <button type="button" className="btn ghost sm" onClick={() => up({ children: [...x.children, p('', 'string', '')] })}>+ Add a field</button>
        </div>
      )}
    </div>
  )
}

export default function ToolSchema(_: ToolProps) {
  const [t, setT, clear] = useLocalDraft<Tool>(TOOL, EMPTY)
  const [out, setOut] = useState<Out>('openai')
  const [call, setCall] = useState('')
  const set = (q: Partial<Tool>) => setT({ ...t, ...q })
  const c = checks(t)
  const v = call.trim() ? validate(t, call) : null
  const outputs: Record<Out, { label: string; value: unknown; file: string }> = {
    openai: { label: 'OpenAI Chat Completions: tools[]', value: openaiChat(t), file: 'openai-tool.json' },
    responses: { label: 'OpenAI Responses API: tools[]', value: openaiResponses(t), file: 'openai-responses-tool.json' },
    anthropic: { label: 'Anthropic Messages API: tools[]', value: anthropic(t), file: 'anthropic-tool.json' },
    gemini: { label: 'Gemini API: tools[]', value: gemini(t), file: 'gemini-tool.json' },
    mcp: { label: 'MCP server: tools/list entry', value: mcp(t), file: 'mcp-tool.json' },
    schema: { label: 'JSON Schema (draft 2020-12)', value: jsonSchema(t), file: `${t.name || 'tool'}.schema.json` },
    ts: { label: 'TypeScript', value: typescript(t), file: `${t.name || 'tool'}.ts` },
  }
  const o = outputs[out]
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setT(PRESETS[0].tool); setCall('') }} onClear={() => { clear(); setCall('') }}>
        <select aria-label="Start from an example" value="" onChange={(e) => { const x = PRESETS.find((q) => q.key === e.target.value); if (x) { setT(x.tool); setCall('') } }}><option value="">Start from an example…</option>{PRESETS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
      </ToolBar>
      <div className="tool-grid">
        <Field label="Tool name" hint="snake_case verb_noun, e.g. create_incident">{(id) => <input id={id} className="mono" value={t.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Check label="OpenAI strict mode" hint="Guarantees the arguments match the schema" checked={t.strict} onChange={(x) => set({ strict: x })} />
      </div>
      <div className="bc-tool"><Field label="Description" hint="What it does, when to use it, and when not to">{(id) => <textarea id={id} rows={3} value={t.description} onChange={(e) => set({ description: e.target.value })} />}</Field></div>

      <h3>Parameters</h3>
      <div className="ts-params">
        {t.params.map((x, i) => <Row key={i} x={x} onChange={(n) => set({ params: t.params.map((q, k) => (k === i ? n : q)) })} onRemove={() => set({ params: t.params.filter((_, k) => k !== i) })} />)}
        <button type="button" className="btn ghost sm" onClick={() => set({ params: [...t.params, p('', 'string', '')] })}>+ Add a parameter</button>
      </div>

      <h3>Checks</h3>
      <ul className="itb-checks">{c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>

      <Segmented label="Format" value={out} onChange={setOut} options={[{ value: 'openai', label: 'OpenAI' }, { value: 'responses', label: 'OpenAI Responses' }, { value: 'anthropic', label: 'Anthropic' }, { value: 'gemini', label: 'Gemini' }, { value: 'mcp', label: 'MCP' }, { value: 'schema', label: 'JSON Schema' }, { value: 'ts', label: 'TypeScript' }]} />
      <OutputBox tool={TOOL} label={o.label} value={typeof o.value === 'string' ? o.value : JSON.stringify(o.value, null, 2)} filename={o.file} mime={out === 'ts' ? 'text/plain' : 'application/json'} minRows={14} />
      {out === 'gemini' && <p className="muted" style={{ fontSize: 14 }}>Gemini’s schema is an OpenAPI subset without additionalProperties, so unknown fields aren’t rejected by the API: validate arguments in your code.</p>}

      <h3>Test a call</h3>
      <div className="bc-tool"><Field label="Arguments the model sent (JSON)" hint="Paste a real tool call’s arguments to check them against the schema">{(id) => <textarea id={id} rows={6} className="mono" value={call} onChange={(e) => setCall(e.target.value)} placeholder={example(t)} spellCheck={false} />}</Field></div>
      <button type="button" className="btn ghost sm" onClick={() => setCall(example(t))}>Use an example call</button>
      {v && (v.parseError ? <p className="bad">Not valid JSON: {v.parseError}</p> : v.ok ? <p style={{ color: 'var(--lime)' }}>✓ Matches the schema.</p> : <ul className="itb-checks">{v.issues.map((i, k) => <li key={k} className="warn"><span className="mono">{i.path}</span> {i.message}</li>)}</ul>)}
      <p className="note">Formats follow each provider’s documented tool definitions as last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> Also check the provider’s docs for keyword support (for example, which JSON Schema keywords strict mode accepts). Saved in this browser only. To give a coding agent a set of tools through MCP, see the <Link href="/apps/mcp-config-builder">MCP config builder</Link>.</p>
    </div>
  )
}
