'use client'
import JSZip from 'jszip'
import { Field, OutputBox } from './kit'
import {
  BLOCK_GROUPS, BLOCK_LABEL, CONFIG_EXAMPLES, PACKAGE_LINE, block, blockChecks, blockObj, configYaml, mergeParts, packageChecks, partFrom, secretsYaml, toYamlDoc,
  type Block, type Part,
} from './HomeAssistant.config.logic'

const TOOL = 'home-assistant-yaml'

export type ConfigState = { blocks: Block[]; pkg: string; parts: { automation: boolean; script: boolean; template: boolean; helper: boolean; blocks: boolean } }
export const CONFIG_INIT: ConfigState = { blocks: CONFIG_EXAMPLES[0]!.blocks, pkg: 'my_package', parts: { automation: true, script: true, template: true, helper: true, blocks: true } }

type F = { k: keyof Block; label: string; hint?: string; type?: 'area' | 'select' | 'check'; options?: string[]; mono?: boolean }
const NAME: F = { k: 'name', label: 'Name' }
const UID: F = { k: 'uniqueId', label: 'unique_id', hint: 'Optional; made from the name', mono: true }
const FIELDS: Record<Block['kind'], F[]> = {
  http: [],
  recorder: [{ k: 'keepDays', label: 'Days of history to keep', hint: 'Default 10' }, { k: 'commitInterval', label: 'Commit interval (seconds)', hint: 'Default 5; higher means fewer writes' }, { k: 'excludeDomains', label: 'Don’t record these domains', type: 'area', mono: true }, { k: 'excludeEntities', label: 'Don’t record these entities', type: 'area', mono: true }, { k: 'excludeGlobs', label: 'Don’t record entities matching', hint: 'Such as sensor.*_rssi', type: 'area', mono: true }, { k: 'includeDomains', label: 'Record only these domains (optional)', type: 'area', mono: true }, { k: 'includeEntities', label: 'Record only these entities (optional)', type: 'area', mono: true }],
  logger: [{ k: 'defaultLevel', label: 'Default level', type: 'select', options: ['critical', 'error', 'warning', 'info', 'debug'] }, { k: 'logs', label: 'Per-integration levels', hint: 'One per line: homeassistant.components.mqtt: debug', type: 'area', mono: true }],
  homeassistant: [NAME, { k: 'unitSystem', label: 'Unit system', type: 'select', options: ['metric', 'us_customary'] }, { k: 'timeZone', label: 'Time zone', mono: true }, { k: 'currency', label: 'Currency', mono: true }, { k: 'country', label: 'Country', mono: true }, { k: 'externalUrl', label: 'External URL', mono: true }, { k: 'internalUrl', label: 'Internal URL', mono: true }, { k: 'allowlist', label: 'Folders integrations may read', hint: 'allowlist_external_dirs', type: 'area', mono: true }],
  mqtt_sensor: [NAME, UID, { k: 'stateTopic', label: 'State topic', mono: true }, { k: 'valueTemplate', label: 'Value template', hint: 'Such as {{ value_json.temperature }}', mono: true }, { k: 'unit', label: 'Unit' }, { k: 'deviceClass', label: 'Device class', mono: true }, { k: 'stateClass', label: 'State class', type: 'select', options: ['', 'measurement', 'total', 'total_increasing'] }, { k: 'availabilityTopic', label: 'Availability topic', mono: true }],
  mqtt_binary_sensor: [NAME, UID, { k: 'stateTopic', label: 'State topic', mono: true }, { k: 'valueTemplate', label: 'Value template', mono: true }, { k: 'payloadOn', label: 'Payload for on', mono: true }, { k: 'payloadOff', label: 'Payload for off', mono: true }, { k: 'deviceClass', label: 'Device class', mono: true }, { k: 'availabilityTopic', label: 'Availability topic', mono: true }],
  mqtt_switch: [NAME, UID, { k: 'commandTopic', label: 'Command topic', mono: true }, { k: 'stateTopic', label: 'State topic', mono: true }, { k: 'valueTemplate', label: 'Value template', mono: true }, { k: 'payloadOn', label: 'Payload for on', mono: true }, { k: 'payloadOff', label: 'Payload for off', mono: true }, { k: 'retain', label: 'Retain commands', type: 'check' }],
  rest: [NAME, UID, { k: 'resource', label: 'URL', mono: true }, { k: 'method', label: 'Method', type: 'select', options: ['GET', 'POST'] }, { k: 'headers', label: 'Headers', hint: 'One per line. Keys and tokens go to secrets.yaml', type: 'area', mono: true }, { k: 'valueTemplate', label: 'Value template', mono: true }, { k: 'unit', label: 'Unit' }, { k: 'deviceClass', label: 'Device class', mono: true }, { k: 'jsonAttributes', label: 'JSON fields as attributes', mono: true }, { k: 'scanInterval', label: 'Scan interval (seconds)', hint: 'Default 30' }],
  command_line_sensor: [NAME, UID, { k: 'command', label: 'Command', mono: true }, { k: 'valueTemplate', label: 'Value template', mono: true }, { k: 'unit', label: 'Unit' }, { k: 'scanInterval', label: 'Scan interval (seconds)' }],
  command_line_switch: [NAME, UID, { k: 'commandOn', label: 'Command to turn on', mono: true }, { k: 'commandOff', label: 'Command to turn off', mono: true }, { k: 'commandState', label: 'Command to read the state (optional)', hint: 'Exit code 0 means on', mono: true }],
  shell_command: [{ k: 'name', label: 'Name', hint: 'Becomes shell_command.<name>', mono: true }, { k: 'command', label: 'Command', mono: true }],
  notify_group: [NAME, { k: 'members', label: 'Notify actions', hint: 'Such as mobile_app_alex_phone; comma or one per line', type: 'area', mono: true }],
  zone: [NAME, { k: 'latitude', label: 'Latitude', mono: true }, { k: 'longitude', label: 'Longitude', mono: true }, { k: 'radius', label: 'Radius (metres)' }, { k: 'icon', label: 'Icon', mono: true }, { k: 'passive', label: 'Passive (for automations only, not presence)', type: 'check' }],
  homekit: [NAME, { k: 'port', label: 'Port', hint: 'Default 21063', mono: true }, { k: 'mode', label: 'Mode', type: 'select', options: ['bridge', 'accessory'] }, { k: 'includeDomainsHk', label: 'Domains to expose', type: 'area', mono: true }, { k: 'excludeEntitiesHk', label: 'Entities to leave out', type: 'area', mono: true }],
}

