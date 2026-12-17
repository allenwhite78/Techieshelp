// Homebridge Config Builder (smart home handoff §2.1, §2.4–2.6): config.json for the main bridge, child bridges and
// plugin blocks, checks, paste-in, and the files to run it. Every rule here was checked against Homebridge v2.5.1's
// own source (src/server.ts, src/bridgeService.ts, src/util/pin.ts), HAP-NodeJS and the Homebridge wiki and Docker
// README in December 2026 (SOURCES). Nothing is from memory.

export const LAST_CHECKED = 'December 2026'
export const CHECKED_RELEASE = 'Homebridge 2.5.1'
export const SOURCES = [
  { label: 'Homebridge 2.5.1: config loading and checks (src/server.ts)', url: 'https://github.com/homebridge/homebridge/blob/v2.5.1/src/server.ts' },
  { label: 'Homebridge 2.5.1: bridge settings (src/bridgeService.ts)', url: 'https://github.com/homebridge/homebridge/blob/v2.5.1/src/bridgeService.ts' },
  { label: 'Homebridge 2.5.1: setup codes HomeKit refuses (src/util/pin.ts)', url: 'https://github.com/homebridge/homebridge/blob/v2.5.1/src/util/pin.ts' },
  { label: 'Homebridge: config-sample.json', url: 'https://github.com/homebridge/homebridge/blob/v2.5.1/config-sample.json' },
  { label: 'HAP-NodeJS: advertisers and the 149-accessory bridge limit (Accessory.ts)', url: 'https://github.com/homebridge/HAP-NodeJS/blob/latest/src/lib/Accessory.ts' },
  { label: 'Homebridge wiki: Child Bridges', url: 'https://github.com/homebridge/homebridge/wiki/Child-Bridges' },
  { label: 'Homebridge wiki: Install Homebridge on Debian or Ubuntu Linux', url: 'https://github.com/homebridge/homebridge/wiki/Install-Homebridge-on-Debian-or-Ubuntu-Linux' },
  { label: 'Homebridge wiki: Install Homebridge on macOS', url: 'https://github.com/homebridge/homebridge/wiki/Install-Homebridge-on-macOS' },
  { label: 'Homebridge wiki: Install Homebridge on Synology DSM', url: 'https://github.com/homebridge/homebridge/wiki/Install-Homebridge-on-Synology-DSM' },
  { label: 'Homebridge wiki: Backup and Restore', url: 'https://github.com/homebridge/homebridge/wiki/Backup-and-Restore' },
  { label: 'homebridge/docker-homebridge: README (Docker Compose)', url: 'https://github.com/homebridge/docker-homebridge' },
]

// ---------- Rules from Homebridge's own code ----------

/** Six colon-separated pairs of upper-case hex (Homebridge upper-cases the value first). */
export const MAC = /^(?:[0-9A-F]{2}:){5}[0-9A-F]{2}$/
export const PIN_FORMAT = /^\d{3}-\d{2}-\d{3}$/
/** Codes HomeKit refuses: all one digit, 123-45-678 and 876-54-321. */
export const REFUSED_PINS = new Set([...Array.from({ length: 10 }, (_, d) => `${d}${d}${d}-${d}${d}-${d}${d}${d}`), '123-45-678', '876-54-321'])
/** The default and sample setup code: public, so anyone on the network can pair an unpaired bridge with it. */
export const DEFAULT_PIN = '031-45-154'
export const ADVERTISERS = ['ciao', 'bonjour-hap', 'avahi', 'resolved'] as const
export type Advertiser = (typeof ADVERTISERS)[number]
export const ADVERTISER_NOTE: Record<Advertiser, string> = {
  ciao: 'Built in (@homebridge/ciao). Works everywhere; the usual choice.',
  'bonjour-hap': 'The older built-in advertiser.',
  avahi: 'Uses the system’s Avahi daemon over D-Bus (Linux).',
  resolved: 'Uses systemd-resolved over D-Bus (Linux).',
}
/** HAP-NodeJS refuses to bridge more than this many accessories on one bridge. */
export const MAX_BRIDGED = 149
/** The Homebridge UI's platform block, and its default port. */
export const UI_PLATFORM = 'config'
export const UI_PORT = 8581
export const DEFAULT_BRIDGE_PORT = 51826

