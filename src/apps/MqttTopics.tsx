'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, awsPolicy, check, examples, mosquittoAcl, placeholders, whoCanSee, type Design, type Topic } from './MqttTopics.logic'

const TOOL = 'mqtt-topic-designer'

export default function MqttTopics(_: ToolProps) {
  // Topic trees and roles describe your system, so they're kept in this browser only.
  const [d, setD, clear] = useLocalDraft<Design>(TOOL, EMPTY)
  const [out, setOut] = useState<'mosquitto' | 'aws' | 'examples'>('mosquitto')
  const [test, setTest] = useState('')
  const set = (p: Partial<Design>) => setD({ ...d, ...p })
  const setT = (i: number, p: Partial<Topic>) => set({ topics: d.topics.map((t, k) => (k === i ? { ...t, ...p } : t)) })
  const toggle = (i: number, k: 'pub' | 'sub', role: string) => { const cur = d.topics[i][k]; setT(i, { [k]: cur.includes(role) ? cur.filter((r) => r !== role) : [...cur, role] }) }
  const issues = check(d)
  const phs = [...new Set(d.topics.flatMap((t) => placeholders(t.pattern)))]
  const seen = test.trim() ? whoCanSee(d, test.trim()) : []
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Roles" hint="Comma-separated: the kinds of client that connect">{(id) => <input id={id} value={d.roles.join(', ')} onChange={(e) => set({ roles: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />}</Field>
        <Field label="Per-client role" hint="Clients of this role may only use topics containing their own {ID}">{(id) => <select id={id} value={d.identity} onChange={(e) => set({ identity: e.target.value })}>{d.roles.map((r) => <option key={r}>{r}</option>)}</select>}</Field>
      </div>
      <p className="muted mb-small">Write topics with placeholders such as <code>{'{site}'}</code> and <code>{`{${d.identity}}`}</code>. {phs.length > 0 && <>Placeholders used: {phs.map((p) => <code key={p} style={{ marginRight: 6 }}>{`{${p}}`}</code>)}</>}</p>

      <div className="mq-topics">
        {d.topics.map((t, i) => {
          const mine = issues.filter((x) => x.topic === i)
          return (
            <div key={i} className="mq-topic">
              <div className="mq-row">
                <input aria-label={`Topic ${i + 1}`} className="mono" value={t.pattern} onChange={(e) => setT(i, { pattern: e.target.value })} placeholder="org/{site}/{device}/telemetry" spellCheck={false} />
                <select aria-label="QoS" value={t.qos} onChange={(e) => setT(i, { qos: Number(e.target.value) as Topic['qos'] })}><option value={0}>QoS 0</option><option value={1}>QoS 1</option><option value={2}>QoS 2</option></select>
                <label className="mq-check"><input type="checkbox" checked={t.retain} onChange={(e) => setT(i, { retain: e.target.checked })} /> retain</label>
                <button type="button" className="btn ghost sm" aria-label={`Remove topic ${i + 1}`} onClick={() => set({ topics: d.topics.filter((_, k) => k !== i) })}>✕</button>
              </div>
              <input aria-label={`Topic ${i + 1} description`} className="mq-desc" value={t.desc} onChange={(e) => setT(i, { desc: e.target.value })} placeholder="What’s sent here" />
              <div className="mq-roles">
                <span>Publish:</span>{d.roles.map((r) => <label key={r} className="mq-check"><input type="checkbox" checked={t.pub.includes(r)} onChange={() => toggle(i, 'pub', r)} /> {r}</label>)}
                <span>Subscribe:</span>{d.roles.map((r) => <label key={r} className="mq-check"><input type="checkbox" checked={t.sub.includes(r)} onChange={() => toggle(i, 'sub', r)} /> {r}</label>)}
              </div>
              {mine.length > 0 && <ul className="mq-issues">{mine.map((x, k) => <li key={k} className={x.level}>{x.msg}</li>)}</ul>}
            </div>
          )
        })}
      </div>
      <button type="button" className="btn ghost sm" onClick={() => set({ topics: [...d.topics, { pattern: '', desc: '', qos: 1, retain: false, pub: [d.identity], sub: d.roles.filter((r) => r !== d.identity).slice(0, 1) }] })}>+ Add topic</button>

      <h3>Who receives a message?</h3>
      <Field label="Test topic" hint="A concrete topic, e.g. contoso/sunderland/sensor-0042/telemetry">{(id) => <input id={id} className="mono" value={test} onChange={(e) => setTest(e.target.value)} spellCheck={false} />}</Field>
      {test.trim() && <p className="mb-small">{seen.length ? <>Delivered to: {seen.map((s, k) => <span key={k}><b>{s.role}</b> <small className="muted">(via {s.via})</small>{k < seen.length - 1 ? ', ' : ''}</span>)}. A {d.identity} only receives it if the {`{${d.identity}}`} level matches its own client ID.</> : 'No role subscribes to a topic that matches.'}</p>}

      <h3>Access control</h3>
      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'mosquitto', label: 'Mosquitto ACL' }, { value: 'aws', label: 'AWS IoT policy' }, { value: 'examples', label: 'Example commands' }]} />
      <OutputBox tool={TOOL} label={out === 'mosquitto' ? 'acl_file' : out === 'aws' ? `Policy for each ${d.identity} (JSON)` : 'Shell'} value={out === 'mosquitto' ? mosquittoAcl(d) : out === 'aws' ? awsPolicy(d) : examples(d)} filename={out === 'mosquitto' ? 'mosquitto.acl' : out === 'aws' ? 'iot-policy.json' : 'mqtt-examples.sh'} minRows={10} />
      <p className="note">Mosquitto patterns use %c for the client ID; AWS IoT policies use the thing name, so each device can only publish and subscribe to its own topics. Replace the example region and account ID, and keep passwords and keys out of scripts. Saved in this browser only.</p>
    </div>
  )
}
