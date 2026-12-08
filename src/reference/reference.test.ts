import { describe, expect, it } from 'vitest'
import { SCENES } from '../walkthroughs/scenes'
import { ARCHI_ELEMENTS, ARCHI_RELATIONSHIPS, ARCHIMATE_VERSION, confusedWith, typicalRelationships } from './archimate'
import { C4_ABSTRACTIONS, C4_DIAGRAMS } from './c4'
import { ADM_PHASES, TOGAF_CONCEPTS } from './togaf'
import { kindHelp } from './kinds'
import { FRAMEWORKS } from './pages'
import { referenceMarkdown } from './markdown'
import { referenceLd } from '../lib/seo'

describe('reference data', () => {
  it('covers ArchiMate 3.2: every element and all eleven relationships, unique ids', () => {
    expect(ARCHIMATE_VERSION).toBe('3.2')
    expect(ARCHI_RELATIONSHIPS).toHaveLength(11)
    expect(new Set(ARCHI_ELEMENTS.map((e) => e.id)).size).toBe(ARCHI_ELEMENTS.length)
    for (const e of ARCHI_ELEMENTS) {
      expect(e.definition.length).toBeGreaterThan(10)
      expect(typicalRelationships(e).length).toBeGreaterThan(0)
    }
  })
  it('every “confused with” pair points at a real element', () => {
    for (const e of ARCHI_ELEMENTS) for (const c of confusedWith(e.id)) expect(ARCHI_ELEMENTS.some((x) => x.id === c.id)).toBe(true)
  })
  it('covers every ADM phase and the C4 abstractions and diagrams', () => {
    expect(ADM_PHASES.map((p) => p.id)).toEqual(['preliminary', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'requirements'])
    expect(C4_ABSTRACTIONS.map((a) => a.id)).toEqual(['person', 'software-system', 'container', 'component', 'code'])
    expect(C4_DIAGRAMS).toHaveLength(7)
    expect(TOGAF_CONCEPTS.length).toBeGreaterThanOrEqual(8)
  })
})

describe('in-context help', () => {
  it('every node kind in every scene has help, and every notation kind links to a reference card', () => {
    const anchors = new Set([...ARCHI_ELEMENTS.map((e) => `/reference/archimate#${e.id}`), ...ARCHI_RELATIONSHIPS.map((r) => `/reference/archimate#rel-${r.id}`), ...C4_ABSTRACTIONS.map((a) => `/reference/c4#${a.id}`), '/reference/c4#notation', ...ADM_PHASES.map((p) => `/reference/togaf#${p.id}`)])
    for (const s of Object.values(SCENES)) {
      for (const n of s.nodes) {
        const h = kindHelp(n.kind)
        expect(h, `${s.slug}: ${n.kind}`).not.toBeNull()
        if (/^(archimate|c4|togaf):/.test(n.kind)) expect(anchors.has(h!.href!), `${s.slug}: ${n.kind} → ${h!.href}`).toBe(true)
      }
      for (const e of s.edges) if (e.kind.startsWith('archimate:')) expect(anchors.has(kindHelp(e.kind)!.href!)).toBe(true)
    }
  })
})

describe('reference pages', () => {
  it('each framework has an In short of 2–3 sentences, 3+ FAQs, sources and a notice', () => {
    for (const f of FRAMEWORKS) {
      const n = f.inShort.split(/(?<=\.)\s+(?=[A-Z])/).length
      expect(n).toBeGreaterThanOrEqual(2)
      expect(n).toBeLessThanOrEqual(3)
      expect(f.faqs.length).toBeGreaterThanOrEqual(3)
      expect(f.sources.length).toBeGreaterThan(0)
      expect(f.notice.length).toBeGreaterThan(20)
      expect(f.description.length).toBeLessThanOrEqual(160)
    }
  })
  it('the Markdown twin has the H1, In short, every term, FAQs and canonical link', () => {
    const f = FRAMEWORKS.find((x) => x.id === 'archimate')!
    const md = referenceMarkdown(f, 'https://techieshelp.com/reference/archimate')
    expect(md.startsWith(`# ${f.title}`)).toBe(true)
    expect(md).toContain(f.inShort)
    for (const e of ARCHI_ELEMENTS) expect(md).toContain(`### ${e.name}`)
    for (const q of f.faqs) expect(md).toContain(q.question)
    expect(md).toContain('Canonical: https://techieshelp.com/reference/archimate')
    const togaf = referenceMarkdown(FRAMEWORKS.find((x) => x.id === 'togaf')!, 'x')
    for (const p of ADM_PHASES) expect(togaf).toContain(p.name)
  })
  it('referenceLd builds a TechArticle about a DefinedTermSet with anchored terms', () => {
    const [article, set] = referenceLd({ path: '/reference/togaf', title: 't', description: 'd', dateModified: '2026-12-08', setName: 's', terms: [{ name: 'Phase A', description: 'x', anchor: 'a' }], body: 'b' })
    expect(article['@type']).toBe('TechArticle')
    expect(set['@type']).toBe('DefinedTermSet')
    expect(article.about).toEqual({ '@id': set['@id'] })
    expect(set.hasDefinedTerm![0]).toMatchObject({ '@type': 'DefinedTerm', termCode: 'a' })
    expect(set.hasDefinedTerm![0]!.url).toMatch(/\/reference\/togaf#a$/)
  })
})

describe('relationship mini scenes', () => {
  it('there is a valid mini scene for every relationship', async () => {
    const { relScene, REL_SCENE_IDS } = await import('./relScenes')
    const { validateScene } = await import('../walkthroughs/validate')
    expect(REL_SCENE_IDS.sort()).toEqual(ARCHI_RELATIONSHIPS.map((r) => r.id).sort())
    for (const id of REL_SCENE_IDS) expect(validateScene(relScene(id)).filter((i) => i.level === 'error')).toEqual([])
  })
})