// ---------- Generators ----------

type Rand = (n: number) => number
/** A random integer in [0, n). Uses the browser's or Node's crypto. */
export const cryptoRand: Rand = (n) => {
  const a = new Uint32Array(1)
  globalThis.crypto.getRandomValues(a)
  return a[0]! % n
}
const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0')

/** A random, locally administered, unicast MAC-style username (first byte xxxxxx10), like 0E:… */
export function newUsername(rand: Rand = cryptoRand): string {
  const first = (rand(64) << 2) | 0b10
  return [first, ...Array.from({ length: 5 }, () => rand(256))].map(hex2).join(':')
}

/** A random setup code in the form 123-45-678 that HomeKit accepts (never refused, never the default). */
export function newPin(rand: Rand = cryptoRand): string {
  for (;;) {
    const d = Array.from({ length: 8 }, () => rand(10)).join('')
    const pin = `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`
    if (!REFUSED_PINS.has(pin) && pin !== DEFAULT_PIN) return pin
  }
}

/** A port for a new child bridge: outside the accessory port pool and not already used. */
export function newChildPort(used: number[], pool?: { start: number; end: number }, rand: Rand = cryptoRand): number {
  for (let i = 0; i < 500; i++) {
    const p = 51830 + rand(9000)
    if (used.includes(p) || p === UI_PORT || (pool && p >= pool.start && p <= pool.end)) continue
    return p
  }
  return 51900
}

// ---------- The form's model ----------

export type ChildBridge = { enabled: boolean; username: string; port: string; pin: string; name: string; extra: string }
export type Block = {
  kind: 'platform' | 'accessory'
  /** The platform or accessory name the plugin registers (e.g. "config", "Camera-ffmpeg", "DummySwitch"). */
  type: string
  name: string
  /** Every other setting of the block, as JSON object text (the generic editor). */
  json: string
  child: ChildBridge
}
export type Bridge = {
  name: string; username: string; port: string; pin: string; advertiser: '' | Advertiser; bind: string
  manufacturer: string; model: string
  /** Other bridge settings (hap, matter, setupID, env…), kept as JSON object text. */
  extra: string
}
export type HbState = {
  bridge: Bridge
  description: string
  portsStart: string; portsEnd: string
  disabledPlugins: string
  blocks: Block[]
  /** Top-level keys this form doesn't edit (plugins, matterPorts…), kept as JSON object text. */
  extra: string
}

export const child = (p: Partial<ChildBridge> = {}): ChildBridge => ({ enabled: false, username: '', port: '', pin: '', name: '', extra: '', ...p })
export const blk = (p: Partial<Block> & Pick<Block, 'kind' | 'type'>): Block => ({ name: '', json: '{}', ...p, child: child(p.child) })
export const uiBlock = (): Block => blk({ kind: 'platform', type: UI_PLATFORM, name: 'Config', json: JSON.stringify({ port: UI_PORT }, null, 2) })

/** The starting form with no username or pin yet: the same on the server and in the browser (the page fills them in). */
export function blankState(): HbState {
  return {
    bridge: { name: 'Homebridge', username: '', port: String(DEFAULT_BRIDGE_PORT), pin: '', advertiser: 'ciao', bind: '', manufacturer: '', model: '', extra: '' },
    description: '',
    portsStart: '', portsEnd: '',
    disabledPlugins: '',
    blocks: [uiBlock()],
    extra: '',
  }
}

/** A new config with a fresh username and pin. */
export function emptyState(rand: Rand = cryptoRand): HbState {
  const s = blankState()
  return { ...s, bridge: { ...s.bridge, username: newUsername(rand), pin: newPin(rand) } }
}

