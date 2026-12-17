'use client'
import { useEffect, useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { ProjectsPanel } from './kit/ProjectsPanel'
import type { WorkspaceSpec } from './kit/workspace'
import { Fields } from './Homebridge.form'
import { PLUGINS, PLUGINS_CHECKED, RECIPES, defaultsFor, installCommand, pluginByAlias, pluginChecks, repoUrl, type PluginInfo } from './Homebridge.plugins'
import {
  ADVERTISERS, ADVERTISER_NOTE, APT_STEPS, CHECKED_RELEASE, DEFAULT_BRIDGE_PORT, EXAMPLES, LAST_CHECKED, MAX_BRIDGED, RUN_DEFAULTS, SOURCES, STORAGE, UI_PLATFORM,
  backupScript, blankState, blk, checks, child, configJson, dockerCompose, newChildPort, newPin, newUsername, objText, parseConfig,
  type Advertiser, type Block, type HbState, type Platform, type RunOpts,
} from './Homebridge.logic'

const TOOL = 'homebridge-config'
type Tab = 'bridge' | 'plugins' | 'check' | 'run'
type St = { hb: HbState; run: RunOpts }
/** Workspace files and share links (#hb=…) for this tool. */
const WORKSPACE: WorkspaceSpec = { kind: 'techieshelp-homebridge-workspace', hash: 'hb', toolName: 'Homebridge Config Builder', fileTag: 'homebridge' }
const ST_KEYS = ['hb', 'run'] as const

/** A new block for a plugin: its kind and name, and the smallest settings its schema needs. */
function pluginBlock(p: PluginInfo, settings?: Record<string, unknown>, name?: string): Block {
  const d = (settings ?? defaultsFor(p.schema)) as Record<string, unknown>
  const { name: schemaName, ...rest } = d
  const nm = name ?? (typeof schemaName === 'string' && schemaName ? schemaName : typeof p.schema.properties?.name?.default === 'string' ? (p.schema.properties.name.default as string) : p.label)
  return blk({ kind: p.pluginType, type: p.alias, name: nm, json: JSON.stringify(rest, null, 2) })
}

function Checks({ list }: { list: ReturnType<typeof checks> }) {
  return <ul className="itb-checks">{list.map((c, i) => <li key={i} className={c.level}>{c.text}</li>)}</ul>
}

function JsonBox({ value, onChange, label, rows = 6 }: { value: string; onChange: (v: string) => void; label: string; rows?: number }) {
  const err = objText(value).error
  return (
    <>
      <textarea aria-label={label} className="mono hb-json" rows={rows} spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!err} />
      {err && <p className="hb-err" role="alert">Not valid JSON yet: {err}</p>}
    </>
  )
}

function PluginHead({ p }: { p: PluginInfo }) {
  return (
    <p className="hbf-plugin muted small">
      <strong>{p.label}</strong>: <a href={repoUrl(p)} rel="noopener" target="_blank">{p.name}</a> {p.version} ({p.license}) · needs Homebridge {p.engines.homebridge || 'any'}, Node.js {p.engines.node || 'any'} · install with <code>{installCommand(p)}</code> or the Homebridge UI’s Plugins page
    </p>
  )
}

