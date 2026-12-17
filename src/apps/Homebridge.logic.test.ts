import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PIN, EXAMPLES, MAC, PIN_FORMAT, REFUSED_PINS, UI_PORT, backupScript, blankState, blk, checks, configJson, configObj, dockerCompose, emptyState,
  newChildPort, newPin, newUsername, parseConfig, RUN_DEFAULTS, type HbState,
} from './Homebridge.logic'

/** A predictable "random" source for tests. */
const seq = (...xs: number[]) => { let i = 0; return (n: number) => xs[i++ % xs.length]! % n }
const warns = (s: HbState) => checks(s).filter((c) => c.level === 'warn').map((c) => c.text).join('\n')

describe('generators', () => {
  it('makes locally administered, valid usernames', () => {
    for (let i = 0; i < 200; i++) {
      const u = newUsername()
      expect(u).toMatch(MAC)
      const first = parseInt(u.slice(0, 2), 16)
      expect(first & 0b11).toBe(0b10) // locally administered, unicast
    }
  })
  it('makes pins HomeKit accepts, skipping refused codes and the public default', () => {
    expect(newPin(seq(1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 4, 5, 1, 9, 3, 7))).toBe('204-51-937')
    expect(newPin(seq(0, 3, 1, 4, 5, 1, 5, 4, 8, 8, 1, 2, 3, 4, 5, 6))).toBe('881-23-456')
    for (let i = 0; i < 200; i++) {
      const p = newPin()
      expect(p).toMatch(PIN_FORMAT)
      expect(REFUSED_PINS.has(p) || p === DEFAULT_PIN).toBe(false)
    }
    expect(REFUSED_PINS.has('111-11-111') && REFUSED_PINS.has('123-45-678') && REFUSED_PINS.has('876-54-321')).toBe(true)
  })
  it('picks child bridge ports that are free and outside the accessory pool', () => {
    const pool = { start: 52100, end: 52150 }
    for (let i = 0; i < 100; i++) {
      const p = newChildPort([51826], pool)
      expect(p).not.toBe(51826)
      expect(p).not.toBe(UI_PORT)
      expect(p < pool.start || p > pool.end).toBe(true)
    }
  })
  it('the first render is the same everywhere (no username or pin until the page fills them in)', () => {
    expect(blankState()).toEqual(blankState())
    expect(blankState().bridge.username).toBe('')
  })
})