// ---------- Building config.json ----------

type O = Record<string, unknown>
const isObj = (x: unknown): x is O => !!x && typeof x === 'object' && !Array.isArray(x)
const list = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean)
const portNum = (s: string): number | string | undefined => {
  const t = s.trim()
  if (!t) return undefined
  return /^\d+$/.test(t) ? Number(t) : t
}

/** Parses a JSON-object text box; returns the object, or the error to show. */
export function objText(s: string): { obj: O; error?: string } {
  if (!s.trim()) return { obj: {} }
  try {
    const v = JSON.parse(s) as unknown
    return isObj(v) ? { obj: v } : { obj: {}, error: 'must be a JSON object: { … }' }
  } catch (e) {
    return { obj: {}, error: (e as Error).message }
  }
}

function childObj(c: ChildBridge): O | undefined {
  if (!c.enabled) return undefined
  const o: O = { username: c.username.trim().toUpperCase() }
  const port = portNum(c.port)
  if (port !== undefined) o.port = port
  if (c.pin.trim()) o.pin = c.pin.trim()
  if (c.name.trim()) o.name = c.name.trim()
  return { ...o, ...objText(c.extra).obj }
}

export function blockObj(b: Block): O {
  const rest = objText(b.json).obj
  const o: O = { [b.kind]: b.type.trim() }
  if (b.name.trim()) o.name = b.name.trim()
  for (const [k, v] of Object.entries(rest)) if (k !== b.kind && k !== 'name' && k !== '_bridge') o[k] = v
  const c = childObj(b.child)
  if (c) o._bridge = c
  return o
}

/** The config object, keys in Homebridge's own order (bridge, description, ports, accessories, platforms, then the rest). */
export function configObj(s: HbState): O {
  const b = s.bridge
  const bridge: O = { name: b.name.trim() || 'Homebridge', username: b.username.trim().toUpperCase() }
  const port = portNum(b.port)
  if (port !== undefined) bridge.port = port
  bridge.pin = b.pin.trim()
  if (b.advertiser) bridge.advertiser = b.advertiser
  const bind = list(b.bind)
  if (bind.length) bridge.bind = bind.length === 1 ? bind[0] : bind
  if (b.manufacturer.trim()) bridge.manufacturer = b.manufacturer.trim()
  if (b.model.trim()) bridge.model = b.model.trim()
  Object.assign(bridge, objText(b.extra).obj)

  const o: O = { bridge }
  if (s.description.trim()) o.description = s.description.trim()
  const ps = portNum(s.portsStart), pe = portNum(s.portsEnd)
  if (ps !== undefined || pe !== undefined) o.ports = { start: ps, end: pe }
  o.accessories = s.blocks.filter((x) => x.kind === 'accessory').map(blockObj)
  o.platforms = s.blocks.filter((x) => x.kind === 'platform').map(blockObj)
  const dp = list(s.disabledPlugins)
  if (dp.length) o.disabledPlugins = dp
  for (const [k, v] of Object.entries(objText(s.extra).obj)) if (!(k in o)) o[k] = v
  return o
}

export const configJson = (s: HbState) => `${JSON.stringify(configObj(s), null, 2)}\n`

// ---------- Paste-in ----------

export type ParseError = { message: string; line?: number; col?: number; hint?: string }

const lineCol = (text: string, at: number) => {
  const before = text.slice(0, at)
  return { line: before.split('\n').length, col: at - before.lastIndexOf('\n') }
}

/**
 * Reads a pasted config.json the way Homebridge does (JSON.parse, after removing a byte order mark),
 * and explains the two mistakes people make most: comments and trailing commas.
 */