function BlockCard({ b, i, on, onDel, usedPorts, pool }: { b: Block; i: number; on: (p: Partial<Block>) => void; onDel: () => void; usedPorts: number[]; pool?: { start: number; end: number } }) {
  const c = b.child
  const setC = (p: Partial<typeof c>) => on({ child: { ...c, ...p } })
  const plugin = pluginByAlias(b.type)
  const [view, setView] = useState<'form' | 'json'>('form')
  const parsed = objText(b.json)
  return (
    <fieldset className="hb-block">
      <legend>{b.kind === 'platform' ? 'Platform' : 'Accessory'} {i + 1}{b.name ? `: ${b.name}` : ''}</legend>
      <div className="tool-grid">
        <Field label="Kind" hint="From the plugin’s README: most plugins are platforms">{(id) => (
          <select id={id} value={b.kind} onChange={(e) => on({ kind: e.target.value as Block['kind'] })}><option value="platform">platform</option><option value="accessory">accessory</option></select>
        )}</Field>
        <Field label={b.kind === 'platform' ? 'Platform name' : 'Accessory name'} hint="What the plugin registers, e.g. Camera-ffmpeg">{(id) => <input id={id} className="mono" value={b.type} onChange={(e) => on({ type: e.target.value })} />}</Field>
        <Field label="Name" hint={b.kind === 'accessory' ? 'Required for accessories' : 'Optional; shown in logs'}>{(id) => <input id={id} value={b.name} onChange={(e) => on({ name: e.target.value })} />}</Field>
      </div>
      {plugin && <PluginHead p={plugin} />}
      {plugin && !parsed.error && (
        <p className="hbf-switch">
          <button type="button" className="btn ghost sm" aria-pressed={view === 'form'} onClick={() => setView('form')}>Form</button>
          <button type="button" className="btn ghost sm" aria-pressed={view === 'json'} onClick={() => setView('json')}>JSON</button>
        </p>
      )}
      {plugin && !parsed.error && view === 'form' ? (
        <Fields s={plugin.schema} value={parsed.obj} skip={['name']} onChange={(v) => on({ json: JSON.stringify(v, null, 2) })} />
      ) : (
        <>
          <p className="ha-label">{plugin ? 'Settings (JSON). Fix any JSON error to get the form back.' : 'Other settings for this block (JSON object; see the plugin’s README)'}</p>
          <JsonBox label={`Settings for ${b.name || b.type || `block ${i + 1}`}`} value={b.json} onChange={(v) => on({ json: v })} />
        </>
      )}
      <label className="ha-check"><input type="checkbox" checked={c.enabled} onChange={(e) => setC(e.target.checked ? { enabled: true, username: c.username || newUsername(), port: c.port || String(newChildPort(usedPorts, pool)) } : { enabled: false })} /> Run it on its own child bridge</label>
      {c.enabled && (
        <div className="hb-child">
          <div className="tool-grid">
            <Field label="Child bridge username" hint="Unique; never the main bridge’s">{(id) => <span className="hb-gen"><input id={id} className="mono" value={c.username} onChange={(e) => setC({ username: e.target.value })} /><button type="button" className="btn ghost sm" onClick={() => setC({ username: newUsername() })}>New</button></span>}</Field>
            <Field label="Port" hint="Unique, and outside the accessory port range">{(id) => <span className="hb-gen"><input id={id} className="mono" inputMode="numeric" value={c.port} onChange={(e) => setC({ port: e.target.value })} /><button type="button" className="btn ghost sm" onClick={() => setC({ port: String(newChildPort(usedPorts, pool)) })}>New</button></span>}</Field>
            <Field label="Pin" hint="Optional: the main bridge’s pin if empty">{(id) => <span className="hb-gen"><input id={id} className="mono" value={c.pin} placeholder="123-45-678" onChange={(e) => setC({ pin: e.target.value })} /><button type="button" className="btn ghost sm" onClick={() => setC({ pin: newPin() })}>New</button></span>}</Field>
            <Field label="Bridge name" hint="Optional: the block’s name if empty">{(id) => <input id={id} value={c.name} onChange={(e) => setC({ name: e.target.value })} />}</Field>
          </div>
          <details className="hb-more"><summary>More child bridge settings (JSON)</summary>
            <p className="muted small">For example {'{ "debugModeEnabled": true }'}, or a matter block. The Homebridge UI is the easiest place to set Matter up.</p>
            <JsonBox label="More child bridge settings" rows={3} value={c.extra} onChange={(v) => setC({ extra: v })} />
          </details>
          <p className="muted small">After a restart, pair the child bridge on its own: in the Home app, Add Accessory → More options, or scan its QR code in the Homebridge UI.</p>
        </div>
      )}
      <button type="button" className="btn ghost sm" onClick={onDel} aria-label={`Remove ${b.kind} ${i + 1}`}>Remove this block</button>
    </fieldset>
  )
}