describe('config.json', () => {
  it('writes valid JSON in Homebridge’s key order, with the UI block and a child bridge', () => {
    const s = EXAMPLES.find((x) => x.key === 'child')!.state(seq(7, 3, 9, 1, 4, 2, 8, 6, 5))
    const text = configJson(s)
    const o = JSON.parse(text)
    expect(Object.keys(o)).toEqual(['bridge', 'accessories', 'platforms'])
    expect(Object.keys(o.bridge)).toEqual(['name', 'username', 'port', 'pin', 'advertiser'])
    expect(o.platforms[0]).toEqual({ platform: 'config', name: 'Config', port: 8581 })
    expect(o.platforms[1].platform).toBe('Camera-ffmpeg')
    expect(o.platforms[1]._bridge.username).toMatch(MAC)
    expect(typeof o.platforms[1]._bridge.port).toBe('number')
    expect(text).toMatch(/^\{\n {2}"bridge"/)
    expect(checks(s).filter((c) => c.level === 'warn')).toEqual([])
  })
  it('round-trips a pasted config, keeping settings it doesn’t edit', () => {
    const pasted = {
      bridge: { name: 'Contoso Home', username: '0e:4a:2b:9c:11:7d', port: 51826, pin: '204-51-937', advertiser: 'avahi', bind: ['eth0', '192.168.1.5'], firmwareRevision: '1.0', hap: { enabled: true } },
      description: 'Lab',
      ports: { start: 52100, end: 52150 },
      accessories: [{ accessory: 'mqttthing', name: 'Hall', type: 'switch', topics: { getOn: 'a' }, _bridge: { username: '0E:11:22:33:44:55', port: 51900, debugModeEnabled: true } }],
      platforms: [{ platform: 'config', name: 'Config', port: 8581, auth: 'form' }],
      disabledPlugins: ['homebridge-old'],
      matterPorts: { start: 5530, end: 5541 },
    }
    const r = parseConfig(JSON.stringify(pasted))
    if ('error' in r) throw new Error(r.error.message)
    const back = configObj(r.state)
    expect(back.bridge).toEqual({ ...pasted.bridge, username: '0E:4A:2B:9C:11:7D' })
    expect(back.accessories).toEqual(pasted.accessories)
    expect(back.platforms).toEqual(pasted.platforms)
    expect(back.ports).toEqual(pasted.ports)
    expect(back.disabledPlugins).toEqual(pasted.disabledPlugins)
    expect(back.matterPorts).toEqual(pasted.matterPorts)
    expect(back.description).toBe('Lab')
  })
  it('explains comments and trailing commas, with the line', () => {
    const c = parseConfig('{\n  "bridge": {\n    // my bridge\n    "name": "x"\n  }\n}')
    expect('error' in c && c.error.hint).toMatch(/comment at line 3/)
    const t = parseConfig('{\n  "platforms": [\n    { "platform": "config" },\n  ]\n}')
    expect('error' in t && t.error.hint).toMatch(/comma before a closing bracket at line 3/)
    expect(parseConfig('[1]')).toMatchObject({ error: { message: expect.stringMatching(/one object/) } })
    const bom = parseConfig('﻿{"bridge":{"name":"a","username":"0E:00:00:00:00:01","pin":"204-51-937"}}')
    expect('state' in bom).toBe(true)
  })
  it('notes what Homebridge would skip', () => {
    const r = parseConfig('{"accessories": {"x": 1}, "platforms": [null, {"platform": "config"}]}')
    if ('error' in r) throw new Error(r.error.message)
    expect(r.warnings.join(' ')).toMatch(/no "bridge" section/)
    expect(r.warnings.join(' ')).toMatch(/"accessories" isn’t a list/)
    expect(r.warnings.join(' ')).toMatch(/Entry 1 in platforms isn’t an object/)
  })
})

describe('checks (Homebridge 2.5.1’s own rules)', () => {
  const base = () => emptyState(seq(5, 9, 2, 8, 1, 3, 7, 4, 6, 0, 2))
  it('passes a fresh config', () => {
    expect(warns(base())).toBe('')
    expect(checks(base()).some((c) => c.level === 'ok')).toBe(true)
  })
  it('catches a bad username, refused or default pins, and a bad port', () => {
    const s = base()
    expect(warns({ ...s, bridge: { ...s.bridge, username: '0E:4A:2B' } })).toMatch(/six pairs of hex/)
    expect(warns({ ...s, bridge: { ...s.bridge, pin: '111-11-111' } })).toMatch(/HomeKit refuses/)
    expect(warns({ ...s, bridge: { ...s.bridge, pin: DEFAULT_PIN } })).toMatch(/public sample code/)
    expect(warns({ ...s, bridge: { ...s.bridge, pin: '12345678' } })).toMatch(/isn’t in the form/)
    expect(warns({ ...s, bridge: { ...s.bridge, port: '70000' } })).toMatch(/outside 1–65535/)
  })
  it('catches child bridge clashes: same as main, shared by platforms, ports and the pool', () => {
    const s = base()
    const main = s.bridge.username
    const cb = (u: string, port: string) => ({ enabled: true, username: u, port, pin: '', name: '', extra: '' })
    const t: HbState = {
      ...s, portsStart: '52100', portsEnd: '52150',
      blocks: [...s.blocks,
        blk({ kind: 'platform', type: 'A', name: 'A', child: cb(main, '51900') }),
        blk({ kind: 'platform', type: 'B', name: 'B', child: cb('0E:00:00:00:00:01', '52120') }),
        blk({ kind: 'platform', type: 'C', name: 'C', child: cb('0E:00:00:00:00:01', '8581') }),
      ],
    }
    const w = warns(t)
    expect(w).toMatch(/same username as the main bridge/)
    expect(w).toMatch(/share the child bridge username 0E:00:00:00:00:01/)
    expect(w).toMatch(/inside the accessory port range/)
    expect(w).toMatch(/both use port 8581/)
  })
  it('lets accessories of one type share a child bridge', () => {
    const s = EXAMPLES.find((x) => x.key === 'accessories')!.state()
    expect(warns(s)).toBe('')
  })
  it('catches duplicate names, missing names, bad JSON and more than 149 accessories', () => {
    const s = base()
    const many = Array.from({ length: 150 }, (_, i) => blk({ kind: 'accessory', type: 'X', name: `Lamp ${i}` }))
    expect(warns({ ...s, blocks: [...s.blocks, ...many] })).toMatch(/150 accessories are on the main bridge/)
    expect(warns({ ...s, blocks: [...s.blocks, blk({ kind: 'accessory', type: 'X', name: 'Lamp' }), blk({ kind: 'accessory', type: 'Y', name: 'lamp' })] })).toMatch(/2 blocks are named “lamp”/)
    expect(warns({ ...s, blocks: [...s.blocks, blk({ kind: 'accessory', type: 'X' })] })).toMatch(/needs a name/)
    expect(warns({ ...s, blocks: [...s.blocks, blk({ kind: 'platform', type: 'X', json: '{ "a": }' })] })).toMatch(/settings box/)
  })
  it('reminds that credentials are plain text', () => {
    const s = base()
    const c = checks({ ...s, blocks: [...s.blocks, blk({ kind: 'platform', type: 'Ring', json: '{"refreshToken":"abc"}' })] })
    expect(c.some((x) => x.level === 'info' && /plain text/.test(x.text))).toBe(true)
  })
})

describe('run it', () => {
  it('writes the image README’s Compose file with host networking', () => {
    const y = dockerCompose({ ...RUN_DEFAULTS, runAsUser: true, puid: '1001', pgid: '1001' })
    expect(y).toContain('image: homebridge/homebridge:latest')
    expect(y).toContain('network_mode: host')
    expect(y).toContain('- ./volumes/homebridge:/homebridge')
    expect(y).toContain('- TZ=Europe/London')
    expect(y).toContain('- HOMEBRIDGE_RUN_AS_USER=1')
    expect(y).toContain('- PUID=1001')
  })
  it('backs up the right folder for each install, leaving plugins and UI secrets out', () => {
    expect(backupScript('apt')).toContain('SRC="/var/lib/homebridge"')
    expect(backupScript('macos')).toContain('$HOME/.homebridge')
    expect(backupScript('docker', '/srv/hb')).toContain('SRC="/srv/hb"')
    expect(backupScript('apt')).toContain('--exclude=node_modules --exclude=.uix-secrets')
  })
})
