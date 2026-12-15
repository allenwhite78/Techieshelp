import { describe, expect, it } from 'vitest'
import { relAllowed } from '../notation/archimate'
import { blankProject, copyProject, orphans, parseProjectFile, projectFileName, whereUsed } from './model'
import { renderView } from './render'
import { PLANNED_COUNT, SAMPLES, TEMPLATES, pickerEntries, projectFromTemplate } from './templates'
import { GOVERNANCE_FIGURES } from './templates/samples'
import { convert32to4 } from '../notation/archimate/convert'
import { C4_STYLE } from './render'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { iconHref, isCloudGroup, AWS_GROUPS, AZURE_GROUPS, type StudioIcon } from './cloud'

const manifest = (v: 'aws' | 'azure') => JSON.parse(readFileSync(path.join(process.cwd(), 'public/icons', v, 'studio/manifest.json'), 'utf8')) as StudioIcon[]

describe('Studio icon sets', () => {
  it.each(['aws', 'azure'] as const)('%s: every manifest entry has its file, with unique keys and names', (v) => {
    const list = manifest(v)
    expect(list.length).toBeGreaterThan(v === 'aws' ? 700 : 600)
    expect(new Set(list.map((i) => i.key)).size).toBe(list.length)
    for (const i of list) {
      expect(iconHref(v, i.key), i.key).toBeTruthy()
      expect(existsSync(path.join(process.cwd(), 'public', iconHref(v, i.key)!)), i.key).toBe(true)
      expect(i.name.trim().length).toBeGreaterThan(1)
    }
    expect(list.some((i) => /logo/i.test(i.key))).toBe(false)
  })
  it('group frames point at real group icons', () => {
    const aws = new Set(manifest('aws').map((i) => i.key)), az = new Set(manifest('azure').map((i) => i.key))
    for (const g of Object.values(AWS_GROUPS)) if (g.icon) expect(aws.has(g.icon), g.icon).toBe(true)
    for (const g of Object.values(AZURE_GROUPS)) if (g.icon) expect(az.has(g.icon), g.icon).toBe(true)
  })
  it('refuses icon keys that could escape the icon folder', () => {
    for (const bad of ['../x', 'a/b', 'A', 'x.svg', 'javascript:alert(1)', '', 'x"y']) expect(iconHref('aws', bad)).toBeNull()
  })
})

const build = (id: string) => { const t = TEMPLATES.find((x) => x.id === id)!; return { ...blankProject(t.notation), ...t.build() } }

