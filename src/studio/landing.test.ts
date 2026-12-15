import { describe, expect, it } from 'vitest'
import { layout } from '../apps/Archi.layout'
import { parseText } from '../apps/Archi.model'
import { SAMPLE_TEXT } from '../apps/Archi.sample'
import { plan } from '../apps/Archi.svg'
import { relAllowed } from '../notation/archimate'
import { landscapeToStudio } from './fromLandscape'
import { landingContent, landingMarkdown } from './landing'
import { TEMPLATES } from './templates'
import { parseProjectFile } from './model'
import { putHandoff, takeHandoff } from './store'
import { renderView } from './render'

const ALL = { aws: true, azure: true, c4: true, archimate: true, archimate4: true }

describe('Diagram Generator → Diagram Studio', () => {
  const m = parseText(SAMPLE_TEXT).model
  const L = layout(m)
  const P = plan(m, L)
  it('keeps every element and relationship of the sample, in ArchiMate', () => {
    const p = landscapeToStudio(m, L, P, { notation: 'archimate', now: new Date(0) })
    const named = m.groups.length + m.components.length + m.functions.length + m.actors.length + m.technology.length
    expect(p.elements.filter((e) => !e.name.endsWith(' layer')).length).toBeGreaterThanOrEqual(named - 1)
    expect(p.relationships.length).toBe(P.rels.filter((r) => r.from !== r.to).length)
    for (const r of p.relationships) {
      const a = p.elements.find((e) => e.id === r.source)!, b = p.elements.find((e) => e.id === r.target)!
      expect(relAllowed('3.2', r.type, a.type, b.type), `${r.type} ${a.type} → ${b.type}`).toBe(true)
    }
    // Survives the project-file checks Studio applies to every hand-off, and renders.
    const back = parseProjectFile(JSON.stringify(p)).project!
    expect(back.elements.length).toBe(p.elements.length)
    expect(back.relationships.length).toBe(p.relationships.length)
    expect(renderView(back, back.views[0]!.id)).toContain('data-el=')
  })
  it('gives a C4 reading when ArchiMate is switched off', () => {
    const p = landscapeToStudio(m, L, P, { notation: 'c4', now: new Date(0) })
    expect(p.notation).toBe('c4')
    expect(p.elements.every((e) => e.notation === 'c4')).toBe(true)
    expect(p.elements.some((e) => e.type === 'person')).toBe(true)
    expect(p.relationships.length).toBeGreaterThan(0)
  })
})

describe('hand-off', () => {
  it('is read once, then gone; expired ones are refused', async () => {
    const p = landscapeToStudio(parseText(SAMPLE_TEXT).model, layout(parseText(SAMPLE_TEXT).model), plan(parseText(SAMPLE_TEXT).model, layout(parseText(SAMPLE_TEXT).model)), { notation: 'c4' })
    await putHandoff('k1', p)
    expect((await takeHandoff('k1'))?.elements.length).toBe(p.elements.length)
    expect(await takeHandoff('k1')).toBeUndefined()
    await putHandoff('k2', p, Date.now() - 2 * 24 * 3600 * 1000)
    expect(await takeHandoff('k2')).toBeUndefined()
  })
})

describe('landing page words', () => {
  it('fits the SEO limits with every notation on', () => {
    const c = landingContent(ALL)
    expect(c.title.length).toBeLessThanOrEqual(60)
    expect(c.description.length).toBeGreaterThanOrEqual(140)
    expect(c.description.length).toBeLessThanOrEqual(160)
    expect(c.inShort.length).toBeGreaterThanOrEqual(120)
    expect(c.inShort.length).toBeLessThanOrEqual(400)
    expect(c.faqs.length).toBeGreaterThanOrEqual(3)
    expect(c.templates.length).toBe(TEMPLATES.length)
  })
  it('leaves switched-off notations out of every word, template and FAQ', () => {
    const c = landingContent({ ...ALL, archimate: false, archimate4: false })
    const md = landingMarkdown(c, 'https://x/diagram-studio', 'https://x/studio')
    expect(`${c.title} ${c.description} ${c.inShort} ${md}`).not.toMatch(/ArchiMate/)
    expect(c.templates.some((t) => t.notation === 'archimate')).toBe(false)
    const noCloud = landingContent({ ...ALL, aws: false, azure: false })
    expect(`${noCloud.title} ${noCloud.inShort} ${landingMarkdown(noCloud, 'u', 's')}`).not.toMatch(/\bAWS\b|\bAzure\b/)
    expect(landingContent({ ...ALL, archimate4: false }).notations.find((n) => n.key === 'archimate')!.name).toBe('ArchiMate 3.2')
  })
  it('only lists formats that work today', () => {
    const c = landingContent(ALL)
    expect([...c.formats.import, ...c.formats.export].map((f) => f.name).join(' ')).not.toMatch(/Visio|Mermaid|PlantUML|draw\.io|Excel|Archi\b/)
    expect(c.formats.export.map((f) => f.ext)).toEqual(['.docx', '.pptx', '.png', '.svg', '.pdf', '.thdiagram.json'])
  })
})