export function parseConfig(text: string): { state: HbState; warnings: string[] } | { error: ParseError } {
  const src = text.replace(/^﻿/, '')
  if (!src.trim()) return { error: { message: 'Paste a config.json first.' } }
  let raw: unknown
  try {
    raw = JSON.parse(src)
  } catch (e) {
    // Engines word this differently; keep the reason, drop their own position (we add line and column).
    const msg = (e as Error).message.replace(/\s*\(line \d+ column \d+\)/, '').replace(/\s+in JSON at position \d+.*$/, '')
    const pos = /position (\d+)/.exec((e as Error).message)
    const at = pos ? Number(pos[1]) : -1
    const where = at >= 0 ? lineCol(src, at) : {}
    const comment = /^\s*(\/\/|\/\*)|[^:"]\/\/[^"\n]*$/m.exec(src)
    const trailing = /,\s*[}\]]/.exec(src)
    const hint = comment ? `There’s a comment at line ${lineCol(src, comment.index + (comment[1] ? comment[0].indexOf(comment[1]) : 1)).line}. JSON has no comments, and Homebridge won’t start with one: delete it.`
      : trailing ? `There’s a comma before a closing bracket at line ${lineCol(src, trailing.index).line}. Delete the last comma in that list or block.`
      : 'Check the line above for a missing comma, quote or bracket.'
    return { error: { message: `Not valid JSON: ${msg}`, ...where, hint } }
  }
  if (!isObj(raw)) return { error: { message: 'A config.json must be one object ({ … }) with a "bridge" section.' } }
  const warnings: string[] = []
  const br = isObj(raw.bridge) ? raw.bridge : {}
  if (!isObj(raw.bridge)) warnings.push('There’s no "bridge" section, so Homebridge would use its default bridge. One has been filled in below.')
  const take = (k: string) => { const v = br[k]; return v === undefined || v === null ? '' : String(v) }
  const known = new Set(['name', 'username', 'port', 'pin', 'advertiser', 'bind', 'manufacturer', 'model'])
  const bridgeExtra = Object.fromEntries(Object.entries(br).filter(([k]) => !known.has(k)))
  const bind = Array.isArray(br.bind) ? br.bind.join('\n') : take('bind')

  const blocks: Block[] = []
  for (const kind of ['accessories', 'platforms'] as const) {
    const v = raw[kind]
    if (v === undefined || v === null) continue
    if (!Array.isArray(v)) { warnings.push(`"${kind}" isn’t a list ([ … ]), so Homebridge ignores it.`); continue }
    v.forEach((e, i) => {
      if (!isObj(e)) { warnings.push(`Entry ${i + 1} in ${kind} isn’t an object, so Homebridge skips it.`); return }
      const k = kind === 'accessories' ? 'accessory' : 'platform'
      const { [k]: type, name, _bridge, ...rest } = e
      const cb = isObj(_bridge) ? _bridge : null
      const { username, port, pin, name: cname, ...cextra } = cb ?? {}
      blocks.push(blk({
        kind: k, type: type === undefined ? '' : String(type), name: name === undefined ? '' : String(name), json: JSON.stringify(rest, null, 2),
        child: cb ? { enabled: true, username: username === undefined ? '' : String(username), port: port === undefined ? '' : String(port), pin: pin === undefined ? '' : String(pin), name: cname === undefined ? '' : String(cname), extra: Object.keys(cextra).length ? JSON.stringify(cextra, null, 2) : '' } : child(),
      }))
    })
  }
  const ports = isObj(raw.ports) ? raw.ports : null
  const top = new Set(['bridge', 'description', 'ports', 'accessories', 'platforms', 'disabledPlugins'])
  const extra = Object.fromEntries(Object.entries(raw).filter(([k]) => !top.has(k)))
  return {
    warnings,
    state: {
      bridge: { name: take('name') || 'Homebridge', username: take('username'), port: take('port'), pin: take('pin'), advertiser: (ADVERTISERS as readonly string[]).includes(take('advertiser')) ? (take('advertiser') as Advertiser) : '', bind, manufacturer: take('manufacturer'), model: take('model'), extra: Object.keys(bridgeExtra).length ? JSON.stringify(bridgeExtra, null, 2) : '' },
      description: typeof raw.description === 'string' ? raw.description : '',
      portsStart: ports?.start === undefined ? '' : String(ports.start), portsEnd: ports?.end === undefined ? '' : String(ports.end),
      disabledPlugins: Array.isArray(raw.disabledPlugins) ? raw.disabledPlugins.join('\n') : '',
      blocks,
      extra: Object.keys(extra).length ? JSON.stringify(extra, null, 2) : '',
    },
  }
}