function BlockCard({ b, on, onDel }: { b: Block; on: (p: Partial<Block>) => void; onDel: () => void }) {
  const fields = FIELDS[b.kind]
  return (
    <div className="ha-card">
      <div className="ha-row">
        <select aria-label="Block type" value={b.kind} onChange={(e) => on({ kind: e.target.value as Block['kind'] })}>
          {BLOCK_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{g.kinds.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</optgroup>)}
        </select>
        <button type="button" className="btn ghost sm" aria-label="Remove block" onClick={onDel}>✕</button>
      </div>
      {b.kind === 'http' && <p className="ha-summary">Since Home Assistant 2026.8 the HTTP server is set in the UI: Settings → System → Network. Behind a reverse proxy, turn on <strong>Trust X-Forwarded-For</strong> and add the proxy’s address under <strong>Trusted proxies</strong>. An old <code>http:</code> block is imported and then removed from configuration.yaml.</p>}
      <div className="tool-grid">
        {fields.filter((f) => !f.type || f.type === 'select').map((f) => (
          <Field key={f.k} label={f.label} hint={f.hint}>{(id) => f.type === 'select'
            ? <select id={id} value={String(b[f.k])} onChange={(e) => on({ [f.k]: e.target.value })}>{f.options!.map((o) => <option key={o} value={o}>{o || 'none'}</option>)}</select>
            : <input id={id} className={f.mono ? 'mono' : undefined} value={String(b[f.k])} onChange={(e) => on({ [f.k]: e.target.value })} />}</Field>
        ))}
      </div>
      {fields.filter((f) => f.type === 'area').map((f) => <Field key={f.k} label={f.label} hint={f.hint}>{(id) => <textarea id={id} rows={2} className="mono ha-area" value={String(b[f.k])} spellCheck={false} onChange={(e) => on({ [f.k]: e.target.value })} />}</Field>)}
      {fields.filter((f) => f.type === 'check').map((f) => <label key={f.k} className="ha-check ha-checkline"><input type="checkbox" checked={Boolean(b[f.k])} onChange={(e) => on({ [f.k]: e.target.checked })} /> {f.label}</label>)}
    </div>
  )
}

