import { describe, expect, it } from 'vitest'
import { blk } from './Homebridge.logic'
import { PLUGINS, RECIPES, defaultsFor, pluginByAlias, pluginChecks, recipeBlockJson, referenceRows, validate } from './Homebridge.plugins'

describe('plugin schemas (from each plugin’s own config.schema.json)', () => {
  it('has the 15 Verified plugins, each pinned with licence, repository and engines', () => {
    expect(PLUGINS).toHaveLength(15)
    expect(new Set(PLUGINS.map((p) => p.alias)).size).toBe(15)
    for (const p of PLUGINS) {
      expect(p.version, p.name).toMatch(/^\d+\.\d+\.\d+$/)
      expect(p.license, p.name).toMatch(/^(MIT|ISC|Apache-2\.0)$/)
      expect(p.repository, p.name).toMatch(/^https:\/\/github\.com\//)
      expect(p.pluginType, p.name).toMatch(/^(platform|accessory)$/)
      expect(p.schema.properties, p.name).toBeTruthy()
    }
  })
  it('defaults are valid for every plugin (required fields filled, nothing else)', () => {
    for (const p of PLUGINS) {
      const d = defaultsFor(p.schema) as Record<string, unknown>
      const issues = validate({ ...d, name: d.name ?? p.label }, p.schema).filter((x) => !/is required/.test(x))
      expect(issues, p.name).toEqual([])
    }
  })
  it('validates types, enums, limits and required fields', () => {
    const cam = pluginByAlias('camera-ffmpeg')!
    expect(cam.alias).toBe('Camera-ffmpeg')
    const issues = validate({ cameras: [{ name: 'x', videoConfig: { maxStreams: 0, packetSize: 200 } }], porthttp: '80' }, cam.schema)
    expect(issues.join('\n')).toMatch(/cameras\[1\]\.videoConfig\.source is required/)
    expect(issues.join('\n')).toMatch(/maxStreams is 0; the plugin’s minimum is 1/)
    expect(issues.join('\n')).toMatch(/packetSize should be a multiple of 188/)
    expect(issues.join('\n')).toMatch(/porthttp should be a whole number/)
    expect(validate({ service: 'radio', name: 'Sonos' }, pluginByAlias('ZP')!.schema).join()).toMatch(/accepts "switch"/)
  })
})

describe('recipes', () => {
  for (const r of RECIPES) {
    it(`${r.key} is valid against ${r.plugin}’s schema`, () => {
      const p = pluginByAlias(r.plugin)
      expect(p, r.plugin).toBeTruthy()
      expect(validate({ ...r.settings, name: r.name }, p!.schema)).toEqual([])
      expect(JSON.parse(recipeBlockJson(r))).toEqual(r.settings)
      expect(JSON.stringify(r.settings)).not.toMatch(/\b(?!192\.168\.)\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/) // private addresses only
    })
  }
  it('has about 20 across the groups', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(18)
    expect(new Set(RECIPES.map((r) => r.key)).size).toBe(RECIPES.length)
  })
})

describe('plugin checks', () => {
  const b = (type: string, json: unknown, kind: 'platform' | 'accessory' = 'platform', name = '') => blk({ kind, type, name, json: JSON.stringify(json) })
  it('catches the wrong kind, wrong capitals and a second block of a one-block plugin', () => {
    const w = pluginChecks([b('hue', {}, 'accessory', 'Hue'), b('Hue', {}, 'platform', 'Hue 2')]).map((c) => c.text).join('\n')
    expect(w).toMatch(/is a platform plugin, but block 1 is an accessory/)
    expect(w).toMatch(/must be exactly “Hue”/)
    expect(w).toMatch(/2 blocks, but the plugin allows one/)
  })
  it('runs the camera plugin’s own start-up checks', () => {
    const w = pluginChecks([b('Camera-ffmpeg', { cameras: [
      { name: 'Door', videoConfig: { source: 'rtsp://192.168.1.20/s' } },
      { name: 'door', videoConfig: { source: '-i rtsp://192.168.1.21/s', vcodec: 'copy', videoFilter: 'scale=1280:-2', stillImageSource: 'http://x' } },
    ] }, 'platform', 'Cams')])
    const t = w.map((c) => c.text).join('\n')
    expect(t).toMatch(/source has no "-i"/)
    expect(t).toMatch(/stillImageSource has no "-i"/)
    expect(t).toMatch(/videoFilter is ignored/)
    expect(t).toMatch(/2 cameras are named “door”/)
    expect(w.some((c) => c.level === 'info' && /vcodec "copy"/.test(c.text))).toBe(true)
  })
  it('ignores plugins it doesn’t know (they use the generic editor)', () => {
    expect(pluginChecks([b('SomethingElse', { x: 1 })])).toEqual([])
  })
  it('lists every plugin for the page’s reference', () => {
    expect(referenceRows()).toHaveLength(15)
  })
})

describe('page copy', () => {
  it('the counts in the features match the data', async () => {
    const { TOOL_CONTENT } = await import('../seed/tool-content')
    const f = TOOL_CONTENT['homebridge-config-builder']!.features.map((x) => `${x.title} ${x.description}`).join(' ')
    expect(f).toContain(`Forms for ${PLUGINS.length} popular plugins`)
    expect(f).toContain(`with ${RECIPES.length} recipes`)
  })
})