// ---------- Checks ----------

export type Check = { level: 'warn' | 'info' | 'ok'; text: string }
const SECRET_KEY = /pass(word)?|token|secret|api[_-]?key|auth(orization)?$|credential|refresh/i

function pinChecks(pin: string, where: string): Check[] {
  const p = pin.trim()
  if (!p) return [{ level: 'warn', text: `${where} has no pin. Generate one.` }]
  if (!PIN_FORMAT.test(p)) return [{ level: 'warn', text: `${where} pin “${p}” isn’t in the form 123-45-678. The Home app can’t pair with it.` }]
  if (REFUSED_PINS.has(p)) return [{ level: 'warn', text: `${where} pin ${p} is one HomeKit refuses as too easy to guess. Generate another.` }]
  if (p === DEFAULT_PIN) return [{ level: 'warn', text: `${where} uses ${DEFAULT_PIN}, the public sample code: until it’s paired, anyone on your network can pair it. Generate your own.` }]
  return []
}
const portOf = (s: string): number | null => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : null)

/** `more` adds checks that need more data (the plugin schemas, in Homebridge.plugins.ts) before the summary line. */
export function checks(s: HbState, more?: (blocks: Block[]) => Check[]): Check[] {
  const out: Check[] = []
  const w = (text: string) => out.push({ level: 'warn', text })
  const i = (text: string) => out.push({ level: 'info', text })
  const b = s.bridge
  const mainUser = b.username.trim().toUpperCase()

  // Main bridge
  if (!MAC.test(mainUser)) w(`The bridge username “${b.username}” must be six pairs of hex digits separated by colons, like 0E:4A:2B:9C:11:7D. Homebridge won’t start with it.`)
  out.push(...pinChecks(b.pin, 'The bridge'))
  const mainPort = portOf(b.port)
  if (b.port.trim() && (mainPort === null || mainPort < 1 || mainPort > 65535)) w(`The bridge port “${b.port}” must be a whole number from 1 to 65535 (or leave it empty for a random port).`)
  if (!b.port.trim() || mainPort === 0) i('The bridge has no fixed port, so it picks a free one at each start. A fixed port (51826 is usual) makes firewall rules easier.')
  const ex = objText(b.extra)
  if (ex.error) w(`Other bridge settings: ${ex.error}.`)

  // Port pool
  const ps = portOf(s.portsStart), pe = portOf(s.portsEnd)
  const pool = ps !== null && pe !== null ? { start: ps, end: pe } : null
  if ((s.portsStart.trim() || s.portsEnd.trim()) && !pool) w('The accessory port range needs both a start and an end, as whole numbers. Homebridge ignores it otherwise.')
  if (pool && pool.start > pool.end) w('The accessory port range starts after it ends. Homebridge ignores it.')

  // Blocks
  const ports: { port: number; who: string; bridge?: string }[] = []
  if (mainPort) ports.push({ port: mainPort, who: 'the main bridge' })
  const users = new Map<string, { who: string; kind: Block['kind']; type: string }[]>()
  const names = new Map<string, number>()
  let accessoriesOnMain = 0
  let uiBlocks = 0
  for (const [k, x] of s.blocks.entries()) {
    const who = `${x.kind === 'platform' ? 'Platform' : 'Accessory'} ${x.name.trim() || x.type.trim() || k + 1}`
    if (!x.type.trim()) w(`${who} needs its ${x.kind} name (what the plugin registers, from its README or config.schema.json).`)
    if (x.kind === 'accessory' && !x.name.trim()) w(`${who} needs a name: Homebridge skips accessories without one.`)
    if (x.kind === 'accessory' && !x.child.enabled) accessoriesOnMain++
    const j = objText(x.json)
    if (j.error) w(`${who}: the settings box ${j.error}.`)
    for (const key of Object.keys(j.obj)) if (SECRET_KEY.test(key) && j.obj[key]) i(`${who} has a ${key} in it. config.json keeps it as plain text: protect the file and every backup of it.`)
    const nm = x.name.trim().toLowerCase()
    if (nm) names.set(nm, (names.get(nm) ?? 0) + 1)
    if (x.kind === 'platform' && x.type.trim() === UI_PLATFORM) {
      uiBlocks++
      const up = typeof j.obj.port === 'number' ? j.obj.port : UI_PORT
      ports.push({ port: up, who: 'the Homebridge UI' })
    }
    if (x.child.enabled) {
      const cu = x.child.username.trim().toUpperCase()
      if (!cu) w(`${who} is a child bridge with no username. Generate one.`)
      else if (!MAC.test(cu)) w(`${who}: the child bridge username “${x.child.username}” must be six pairs of hex digits separated by colons.`)
      else if (cu === mainUser) w(`${who}: the child bridge has the same username as the main bridge. Homebridge refuses it: generate a new one.`)
      else users.set(cu, [...(users.get(cu) ?? []), { who, kind: x.kind, type: x.type.trim() }])
      if (x.child.pin.trim()) out.push(...pinChecks(x.child.pin, `The child bridge of ${who}`))
      const cp = portOf(x.child.port)
      if (x.child.port.trim() && cp === null) w(`${who}: the child bridge port must be a whole number.`)
      if (cp) {
        // Accessories sharing one child bridge share its port too: count each bridge once.
        if (!ports.some((x) => x.port === cp && x.bridge === cu)) ports.push({ port: cp, who: `the child bridge of ${who}`, bridge: cu })
        if (pool && cp >= pool.start && cp <= pool.end) w(`${who}: its child bridge port ${cp} is inside the accessory port range (${pool.start}–${pool.end}). A camera or TV can be given the same port, and whichever starts second fails. Pick a port outside the range.`)
      } else if (!x.child.port.trim()) i(`${who}: the child bridge has no fixed port, so it changes at each start. Set one (the Homebridge UI does) to keep firewall rules stable.`)
      const ce = objText(x.child.extra)
      if (ce.error) w(`${who}: other child bridge settings ${ce.error}.`)
    }
  }
  for (const [u, who] of users) {
    if (who.length < 2) continue
    const platforms = who.filter((x) => x.kind === 'platform')
    const types = new Set(who.map((x) => `${x.kind}:${x.type}`))
    if (platforms.length || types.size > 1) w(`${who.map((x) => x.who).join(' and ')} share the child bridge username ${u}. Only accessories of the same type may share one; every platform needs its own. Homebridge refuses the second.`)
  }
  const seen = new Map<number, string>()
  for (const p of ports) {
    if (p.port < 1 || p.port > 65535) w(`${p.who}: port ${p.port} is outside 1–65535.`)
    const first = seen.get(p.port)
    if (first) w(`${p.who} and ${first} both use port ${p.port}. Each bridge and the UI need their own.`)
    else seen.set(p.port, p.who)
  }
  for (const [n, c] of names) if (c > 1) w(`${c} blocks are named “${n}”. Accessories with the same name confuse the Home app: give each its own.`)
  if (accessoriesOnMain > MAX_BRIDGED) w(`${accessoriesOnMain} accessories are on the main bridge. HomeKit bridges hold at most ${MAX_BRIDGED}: move some to child bridges.`)
  if (!uiBlocks) i('There’s no Homebridge UI block (platform "config"). Without it you manage Homebridge from config.json and the command line only.')
  if (uiBlocks > 1) w('There’s more than one Homebridge UI block (platform "config"). Keep one.')
  const te = objText(s.extra)
  if (te.error) w(`Other top-level settings: ${te.error}.`)
  if (more) out.push(...more(s.blocks))
  const total = s.blocks.length
  if (!out.some((x) => x.level === 'warn')) out.push({ level: 'ok', text: `Valid config.json: one main bridge, ${s.blocks.filter((x) => x.child.enabled).length} child bridge${s.blocks.filter((x) => x.child.enabled).length === 1 ? '' : 's'} and ${total} block${total === 1 ? '' : 's'}. Save it as config.json in the storage folder, then restart Homebridge.` })
  return out
}