export function ConfigTab({ value, onChange, outputs }: { value: ConfigState | undefined; onChange: (v: ConfigState) => void; outputs: { automation: string; script: string; template: string; helper: string } }) {
  const v: ConfigState = { ...CONFIG_INIT, ...value, parts: { ...CONFIG_INIT.parts, ...value?.parts }, blocks: (value?.blocks ?? CONFIG_INIT.blocks).map(block) }
  const set = (p: Partial<ConfigState>) => onChange({ ...v, ...p })
  const up = (i: number, p: Partial<Block>) => set({ blocks: v.blocks.map((b, k) => (k === i ? { ...b, ...p } : b)) })
  const cfg = configYaml(v.blocks)
  const checks = [...v.blocks.flatMap(blockChecks), ...cfg.dupes.map((d) => ({ level: 'warn' as const, text: `${d} is set twice in these blocks.` }))]
  if (!checks.some((c) => c.level === 'warn')) checks.push({ level: 'ok', text: 'Valid structure. Paste it into configuration.yaml (merging with keys you already have), or build a package below.' })

  // The package: the other tabs' current output plus these blocks.
  const pkgSecrets = new Map(cfg.secrets)
  const parts: Part[] = []
  const add = (p: Part | null) => { if (p) parts.push(p) }
  if (v.parts.automation) add(partFrom('Automation', outputs.automation, 'automation'))
  if (v.parts.script) add(partFrom('Script', outputs.script, 'script'))
  if (v.parts.template) add(partFrom('Template', outputs.template))
  if (v.parts.helper) add(partFrom('Helper', outputs.helper))
  if (v.parts.blocks) for (const b of v.blocks) { const o = blockObj(b, pkgSecrets); if (o) parts.push({ source: BLOCK_LABEL[b.kind], obj: o }) }
  const merged = mergeParts(parts)
  const pkgName = v.pkg.trim() || 'my_package'
  const pkgYaml = Object.keys(merged.obj).length ? toYamlDoc(merged.obj, `packages/${pkgName}.yaml: made with the Techies Help Home Assistant YAML Generator`) : ''
  const secrets = secretsYaml(pkgSecrets)

  const zip = async () => {
    const z = new JSZip()
    z.file(`packages/${pkgName}.yaml`, pkgYaml)
    z.file('configuration.yaml (add these lines).txt', PACKAGE_LINE)
    if (secrets) z.file('secrets.yaml (add these lines).txt', secrets)
    if (outputs.automation.trim()) z.file('separate files/automations.yaml', outputs.automation)
    if (outputs.script.trim()) z.file('separate files/scripts.yaml', outputs.script)
    z.file('README.txt', 'Either copy packages/ next to configuration.yaml and add the lines in "configuration.yaml (add these lines).txt", or paste the files in "separate files" into your own automations.yaml and scripts.yaml. Then check the configuration (Developer tools > YAML) and restart.\n')
    const blob = await z.generateAsync({ type: 'blob' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = `${pkgName}.zip`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <>
      <Field label="Start from">{(id) => <select id={id} value="" onChange={(e) => { const x = CONFIG_EXAMPLES.find((y) => y.key === e.target.value); if (x) set({ blocks: x.blocks }) }}><option value="">Choose one of {CONFIG_EXAMPLES.length} examples…</option>{CONFIG_EXAMPLES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>}</Field>
      <h3>configuration.yaml blocks</h3>
      <div className="ha-list">{v.blocks.map((b, i) => <BlockCard key={i} b={b} on={(p) => up(i, p)} onDel={() => set({ blocks: v.blocks.filter((_, k) => k !== i) })} />)}</div>
      <button type="button" className="btn ghost sm" onClick={() => set({ blocks: [...v.blocks, block({ kind: 'mqtt_sensor' })] })}>+ Block</button>

      <h3>Checks</h3>
      <ul className="itb-checks">{checks.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
      {cfg.yaml && <OutputBox tool={TOOL} label="configuration.yaml" value={cfg.yaml} filename="configuration-snippet.yaml" mime="text/yaml" minRows={10} />}
      {cfg.secrets.size > 0 && <OutputBox tool={TOOL} label="secrets.yaml" value={secretsYaml(cfg.secrets)} filename="secrets-snippet.yaml" mime="text/yaml" minRows={3} />}

      <h3>Package: everything in one file</h3>
      <p className="muted small">A package keeps related automations, scripts, helpers and settings together in <code>packages/&lt;name&gt;.yaml</code>. Tick what to include from the other tabs; their current content is used.</p>
      <div className="tool-grid">
        <Field label="Package name" hint="Lower case, no spaces; the file name">{(id) => <input id={id} className="mono" value={v.pkg} onChange={(e) => set({ pkg: e.target.value })} />}</Field>
      </div>
      <div className="ha-row">
        {(['automation', 'script', 'template', 'helper', 'blocks'] as const).map((k) => <label key={k} className="ha-check"><input type="checkbox" checked={v.parts[k]} onChange={(e) => set({ parts: { ...v.parts, [k]: e.target.checked } })} /> {{ automation: 'Automation tab', script: 'Script tab', template: 'Template tab', helper: 'Helper tab', blocks: 'These blocks' }[k]}</label>)}
      </div>
      <ul className="itb-checks">{packageChecks(pkgName, merged.dupes, parts.map((p) => p.source)).map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
      <OutputBox tool={TOOL} label={`packages/${pkgName}.yaml`} value={pkgYaml} filename={`${pkgName}.yaml`} mime="text/yaml" minRows={14} />
      <OutputBox tool={TOOL} label="Add once to configuration.yaml" value={PACKAGE_LINE} filename="configuration-packages.yaml" mime="text/yaml" minRows={2} />
      {secrets && <OutputBox tool={TOOL} label="secrets.yaml" value={secrets} filename="secrets-snippet.yaml" mime="text/yaml" minRows={3} />}
      <button type="button" className="btn sm" onClick={zip} disabled={!pkgYaml}>Download as a zip</button>
    </>
  )
}
