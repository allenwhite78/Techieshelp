'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CLIENTS, LAST_CHECKED, SERVERS, claudeCommands, config, warnings, type Client, type Pick } from './McpConfig.logic'

const TOOL = 'mcp-config-builder'
const RISK = { low: 'var(--lime)', medium: 'var(--amber)', high: 'var(--rose)' }
const SAMPLE: Pick[] = [
  { key: 'filesystem', name: 'filesystem', values: { paths: '/Users/you/projects/contoso-portal' } },
  { key: 'github', name: 'github', values: {} },
  { key: 'postgres', name: 'contoso-db', values: {} },
]

export default function McpConfig(_: ToolProps) {
  // Folder paths and server names describe your machine, so they're kept in this browser only.
  const [st, setSt, clear] = useLocalDraft<{ picks: Pick[] }>(TOOL, { picks: [] })
  const picks = st.picks
  const setPicks = (p: Pick[]) => setSt({ picks: p })
  const [client, setClient] = useState<Client>('claude-code')
  const warn = warnings(picks)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setPicks(SAMPLE)} onClear={clear} />
      <div className="field"><span className="field-label">Add servers</span>
        <div className="mcp-add">{SERVERS.map((s) => <button key={s.key} type="button" className="btn ghost sm" onClick={() => setPicks([...picks, { key: s.key, name: picks.some((p) => p.key === s.key) ? `${s.key}-${picks.filter((p) => p.key === s.key).length + 1}` : s.key.replace(/^custom-/, 'my-'), values: {} }])}>+ {s.label}</button>)}</div>
      </div>

      <div className="mcp-list">
        {picks.map((p, i) => {
          const d = SERVERS.find((s) => s.key === p.key)!
          return (
            <div key={i} className="mcp-card" style={{ '--rc': RISK[d.risk] } as React.CSSProperties}>
              <div className="mcp-head">
                <b>{d.label}</b><span className="mf-pill" style={{ color: RISK[d.risk], borderColor: RISK[d.risk] }}>{d.risk} risk</span>
                <input aria-label="Server name" className="mono" value={p.name} onChange={(e) => setPicks(picks.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                <button type="button" className="btn ghost sm" aria-label={`Remove ${p.name}`} onClick={() => setPicks(picks.filter((_, k) => k !== i))}>✕</button>
              </div>
              <p className="mb-small"><b>Can access:</b> {d.access} {d.advice}</p>
              {d.fields.filter((f) => !f.secret).length > 0 && <div className="tool-grid">{d.fields.filter((f) => !f.secret).map((f) => <Field key={f.key} label={f.label}>{(id) => <input id={id} className="mono" value={p.values[f.key] ?? ''} placeholder={f.placeholder} onChange={(e) => setPicks(picks.map((x, k) => (k === i ? { ...x, values: { ...x.values, [f.key]: e.target.value } } : x)))} spellCheck={false} />}</Field>)}</div>}
              {d.fields.filter((f) => f.secret).map((f) => <p key={f.key} className="mb-small">🔑 {f.label}: kept out of the file as <code>{f.env}</code>. Set it in your environment{client === 'vscode' ? ' (VS Code will prompt for it)' : ''}.</p>)}
            </div>
          )
        })}
      </div>
      {!picks.length && <p className="muted">Add a server above, or load the sample.</p>}
      {warn.length > 0 && <div className="callout warning"><strong>Check before you use it</strong><ul>{warn.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}

      {picks.length > 0 && <>
        <h3>Configuration</h3>
        <Segmented label="Client" value={client} onChange={setClient} options={(Object.keys(CLIENTS) as Client[]).map((c) => ({ value: c, label: CLIENTS[c].label }))} />
        <p className="mb-small"><code>{CLIENTS[client].file}</code>: {CLIENTS[client].note}</p>
        <OutputBox tool={TOOL} label={CLIENTS[client].file} value={config(picks, client)} filename={CLIENTS[client].file.split('/').pop()} mime="application/json" minRows={10} />
        {client === 'claude-code' && <OutputBox tool={TOOL} label="Or add them with the CLI" value={claudeCommands(picks)} minRows={3} />}
        {client === 'claude-desktop' && picks.some((p) => SERVERS.find((s) => s.key === p.key)!.transport === 'http') && <p className="mb-small">Remote servers are bridged with <code>mcp-remote</code> here; adding them in Settings › Connectors is usually simpler and keeps tokens out of the file.</p>}
      </>}
      <p className="note">Every MCP server runs with your permissions or your credentials, and the model decides when to call it. Install servers from sources you trust, pin versions, and keep auto-approve off for anything that can change data. Package names and config formats last checked {LAST_CHECKED}. Saved in this browser only.</p>
    </div>
  )
}