// ---------- Run it ----------

export type RunOpts = { tz: string; avahi: boolean; runAsUser: boolean; puid: string; pgid: string; dataPath: string; hostname: string }
export const RUN_DEFAULTS: RunOpts = { tz: 'Europe/London', avahi: true, runAsUser: false, puid: '1000', pgid: '1000', dataPath: './volumes/homebridge', hostname: 'homebridge' }

/** docker-compose.yml for the official image, as its README shows it (host networking is required for HomeKit). */
export function dockerCompose(o: RunOpts): string {
  const env = [`TZ=${o.tz.trim() || 'UTC'}`, `ENABLE_AVAHI=${o.avahi ? 1 : 0}`, ...(o.runAsUser ? ['HOMEBRIDGE_RUN_AS_USER=1', `PUID=${o.puid.trim() || '1000'}`, `PGID=${o.pgid.trim() || '1000'}`] : [])]
  return [
    'services:',
    '  homebridge:',
    '    image: homebridge/homebridge:latest',
    '    container_name: homebridge',
    '    restart: always',
    '    # Required: HomeKit finds Homebridge over mDNS, which needs the host network',
    '    network_mode: host',
    ...(o.hostname.trim() ? [`    hostname: ${o.hostname.trim()}`] : []),
    '    volumes:',
    `      - ${o.dataPath.trim() || './volumes/homebridge'}:/homebridge`,
    '    environment:',
    ...env.map((e) => `      - ${e}`),
    '    stop_grace_period: 30s',
    '    logging:',
    '      driver: json-file',
    '      options:',
    "        max-size: '10m'",
    "        max-file: '1'",
    '',
  ].join('\n')
}

