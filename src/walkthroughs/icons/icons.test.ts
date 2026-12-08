import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { AWS_ICONS, AZURE_ICONS } from './manifest'
import { ICON_LIBRARY } from './library.generated'
import { ICON_INFO_KEYS, vendorIconInfo } from './info'
import { withIcons } from '.'
import { baseTree, legend, THEMES, toSvg, vendorIconSvg } from '../render'
import { validateScene } from '../validate'
import { SCENES } from '../scenes'
import type { Scene } from '../types'
import { comparisonScene, type PaneDef } from '../comparison'

const tiny = (over: Partial<Scene> = {}): Scene => ({
  slug: 'icon-test', title: 'Icon test', summary: 's', category: 'cloud-infrastructure', notation: 'azure', canvas: { w: 600, h: 400 },
  groups: [{ id: 'vnet', kind: 'azure:virtual-network', label: 'Hub VNet', x: 10, y: 10, w: 400, h: 300 }],
  nodes: [
    { id: 'a', kind: 'azure:virtual-machine', label: 'VM-A', x: 40, y: 60 },
    { id: 'b', kind: 'azure:virtual-machine', label: 'VM-B', x: 240, y: 60 },
    { id: 'e', kind: 'azure:entra-id', label: 'Microsoft Entra ID', x: 40, y: 200 },
  ],
  edges: [{ id: 'ab', from: 'a', to: 'b', kind: 'net:flow' }],
  steps: [{ id: 's1', title: 'One', caption: 'A caption.', actions: [] }],
  related: {},
  ...over,
})

describe('vendor icons', () => {
  it('imports every icon in the manifest, with a name and a description', () => {
    for (const [vendor, man] of [['aws', AWS_ICONS], ['azure', AZURE_ICONS]] as const) {
      expect(Object.keys(ICON_LIBRARY[vendor]).sort()).toEqual(Object.keys(man).sort())
      for (const [k, src] of Object.entries(man)) {
        expect(ICON_LIBRARY[vendor][k].name).toBe(src.name)
        expect(vendorIconInfo(vendor, k)?.blurb, `${vendor}:${k}`).toBeTruthy()
      }
      expect(ICON_INFO_KEYS[vendor].filter((k) => !(k in man))).toEqual([])
    }
  })

  it('keeps the artwork exactly as supplied: only ids are re-prefixed, nothing else changes', () => {
    for (const vendor of ['aws', 'azure'] as const) for (const ic of Object.values(ICON_LIBRARY[vendor])) {
      for (const th of [THEMES.light, THEMES.dark]) {
        const v = th.name === 'dark' && ic.dark ? ic.dark : ic.light
        const out = vendorIconSvg(ic, th, 0, 0, 48, 'p-')
        const inner = out.slice(out.indexOf('>') + 1, out.lastIndexOf('</svg>'))
        expect(inner.replace(/(id="|url\(#|href="#)p-/g, '$1')).toBe(v.body)
        expect(out).toContain(`viewBox="${v.viewBox}"`)
        expect(out).toContain('preserveAspectRatio="xMidYMid meet"')
      }
    }
  })

  it('attaches only the icons a scene uses', () => {
    const s = withIcons(tiny())
    expect(Object.keys(s.icons ?? {}).sort()).toEqual(['azure:virtual-machine', 'azure:virtual-network'])
    const plain = SCENES['kerberos-authentication']
    expect(plain.icons).toBeUndefined()
  })

  it('draws the product name under each icon, a box where there is no icon, and unique ids per copy', () => {
    const svg = toSvg(baseTree(withIcons(tiny()), THEMES.light, 'u-'))
    expect(svg.match(/Azure Virtual Machines/g)?.length).toBe(2)
    expect(svg).toContain('Azure Virtual Network')
    expect(svg).toContain('Microsoft Entra ID')
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBe(new Set(ids).size)
  })

  it('lists vendor icons in the key with their product names', () => {
    const keys = legend(withIcons(tiny()))
    expect(keys.map((k) => k.label)).toEqual(expect.arrayContaining(['Azure Virtual Machines', 'Azure Virtual Network']))
  })

  it('keeps vendor icons inside AWS and Azure walkthroughs', () => {
    expect(validateScene(tiny()).filter((i) => i.level === 'error')).toEqual([])
    expect(validateScene(tiny({ notation: 'network' })).some((i) => i.msg.includes('may only be used'))).toBe(true)
    const bad = tiny({ nodes: [{ id: 'a', kind: 'azure:not-a-thing', label: 'x', x: 10, y: 10 }], edges: [] })
    expect(validateScene(bad).some((i) => i.msg.includes('unknown kind'))).toBe(true)
  })

  it('switches AWS and Azure panes to official icons only when iconStyle is vendor', () => {
    const pane = (vendor?: string): PaneDef => ({ nodes: [{ id: 'vm', kind: 'archimate:node', label: 'VM', x: 10, y: 10, vendor: vendor as never }], edges: [] })
    const def = (iconStyle: 'archimate' | 'vendor') => comparisonScene({
      slug: 'cmp-test', title: 't', summary: 's', category: 'cloud-infrastructure', iconStyle, related: {},
      panes: { aws: pane('aws:ec2'), azure: pane('azure:virtual-machine'), gcp: pane('aws:ec2') },
      steps: [{ id: 's1', title: 'One', caption: 'c', lines: { aws: 'a', azure: 'b', gcp: 'c' }, actions: {} }],
    })
    expect(def('archimate').nodes.map((n) => n.kind)).toEqual(['archimate:node', 'archimate:node', 'archimate:node'])
    const v = withIcons(def('vendor'))
    expect(v.nodes.map((n) => n.kind)).toEqual(['aws:ec2', 'azure:virtual-machine', 'archimate:node'])
    expect(validateScene(v).filter((i) => i.level === 'error')).toEqual([])
  })

  it('never ships the icon library to the browser', () => {
    const root = path.join(__dirname, '..', '..')
    const files: string[] = []
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f)) files.push(p) } }
    walk(root)
    const client = files.filter((f) => /^['"]use client['"]/.test(readFileSync(f, 'utf8').trimStart()))
    // Client components and everything they import directly must not reach library.generated or icons/index.
    const seen = new Set<string>()
    const visit = (f: string) => {
      if (seen.has(f)) return
      seen.add(f)
      const src = readFileSync(f, 'utf8')
      for (const m of src.matchAll(/^import (?!type)[^'"]*['"]([^'"]+)['"]/gm)) {
        const spec = m[1]
        const base = spec.startsWith('@/') ? path.join(root, spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(f), spec) : null
        if (!base) continue
        const hit = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((p) => files.includes(p))
        if (hit) visit(hit)
      }
    }
    client.forEach(visit)
    const bad = [...seen].filter((f) => f.endsWith('library.generated.ts') || f.endsWith(path.join('icons', 'index.ts')) || f.endsWith(path.join('scenes', 'index.ts')))
    expect(bad).toEqual([])
  })
})