describe('Studio templates', () => {
  it('plans 20 per notation; every template matches a planned name exactly', () => {
    for (const n of ['aws', 'azure', 'c4', 'archimate'] as const) {
      expect(PLANNED_COUNT(n)).toBe(20)
      expect(pickerEntries(n).slice(0, 5).every((e) => e.template), n).toBe(true)
      const names = pickerEntries(n).map((e) => e.name)
      for (const t of TEMPLATES.filter((x) => x.notation === n)) expect(names, t.id).toContain(t.name)
    }
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length)
    // D4 batch 1 (master roadmap C1 item 1.6): the most-searched ten.
    const batch2 = ['aws-hybrid-connectivity', 'aws-data-lake', 'aws-streaming-analytics', 'azure-virtual-wan', 'azure-expressroute-vpn', 'c4-dynamic-sso-sign-in', 'c4-dynamic-card-payment', 'am-application-usage', 'am-technology-usage', 'am-implementation-deployment']
    const batch3 = ['aws-event-driven-microservices', 'aws-dr-pilot-light', 'azure-virtual-desktop', 'azure-lakehouse', 'azure-event-driven-integration', 'c4-deployment-on-prem-dr', 'c4-containers-microservices-event-bus', 'c4-containers-multi-tenant-saas', 'am-physical', 'am-organisation-structure']
    const batch4 = ['aws-centralised-backup', 'aws-security-logging-account', 'aws-identity-center-sign-in', 'azure-global-api-front-door', 'azure-site-recovery', 'c4-containers-data-platform', 'c4-containers-integration-platform', 'c4-context-hr-system', 'am-information-structure', 'am-service-realisation']
    const batch5 = ['aws-cicd-ecs', 'aws-data-warehouse-bi', 'azure-backup-vault', 'azure-security-operations', 'azure-identity-entra', 'c4-containers-booking-system', 'c4-containers-cms-website', 'am-motivation', 'am-strategy', 'am-projects-work-packages']
    const batch6 = ['aws-windows-workloads', 'aws-iot-telemetry', 'azure-cicd-github-aks', 'azure-iot-telemetry', 'c4-containers-iot-telemetry', 'c4-containers-ai-assistant', 'c4-components-identity-service', 'am-stakeholder-concerns', 'am-cloud-hosting', 'am-security-zones']
    const batch1 = ['aws-landing-zone', 'aws-hub-spoke-tgw', 'aws-genai-rag', 'azure-landing-zone', 'azure-hub-spoke-firewall', 'azure-openai-rag', 'c4-deployment-cloud', 'c4-system-landscape', 'am-baseline-target-gaps', 'am-application-cooperation']
    for (const id of [...batch1, ...batch2, ...batch3, ...batch4, ...batch5, ...batch6]) expect(TEMPLATES.some((t) => t.id === id), id).toBe(true)
    expect(TEMPLATES).toHaveLength(80)
  })
  it.each(TEMPLATES.map((t) => [t.id, t] as const))('%s is well formed and renders', (id, t) => {
    const p = build(id)
    expect(p.name.length).toBeGreaterThan(5)
    expect(p.elements.length).toBeGreaterThanOrEqual(6)
    expect(p.elements.length).toBeLessThanOrEqual(30)
    const ids = new Set(p.elements.map((e) => e.id))
    expect(ids.size).toBe(p.elements.length)
    for (const r of p.relationships) { expect(ids.has(r.source), r.id).toBe(true); expect(ids.has(r.target), r.id).toBe(true) }
    expect(orphans(p)).toEqual([])
    // Fictional only.
    expect(JSON.stringify(p)).not.toMatch(/Arriva/i)
    if (t.notation === 'archimate') for (const r of p.relationships) {
      const a = p.elements.find((e) => e.id === r.source)!.type, b = p.elements.find((e) => e.id === r.target)!.type
      expect(relAllowed('3.2', r.type, a, b), `${id}: ${r.type} ${a} → ${b}`).toBe(true)
    }
    if (t.notation === 'archimate') {
      // And still valid once converted to ArchiMate 4 (Gap becomes Assessment, and so on).
      const { model } = convert32to4({ version: '3.2', elements: p.elements.map((e) => ({ id: e.id, type: e.type, name: e.name })), relationships: p.relationships.map((r) => ({ id: r.id, type: r.type, source: r.source, target: r.target })) })
      const type4 = new Map(model.elements.map((e) => [e.id, e.type]))
      for (const r of model.relationships) {
        const a = type4.get(r.source), b = type4.get(r.target)
        if (a && b) expect(relAllowed('4', r.type, a, b), `${id} (ArchiMate 4): ${r.type} ${a} → ${b}`).toBe(true)
      }
    }
    if (t.notation === 'c4') for (const e of p.elements) expect(C4_STYLE[e.type], `${id}: ${e.type}`).toBeTruthy()
    if (t.notation === 'aws' || t.notation === 'azure') {
      const keys = new Set(manifest(t.notation).map((i) => i.key))
      for (const e of p.elements) {
        // Every icon is a real one from the official set, and every icon carries its product name (vendor terms).
        if (isCloudGroup(t.notation, e.type)) continue
        expect(keys.has(e.type), `${id}: ${e.type}`).toBe(true)
        expect(e.technology, `${id}: ${e.name}`).toBeTruthy()
      }
    }
    const svg = renderView(p, p.views[0]!.id)
    expect(svg.startsWith('<svg')).toBe(true)
    for (const e of p.elements) expect(svg).toContain(`data-el="${e.id}"`)
    // No overlapping boxes, apart from boxes inside containers.
    const nodes = p.views[0]!.nodes.filter((n) => !n.container)
    for (const a of nodes) for (const b of nodes) {
      if (a === b) continue
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
      expect(overlap, `${id}: ${a.element} overlaps ${b.element}`).toBe(false)
    }
  })
})