export const APT_STEPS = [
  '# Debian, Ubuntu or Raspberry Pi OS (x86_64, arm64 or armhf). From the Homebridge wiki.',
  'sudo apt-get update',
  'sudo apt-get install -y curl gpg',
  'curl -sSfL https://repo.homebridge.io/KEY.gpg | sudo gpg --dearmor | sudo tee /usr/share/keyrings/homebridge.gpg > /dev/null',
  'echo "deb [signed-by=/usr/share/keyrings/homebridge.gpg] https://repo.homebridge.io stable main" | sudo tee /etc/apt/sources.list.d/homebridge.list > /dev/null',
  'sudo apt-get update',
  'sudo apt-get install homebridge',
  '',
  '# Then open http://<this machine’s address>:8581 (hostname -I shows it).',
  '# config.json: /var/lib/homebridge/config.json',
  '# Restart: sudo hb-service restart   Logs: sudo hb-service logs',
  '# Add a plugin: sudo hb-service add homebridge-example',
  '# Update later: sudo apt-get update && sudo apt-get upgrade homebridge',
  '',
].join('\n')

export type Platform = 'docker' | 'apt' | 'macos' | 'synology'
/** Where config.json and the storage folder are, per install type (Homebridge wiki and Docker README). */
export const STORAGE: Record<Platform, { config: string; storage: string; restart: string }> = {
  docker: { config: '<data folder>/config.json (./volumes/homebridge on the host)', storage: '/homebridge in the container', restart: 'docker restart homebridge' },
  apt: { config: '/var/lib/homebridge/config.json', storage: '/var/lib/homebridge', restart: 'sudo hb-service restart' },
  macos: { config: '~/.homebridge/config.json', storage: '~/.homebridge', restart: 'sudo hb-service restart' },
  synology: { config: 'the homebridge shared folder the package creates', storage: 'the homebridge shared folder', restart: 'Package Center, or the Homebridge UI' },
}

