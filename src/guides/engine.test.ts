import { describe, expect, it } from 'vitest'
import * as Docx from 'docx'
import JSZip from 'jszip'
import { FIXTURE_GUIDE } from './fixtures'
import { toPublicGuide } from './public'
import { sceneSteps, sceneWithValues, overviewSpeed, unknownFocus } from './diagram'
import { GUIDE_SCENES } from './scenes'
import { validateScene } from '../walkthroughs/validate'
import { buildRunbook } from './export/runbook'
import { scriptFiles } from './export/scripts'
import { timeline } from '../walkthroughs/state'
import { GUIDE_SEEDS } from '../seed/guides'
import { guideMarkdown } from './markdown'
import { guideLd } from './ld'
import { validateGuide } from './validate'

const scene = GUIDE_SCENES['guide-engine-fixture']!
const pub = toPublicGuide(FIXTURE_GUIDE)

describe('guide scenes', () => {
  it('every guide scene passes the walkthrough scene checks', () => {
    for (const s of Object.values(GUIDE_SCENES)) expect(validateScene(s).filter((i) => i.level === 'error'), s.slug).toEqual([])
  })
  it('maps each guide step to the scene step that shows its focus', () => {
    expect(sceneSteps(scene, [{ diagramFocus: [] }, { diagramFocus: ['rg'] }, { diagramFocus: null }])).toEqual([0, 1, 1])
    expect(unknownFocus(scene, [{ key: 'x', diagramFocus: ['nope'] }])).toEqual(['x: nope'])
  })
  it('fills node labels with the reader’s values', () => {
    const s = sceneWithValues(scene, FIXTURE_GUIDE.variables!, { resourceGroup: 'rg-mine' })
    expect(s.nodes.find((n) => n.id === 'rg')!.label).toBe('rg-mine')
    expect(sceneWithValues(scene, FIXTURE_GUIDE.variables!, {}).nodes.find((n) => n.id === 'rg')!.label).toBe('rg-lab-uks-001')
  })
  it('"Play overview" fits the whole build into 20–30 seconds', () => {
    const total = timeline(scene).total / overviewSpeed(scene)
    expect(total).toBeLessThanOrEqual(30000)
  })
})

describe('exports', () => {
  it('builds a runbook .docx with the reader’s values, checks, rollback and sign-off', async () => {
    const doc = await buildRunbook(pub, { resourceGroup: 'rg-runbook-test' }, { url: 'https://techieshelp.com/guides/x', lib: Docx, today: '2026-12-10' })
    const buf = await Docx.Packer.toBuffer(doc)
    const xml = await (await JSZip.loadAsync(buf)).file('word/document.xml')!.async('string')
    for (const t of ['Document control', 'Runbook: Create a tagged resource group', 'rg-runbook-test', 'Check it worked', 'Rollback', 'Sign-off', 'Tidy up and costs']) expect(xml).toContain(t)
    expect(xml).not.toContain('{{')
    const styles = await (await JSZip.loadAsync(buf)).file('word/styles.xml')!.async('string')
    for (const id of ['Heading1', 'Code', 'Warning', 'TableText']) expect(styles).toContain(`w:styleId="${id}"`)
  })
  it('zips scripts per step with values filled and a README', () => {
    const files = scriptFiles(pub, { owner: "O'Brien Team" }, 'https://techieshelp.com/guides/x')
    expect(files.map((f) => f.name)).toEqual(['README.md', '01-sign-in.sh', '02-create-group.sh', '02-create-group.ps1', 'main.bicep', 'main.tf'])
    expect(files.find((f) => f.name === '02-create-group.sh')!.text).toContain(`owner="O'Brien Team"`)
    expect(files.find((f) => f.name === '02-create-group.ps1')!.text).toContain('owner = "O\'Brien Team"')
    expect(files.find((f) => f.name === 'main.bicep')!.text).toContain("owner: 'O\\'Brien Team'")
    expect(files.every((f) => !f.text.includes('{{'))).toBe(true)
  })
})

describe('seed guides', () => {
  it('every seed guide passes the guide standard checks', () => {
    for (const g of GUIDE_SEEDS) {
      expect(validateGuide(g).filter((i) => i.level === 'error'), g.slug).toEqual([])
      const s = GUIDE_SCENES[g.sceneSlug ?? '']
      expect(s, `${g.slug}: needs a "What you'll build" scene`).toBeTruthy()
      expect(unknownFocus(s!, g.steps), g.slug).toEqual([])
    }
  })
})

describe('seed guides render with every placeholder filled', () => {
  it('the Markdown twin of every seed has no {{…}} left in it', () => {
    for (const g of GUIDE_SEEDS) {
      const md = guideMarkdown(toPublicGuide({ ...g, vendors: [] } as never), { url: `https://example.test/guides/${g.slug}` })
      expect(md.match(/\{\{\s*[a-zA-Z][a-zA-Z0-9_]*\s*\}\}/g), g.slug).toBeNull()
    }
  })
  it('the JSON-LD and the filled diagram of every seed have no {{…}} left in them', () => {
    const left = /\{\{\s*[a-zA-Z][a-zA-Z0-9_]*\s*\}\}/g
    for (const g of GUIDE_SEEDS) {
      const pub = toPublicGuide({ ...g, vendors: [] } as never)
      expect(JSON.stringify(guideLd(pub, { vendorNames: [] })).match(left), `${g.slug} JSON-LD`).toBeNull()
      const scene = GUIDE_SCENES[g.sceneSlug ?? '']!
      expect(JSON.stringify(sceneWithValues(scene, g.variables ?? [], {})).match(left), `${g.slug} diagram`).toBeNull()
    }
  })
})