describe('Studio model', () => {
  it('copies, finds where elements are used and names files safely', () => {
    const p = build('c4-containers-online-shop')
    const c = copyProject(p)
    expect(c.id).not.toBe(p.id)
    expect(c.elements).toEqual(p.elements)
    expect(whereUsed(p, 'api').map((v) => v.name)).toEqual(['Containers'])
    expect(projectFileName({ ...p, name: 'My <shop>/v2' })).toBe('My-shopv2.thdiagram.json')
  })
  it('round-trips a project file and rejects hostile or foreign files', () => {
    const p = build('am-layered-view')
    const back = parseProjectFile(JSON.stringify(p)).project!
    expect(back.elements).toEqual(p.elements.map((e) => ({ ...e, technology: e.technology, description: e.description, documentation: e.documentation })))
    expect(back.relationships.length).toBe(p.relationships.length)
    expect(back.views[0]!.nodes.length).toBe(p.views[0]!.nodes.length)
    expect(parseProjectFile('nope').error).toBeTruthy()
    expect(parseProjectFile('{"format":"other"}').error).toBeTruthy()
    const hostile = { ...p, elements: [...p.elements, { id: 'x', notation: 'evil', type: 'node', name: 'x' }], relationships: [...p.relationships, { id: 'bad', notation: 'archimate', type: 'serving', source: 'nope', target: 'customer' }] }
    const h = parseProjectFile(JSON.stringify(hostile)).project!
    expect(h.elements.find((e) => e.id === 'x')).toBeUndefined()
    expect(h.relationships.find((r) => r.id === 'bad')).toBeUndefined()
  })
  it('escapes text in the drawing', () => {
    const p = build('c4-context-online-shop')
    p.elements[0]!.name = '<script>alert(1)</script>'
    expect(renderView(p, p.views[0]!.id)).not.toContain('<script>')
  })
})

describe('Sample project: architecture governance framework (Contoso Retail)', () => {
  const sample = SAMPLES.find((s) => s.id === 'sample-governance-contoso-retail')!
  const p = projectFromTemplate(sample, new Date(0))
  it('has one view per ArchiMate figure in the article, in ArchiMate 4', () => {
    expect(p.archimateVersion).toBe('4')
    expect(p.views.map((v) => v.name)).toEqual(GOVERNANCE_FIGURES.map((f) => f.view))
    expect(p.views).toHaveLength(6)
    expect(new Set(p.elements.map((e) => e.id)).size).toBe(p.elements.length)
  })
  it('uses only relationships ArchiMate 4 allows', () => {
    for (const r of p.relationships) {
      const a = p.elements.find((e) => e.id === r.source)!, b = p.elements.find((e) => e.id === r.target)!
      expect(relAllowed('4', r.type, a.type, b.type), `${r.id}: ${r.type} ${a.type} → ${b.type}`).toBe(true)
    }
  })
  it('keeps every figure’s labels and draws every view without overlaps', () => {
    for (const f of GOVERNANCE_FIGURES) for (const n of f.scene.nodes) expect(p.elements.some((e) => e.name === n.label)).toBe(true)
    const back = parseProjectFile(JSON.stringify(p)).project!
    expect(back.archimateVersion).toBe('4')
    for (const v of back.views) {
      expect(renderView(back, v.id)).toContain('data-el=')
      const boxes = v.nodes.filter((n) => !n.container)
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!, b = boxes[j]!
        expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${v.name}: ${a.element} overlaps ${b.element}`).toBe(false)
      }
    }
  })
  it('is not in the new-project picker', () => {
    expect(TEMPLATES.some((t) => t.id === sample.id)).toBe(false)
  })
})