export default function Homebridge(_: ToolProps) {
  // Pins and plugin settings can include passwords, so the draft stays in this browser only.
  const [st, setSt, clear] = useLocalDraft<St>(TOOL, { hb: blankState(), run: RUN_DEFAULTS })
  const [tab, setTab] = useState<Tab>('bridge')
  const [paste, setPaste] = useState('')
  const [pasteMsg, setPasteMsg] = useState<{ level: 'ok' | 'warn'; text: string; hint?: string; warnings?: string[] } | null>(null)
  const [platform, setPlatform] = useState<Platform>('docker')
  const [recipeNote, setRecipeNote] = useState('')
  const hb = { ...blankState(), ...st.hb, bridge: { ...blankState().bridge, ...st.hb.bridge }, blocks: (st.hb.blocks ?? []).map((x) => ({ ...x, child: child(x.child) })) }
  const run = { ...RUN_DEFAULTS, ...st.run }
  const set = (p: Partial<HbState>) => setSt({ ...st, hb: { ...hb, ...p } })
  const setB = (p: Partial<HbState['bridge']>) => set({ bridge: { ...hb.bridge, ...p } })
  const setR = (p: Partial<RunOpts>) => setSt({ ...st, run: { ...run, ...p } })
  const upBlock = (i: number, p: Partial<Block>) => set({ blocks: hb.blocks.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const pool = /^\d+$/.test(hb.portsStart) && /^\d+$/.test(hb.portsEnd) ? { start: Number(hb.portsStart), end: Number(hb.portsEnd) } : undefined
  const usedPorts = [Number(hb.bridge.port) || DEFAULT_BRIDGE_PORT, ...hb.blocks.map((x) => Number(x.child.port)).filter(Boolean)]
  // A first visit gets its own username and pin, generated in the browser after the page loads.
  const fresh = !hb.bridge.username && !hb.bridge.pin
  useEffect(() => {
    // Functional update: a saved draft loaded in the same tick keeps its own username and pin.
    if (fresh) setSt((p) => (p.hb.bridge.username || p.hb.bridge.pin ? p : { ...p, hb: { ...p.hb, bridge: { ...p.hb.bridge, username: newUsername(), pin: newPin() } } }))
  }, [fresh, setSt])
  const list = checks(hb, pluginChecks)
  const out = configJson(hb)
  const warnCount = list.filter((x) => x.level === 'warn').length

  const readPaste = () => {
    const r = parseConfig(paste)
    if ('error' in r) return setPasteMsg({ level: 'warn', text: `${r.error.message}${r.error.line ? ` (line ${r.error.line}, column ${r.error.col})` : ''}`, hint: r.error.hint })
    set(r.state)
    setPasteMsg({ level: 'ok', text: `Read: ${r.state.blocks.length} block${r.state.blocks.length === 1 ? '' : 's'}, ${r.state.blocks.filter((x) => x.child.enabled).length} on child bridges. Every tab now shows your config; the checks are below.`, warnings: r.warnings })
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onClear={() => { clear(); setPaste(''); setPasteMsg(null) }}>
        <select aria-label="Start from an example" value="" onChange={(e) => { const x = EXAMPLES.find((y) => y.key === e.target.value); if (x) { set(x.state()); setTab('plugins') } }}>
          <option value="">Start from an example…</option>
          {EXAMPLES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
        </select>
      </ToolBar>
      <ProjectsPanel<St> tool={TOOL} spec={WORKSPACE} state={{ hb, run }} keys={ST_KEYS} onOpen={(s) => setSt({ hb: { ...blankState(), ...(s.hb as HbState) }, run: { ...RUN_DEFAULTS, ...(s.run as RunOpts) } })} secretsNote="The workspace file includes any passwords and tokens in your plugin settings, so keep it private. Share links leave out passwords, tokens and keys, but keep usernames and addresses." />
      <Segmented label="Section" value={tab} onChange={setTab} options={[{ value: 'bridge', label: 'Bridge' }, { value: 'plugins', label: `Plugins (${hb.blocks.length})` }, { value: 'check', label: `Paste and check${warnCount ? ` (${warnCount})` : ''}` }, { value: 'run', label: 'Run it' }]} />

      {tab === 'bridge' && (
        <>
          <p>The main bridge is what you pair with the Home app. Its username and pin are generated in your browser; keep them once it’s paired, or you’ll have to pair it again.</p>
          <div className="tool-grid">
            <Field label="Bridge name">{(id) => <input id={id} value={hb.bridge.name} onChange={(e) => setB({ name: e.target.value })} />}</Field>
            <Field label="Username" hint="A MAC-style ID: six pairs of hex digits">{(id) => <span className="hb-gen"><input id={id} className="mono" value={hb.bridge.username} onChange={(e) => setB({ username: e.target.value })} /><button type="button" className="btn ghost sm" onClick={() => setB({ username: newUsername() })}>New</button></span>}</Field>
            <Field label="Pin (setup code)" hint="123-45-678 form; some codes are refused">{(id) => <span className="hb-gen"><input id={id} className="mono" value={hb.bridge.pin} onChange={(e) => setB({ pin: e.target.value })} /><button type="button" className="btn ghost sm" onClick={() => setB({ pin: newPin() })}>New</button></span>}</Field>
            <Field label="Port" hint={`${DEFAULT_BRIDGE_PORT} is usual; empty picks a free one`}>{(id) => <input id={id} className="mono" inputMode="numeric" value={hb.bridge.port} onChange={(e) => setB({ port: e.target.value })} />}</Field>
            <Field label="mDNS advertiser" hint={hb.bridge.advertiser ? ADVERTISER_NOTE[hb.bridge.advertiser] : 'Homebridge chooses'}>{(id) => (
              <select id={id} value={hb.bridge.advertiser} onChange={(e) => setB({ advertiser: e.target.value as '' | Advertiser })}><option value="">Default</option>{ADVERTISERS.map((a) => <option key={a} value={a}>{a}</option>)}</select>
            )}</Field>
            <Field label="Advertise on" hint="Interface names or this machine’s addresses, one per line; empty = all">{(id) => <textarea id={id} className="mono" rows={2} value={hb.bridge.bind} placeholder="eth0" onChange={(e) => setB({ bind: e.target.value })} />}</Field>
          </div>
          <details className="hb-more"><summary>More: accessory port range, disabled plugins, other settings</summary>
            <div className="tool-grid">
              <Field label="Accessory ports from" hint="Cameras and TVs publish on their own ports">{(id) => <input id={id} className="mono" inputMode="numeric" value={hb.portsStart} placeholder="52100" onChange={(e) => set({ portsStart: e.target.value })} />}</Field>
              <Field label="to">{(id) => <input id={id} className="mono" inputMode="numeric" value={hb.portsEnd} placeholder="52150" onChange={(e) => set({ portsEnd: e.target.value })} />}</Field>
              <Field label="Manufacturer" hint="Optional">{(id) => <input id={id} value={hb.bridge.manufacturer} onChange={(e) => setB({ manufacturer: e.target.value })} />}</Field>
              <Field label="Model" hint="Optional">{(id) => <input id={id} value={hb.bridge.model} onChange={(e) => setB({ model: e.target.value })} />}</Field>
            </div>
            <Field label="Disabled plugins" hint="Package names, one per line: installed but not loaded">{(id) => <textarea id={id} className="mono" rows={2} value={hb.disabledPlugins} placeholder="homebridge-example" onChange={(e) => set({ disabledPlugins: e.target.value })} />}</Field>
            <Field label="Description" hint="Optional note at the top of config.json">{(id) => <input id={id} value={hb.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
            <p className="ha-label">Other bridge settings (JSON), such as hap, matter or setupID</p>
            <JsonBox label="Other bridge settings" rows={3} value={hb.bridge.extra} onChange={(v) => setB({ extra: v })} />
            <p className="ha-label">Other top-level settings (JSON), such as matterPorts or plugins</p>
            <JsonBox label="Other top-level settings" rows={3} value={hb.extra} onChange={(v) => set({ extra: v })} />
          </details>
          <h3>Checks</h3>
          <Checks list={list} />
          <OutputBox tool={TOOL} label="config.json" value={out} filename="config.json" mime="application/json" minRows={14} />
        </>
      )}

      {tab === 'plugins' && (
        <>
          <p>
            Each plugin you install adds a <strong>platform</strong> or an <strong>accessory</strong> block. Its name and settings come from the plugin’s README (or its config.schema.json). Put a plugin on its own <strong>child bridge</strong> if it crashes or is slow, or to stay under {MAX_BRIDGED} accessories per bridge: it then runs in its own process and is paired separately.
          </p>
          <div className="tool-grid">
            <Field label="Add a plugin" hint={`${PLUGINS.length} Verified plugins, with a form from each one’s own settings schema`}>{(id) => (
              <select id={id} value="" onChange={(e) => { const p = PLUGINS.find((x) => x.alias === e.target.value); if (p) set({ blocks: [...hb.blocks, pluginBlock(p)] }) }}>
                <option value="">Choose a plugin…</option>
                {[...PLUGINS].sort((a, b) => a.label.localeCompare(b.label)).map((p) => <option key={p.alias} value={p.alias}>{p.label}</option>)}
              </select>
            )}</Field>
            <Field label="Add a recipe" hint="A filled-in block to adapt">{(id) => (
              <select id={id} value="" onChange={(e) => {
                const r = RECIPES.find((x) => x.key === e.target.value)
                const p = r && pluginByAlias(r.plugin)
                if (!r || !p) return
                const nb = pluginBlock(p, r.settings, r.name)
                if (r.child) nb.child = { ...nb.child, enabled: true, username: newUsername(), port: String(newChildPort(usedPorts, pool)) }
                set({ blocks: [...hb.blocks, nb] })
                setRecipeNote(`${r.label}: ${r.note}`)
              }}>
                <option value="">Choose a recipe…</option>
                {[...new Set(RECIPES.map((r) => r.group))].map((g) => <optgroup key={g} label={g}>{RECIPES.filter((r) => r.group === g).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</optgroup>)}
              </select>
            )}</Field>
          </div>
          {recipeNote && <p className="hb-msg ok" role="status">{recipeNote} Replace every REPLACE_ME with your own value.</p>}
          <div className="hb-blocks">
            {hb.blocks.map((b, i) => <BlockCard key={i} b={b} i={i} on={(p) => upBlock(i, p)} onDel={() => set({ blocks: hb.blocks.filter((_, k) => k !== i) })} usedPorts={usedPorts} pool={pool} />)}
          </div>
          <p className="hb-actions">
            <button type="button" className="btn ghost sm" onClick={() => set({ blocks: [...hb.blocks, blk({ kind: 'platform', type: '' })] })}>+ Other platform</button>
            <button type="button" className="btn ghost sm" onClick={() => set({ blocks: [...hb.blocks, blk({ kind: 'accessory', type: '' })] })}>+ Other accessory</button>
            {!hb.blocks.some((b) => b.type === UI_PLATFORM) && <button type="button" className="btn ghost sm" onClick={() => set({ blocks: [blk({ kind: 'platform', type: UI_PLATFORM, name: 'Config', json: '{\n  "port": 8581\n}' }), ...hb.blocks] })}>+ Homebridge UI block</button>}
          </p>
          <h3>Checks</h3>
          <Checks list={list} />
          <OutputBox tool={TOOL} label="config.json" value={out} filename="config.json" mime="application/json" minRows={14} />
        </>
      )}

      {tab === 'check' && (
        <>
          <p>Paste your config.json to check it, or to change it here and copy it back. It’s read in this page only; nothing is uploaded. Every block opens on the Plugins tab, and settings this form doesn’t know are kept as they are.</p>
          <Field label="Your config.json">{(id) => <textarea id={id} className="mono" rows={12} spellCheck={false} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'{\n  "bridge": { … },\n  "platforms": [ … ]\n}'} />}</Field>
          <p className="hb-actions"><button type="button" className="btn sm" onClick={readPaste}>Check and open it</button></p>
          {pasteMsg && (
            <div className={`hb-msg ${pasteMsg.level}`} role="status">
              <p>{pasteMsg.text}</p>
              {pasteMsg.hint && <p>{pasteMsg.hint}</p>}
              {pasteMsg.warnings?.map((w) => <p key={w}>{w}</p>)}
            </div>
          )}
          <h3>Checks</h3>
          <Checks list={list} />
          <OutputBox tool={TOOL} label="config.json (as it is now)" value={out} filename="config.json" mime="application/json" minRows={10} />
          <p className="muted small">Back it up before you replace it. If you change the bridge username, the Home app sees a new bridge and you pair it again.</p>
        </>
      )}

      {tab === 'run' && (
        <>
          <Segmented label="Where it runs" value={platform} onChange={setPlatform} options={[{ value: 'docker', label: 'Docker' }, { value: 'apt', label: 'Raspberry Pi, Debian or Ubuntu' }, { value: 'macos', label: 'macOS' }, { value: 'synology', label: 'Synology' }]} />
          {platform === 'docker' && (
            <>
              <div className="tool-grid">
                <Field label="Time zone">{(id) => <input id={id} value={run.tz} onChange={(e) => setR({ tz: e.target.value })} />}</Field>
                <Field label="Data folder on the host">{(id) => <input id={id} className="mono" value={run.dataPath} onChange={(e) => setR({ dataPath: e.target.value })} />}</Field>
                <Field label="Container hostname" hint="Optional">{(id) => <input id={id} value={run.hostname} onChange={(e) => setR({ hostname: e.target.value })} />}</Field>
              </div>
              <label className="ha-check"><input type="checkbox" checked={run.avahi} onChange={(e) => setR({ avahi: e.target.checked })} /> Run Avahi in the container (the image’s default)</label>{' '}
              <label className="ha-check"><input type="checkbox" checked={run.runAsUser} onChange={(e) => setR({ runAsUser: e.target.checked })} /> Run Homebridge as the homebridge user, not root</label>
              {run.runAsUser && (
                <div className="tool-grid">
                  <Field label="PUID" hint="id -u on the host">{(id) => <input id={id} className="mono" value={run.puid} onChange={(e) => setR({ puid: e.target.value })} />}</Field>
                  <Field label="PGID" hint="id -g on the host">{(id) => <input id={id} className="mono" value={run.pgid} onChange={(e) => setR({ pgid: e.target.value })} />}</Field>
                </div>
              )}
              <OutputBox tool={TOOL} label="docker-compose.yml" value={dockerCompose(run)} filename="docker-compose.yml" mime="text/yaml" minRows={14} />
              <p className="muted small">
                Start it with <code>docker compose up -d</code>, then open the Homebridge UI on port 8581 of the host. Host networking is required: HomeKit finds Homebridge over mDNS. Running as the homebridge user isn’t a security boundary; only install plugins you trust.
                See also <Link href="/guides/docker-compose-ubuntu">Docker and Docker Compose on Ubuntu</Link>.
              </p>
            </>
          )}
          {platform === 'apt' && <OutputBox tool={TOOL} label="Install with apt" value={APT_STEPS} filename="install-homebridge.sh" mime="text/x-shellscript" minRows={14} />}
          {platform === 'macos' && <p>Install Node.js, then Homebridge and its service with <code>sudo hb-service install</code>, as the <a href="https://github.com/homebridge/homebridge/wiki/Install-Homebridge-on-macOS" rel="noopener" target="_blank">Homebridge wiki’s macOS steps</a> show. config.json is in <code>~/.homebridge</code>.</p>}
          {platform === 'synology' && <p>Homebridge has a DSM package (DSM 7.2 or newer, which has Node.js 22). Add the Homebridge package source in Package Center, as the <a href="https://github.com/homebridge/homebridge/wiki/Install-Homebridge-on-Synology-DSM" rel="noopener" target="_blank">Homebridge wiki’s Synology steps</a> show. It creates a <code>homebridge</code> shared folder for the config. Docker works too: use the Docker option.</p>}
          <dl className="hb-paths">
            <dt>config.json</dt><dd className="mono">{STORAGE[platform].config}</dd>
            <dt>Storage folder</dt><dd className="mono">{STORAGE[platform].storage}</dd>
            <dt>Restart</dt><dd className="mono">{STORAGE[platform].restart}</dd>
          </dl>
          <h3>Back up</h3>
          <p>The easiest backup is in the Homebridge UI: Settings → Backup &amp; Restore → Backup Now. It saves the whole storage folder (config.json, cached accessories and HomeKit pairings) and reinstalls plugins on restore. Without the UI, copy the storage folder:</p>
          <OutputBox tool={TOOL} label="backup-homebridge.sh" value={backupScript(platform, run.dataPath)} filename="backup-homebridge.sh" mime="text/x-shellscript" minRows={10} />
        </>
      )}

      <details className="hb-compare">
        <summary>Homebridge, Home Assistant’s HomeKit Bridge or Matter?</summary>
        <div className="hb-compare-grid">
          <div><h3>Homebridge</h3><p>A program with plugins that bring devices without HomeKit support into Apple Home. Each bridge holds up to {MAX_BRIDGED} accessories; child bridges run plugins in their own process.</p></div>
          <div><h3>HomeKit Bridge (Home Assistant)</h3><p>An integration that puts Home Assistant’s own entities in Apple Home. Bridge mode by default; accessory mode is needed for cameras, locks, TVs and activity-based remotes. Configurable in YAML (<code>homekit:</code>) or the UI. <Link href="/apps/home-assistant-yaml">Build its YAML</Link>.</p></div>
          <div><h3>Matter</h3><p>A standard that works with Apple Home, Google Home, Amazon Alexa, SmartThings and others. Homebridge 2 can share accessories over Matter too, off by default, for plugins that support it; turn it on in the Homebridge UI.</p></div>
        </div>
        <p className="muted small">If you already run Home Assistant, its HomeKit Bridge usually avoids a second system; Homebridge suits a setup without Home Assistant, or a device only a Homebridge plugin supports. Sources: <a href="https://www.home-assistant.io/integrations/homekit/" rel="noopener" target="_blank">Home Assistant: HomeKit Bridge</a>, <a href="https://github.com/homebridge/homebridge/wiki/Connecting-Homebridge-To-HomeKit" rel="noopener" target="_blank">Homebridge wiki: Connecting Homebridge to HomeKit</a>.</p>
      </details>

      <p className="muted small">
        Plugin forms come from each plugin’s own config.schema.json, pinned versions checked {PLUGINS_CHECKED}.
        Checked against {CHECKED_RELEASE}’s own config checks, the Homebridge wiki and the official Docker image’s README. Last checked {LAST_CHECKED}. Your config is kept in this browser only.
        For Home Assistant’s own HomeKit Bridge, use the <Link href="/apps/home-assistant-yaml">Home Assistant YAML Generator</Link> (Configuration tab).
        <SourceLinks sources={SOURCES} />
      </p>
    </div>
  )
}