/**
 * A backup script for the storage folder: config.json, cached accessories and HomeKit pairings (persist/).
 * Plugins (node_modules) are left out: the wiki says to reinstall them after a copy-based restore. The
 * Homebridge UI's own Backup & Restore is simpler and also reinstalls plugins.
 */
export function backupScript(p: Platform, dataPath = RUN_DEFAULTS.dataPath): string {
  const dir = p === 'docker' ? dataPath.trim() || './volumes/homebridge' : p === 'apt' ? '/var/lib/homebridge' : p === 'macos' ? '$HOME/.homebridge' : '/volume1/homebridge'
  const sudo = p === 'apt' ? 'sudo ' : ''
  return [
    '#!/bin/sh',
    '# Back up the Homebridge storage folder: config.json, accessories/ (cached accessories) and persist/ (HomeKit pairings).',
    '# The archive holds your config.json, with any passwords in it: keep it somewhere private.',
    'set -e',
    `SRC="${dir}"`,
    'DEST="$HOME/homebridge-backups"',
    'mkdir -p "$DEST"',
    `${sudo}tar -czf "$DEST/homebridge-$(date +%Y%m%d-%H%M%S).tar.gz" \\`,
    '  --exclude=node_modules --exclude=.uix-secrets \\',
    '  -C "$SRC" .',
    'echo "Saved to $DEST"',
    '# Restore: stop Homebridge, extract into the storage folder, reinstall your plugins, start Homebridge.',
    '',
  ].join('\n')
}

// ---------- Examples ----------

export type Example = { key: string; label: string; state: (rand?: Rand) => HbState }
const withBlocks = (blocks: Block[], rand: Rand = cryptoRand): HbState => ({ ...emptyState(rand), blocks: [uiBlock(), ...blocks] })
export const EXAMPLES: Example[] = [
  { key: 'blank', label: 'Just the bridge and the Homebridge UI', state: (r) => emptyState(r) },
  {
    key: 'child', label: 'A plugin on its own child bridge',
    state: (r = cryptoRand) => withBlocks([blk({ kind: 'platform', type: 'Camera-ffmpeg', name: 'Camera FFmpeg', json: JSON.stringify({ cameras: [{ name: 'Front door', videoConfig: { source: '-rtsp_transport tcp -i rtsp://192.168.1.20:554/stream1' } }] }, null, 2), child: { enabled: true, username: newUsername(r), port: String(newChildPort([DEFAULT_BRIDGE_PORT], undefined, r)), pin: '', name: '', extra: '' } })], r),
  },
  {
    // mqttthing registers the accessory "mqttthing" (its config.schema.json, 1.1.50): accessories of one type may share a child bridge.
    key: 'accessories', label: 'Two MQTT accessories of one type sharing a child bridge',
    state: (r = cryptoRand) => {
      const u = newUsername(r), p = String(newChildPort([DEFAULT_BRIDGE_PORT], undefined, r))
      const c = { enabled: true, username: u, port: p, pin: '', name: 'MQTT devices', extra: '' }
      return withBlocks([
        blk({ kind: 'accessory', type: 'mqttthing', name: 'Hall temperature', json: JSON.stringify({ type: 'temperatureSensor', url: 'mqtt://192.168.1.10', topics: { getCurrentTemperature: 'home/hall/temperature' } }, null, 2), child: c }),
        blk({ kind: 'accessory', type: 'mqttthing', name: 'Garden lights', json: JSON.stringify({ type: 'switch', url: 'mqtt://192.168.1.10', topics: { getOn: 'home/garden/lights', setOn: 'home/garden/lights/set' } }, null, 2), child: { ...c } }),
      ], r)
    },
  },
]
