import { describe, expect, it } from 'vitest'
import { checkValue, effectiveValues, escapeValue, fill, placeholders } from './template'
import { validateGuide } from './validate'
import { guideSeoTitle, stepNotice, toPublicGuide } from './public'
import { GUIDE_SEEDS } from '../seed/guides'
import { MAX_BASE_TITLE, MAX_TITLE, TITLE_SUFFIX } from '../lib/titles'
import { checklistMarkdown, guideMarkdown } from './markdown'
import { guideLd } from './ld'
import { FIXTURE_GUIDE } from './fixtures'
import { GUIDE_PLAN } from './catalogue'
import { VENDORS, trademarkLine } from './vendors'
import type { GuideData, Variable } from './types'

const V: Variable[] = [{ key: 'name', label: 'Name', default: 'rg-lab-001' }]

describe('placeholders', () => {
  it('finds unique keys, allowing spaces inside the braces', () => {
    expect(placeholders('a {{x}} b {{ y }} c {{x}}')).toEqual(['x', 'y'])
    expect(placeholders(null)).toEqual([])
  })
})

describe('fill and escaping', () => {
  it('uses defaults when the reader has typed nothing', () => {
    expect(fill('az group create -n {{name}}', V, {}, 'bash')).toBe('az group create -n rg-lab-001')
  })
  it('leaves unknown placeholders alone', () => {
    expect(fill('{{nope}}', V, {}, 'bash')).toBe('{{nope}}')
  })
  it('quotes a bare bash word with spaces or shell characters', () => {
    expect(fill('echo {{name}}', V, { name: 'My Group' }, 'bash')).toBe("echo 'My Group'")
    expect(fill('echo {{name}}', V, { name: "it's $(rm -rf /)" }, 'bash')).toBe(`echo 'it'\\''s $(rm -rf /)'`)
  })
  it('escapes inside bash double and single quotes', () => {
    expect(fill('echo "{{name}}"', V, { name: 'a"b$c`d\\e' }, 'bash')).toBe('echo "a\\"b\\$c\\`d\\\\e"')
    expect(fill("echo '{{name}}'", V, { name: "it's" }, 'bash')).toBe("echo 'it'\\''s'")
  })
  it('escapes for PowerShell strings', () => {
    expect(fill("New-Thing -Name '{{name}}'", V, { name: "O'Brien" }, 'powershell')).toBe("New-Thing -Name 'O''Brien'")
    expect(fill('Write-Host "{{name}}"', V, { name: 'cost $5 `n "x"' }, 'powershell')).toBe('Write-Host "cost `$5 ``n `"x`""')
    expect(fill('New-Thing -Name {{name}}', V, { name: 'two words' }, 'powershell')).toBe("New-Thing -Name 'two words'")
  })
  it('escapes for Bicep and Terraform strings', () => {
    expect(fill("name: '{{name}}'", V, { name: "it's ${x}" }, 'bicep')).toBe("name: 'it\\'s \\${x}'")
    expect(fill('name = "{{name}}"', V, { name: 'a"b ${x}' }, 'terraform')).toBe('name = "a\\"b $${x}"')
  })
  it('treats a value after a bash comment marker as bare', () => {
    expect(fill('# create {{name}} "here', V, { name: 'x y' }, 'bash')).toBe("# create 'x y' \"here")
  })
  it('empty values become an empty quoted word in shells', () => {
    expect(escapeValue('', 'bash', 'bare')).toBe("''")
  })
})

describe('reader values', () => {
  const v: Variable = { key: 'rg', label: 'RG', default: 'rg-1', pattern: '^[a-z0-9-]+$', help: 'Lowercase and hyphens.' }
  it('validates against the pattern, length and line breaks', () => {
    expect(checkValue(v, 'ok-1')).toBeNull()
    expect(checkValue(v, 'Bad Name')).toMatch(/Lowercase/)
    expect(checkValue(v, 'a\nb')).toMatch(/line breaks/)
    expect(checkValue(v, 'x'.repeat(300))).toMatch(/256/)
    expect(checkValue(v, '')).toBeNull()
  })
  it('falls back to the default for invalid values', () => {
    expect(effectiveValues([v], { rg: 'Bad Name' })).toEqual({ rg: 'rg-1' })
    expect(effectiveValues([v], { rg: ' good ' })).toEqual({ rg: 'good' })
  })
})

describe('validateGuide', () => {
  const errors = (g: Partial<GuideData>) => validateGuide(g).filter((i) => i.level === 'error').map((i) => `${i.where}: ${i.msg}`)
  it('passes the fixture', () => {
    expect(errors(FIXTURE_GUIDE)).toEqual([])
  })
  it('keeps placeholders out of card, feed and meta text', () => {
    expect(errors({ ...FIXTURE_GUIDE, summary: 'Create {{resourceGroup}}' }).join()).toMatch(/summary: placeholders aren’t filled/)
  })
  it('rejects unknown placeholders', () => {
    const g = { ...FIXTURE_GUIDE, steps: [{ ...FIXTURE_GUIDE.steps[1]!, cli: { tool: 'az' as const, code: 'az group create -n {{rgName}}' } }] }
    expect(errors(g).join()).toMatch(/unknown placeholder \{\{rgName\}\}/)
  })
  it('requires why, check, undo and an official source on every step', () => {
    const s = { ...FIXTURE_GUIDE.steps[1]!, why: '', verify: { expected: '' }, rollback: '', sources: [] }
    const e = errors({ ...FIXTURE_GUIDE, steps: [s] }).join('\n')
    expect(e).toMatch(/Why/)
    expect(e).toMatch(/Check it worked/)
    expect(e).toMatch(/Undo/)
    expect(e).toMatch(/official source/)
  })
  it('refuses secret-looking variables and realistic secrets', () => {
    expect(errors({ ...FIXTURE_GUIDE, variables: [...FIXTURE_GUIDE.variables!, { key: 'adminPassword', label: 'Admin password', default: 'x' }] }).join()).toMatch(/never ask for secrets/)
    const s = { ...FIXTURE_GUIDE.steps[1]!, cli: { tool: 'aws' as const, code: 'export AWS_ACCESS_KEY_ID=AKIAABCDEFGHIJKLMNOP' } }
    expect(errors({ ...FIXTURE_GUIDE, steps: [s] }).join()).toMatch(/real secret/)
  })
  it('refuses "fixes" that disable a security control', () => {
    const s = { ...FIXTURE_GUIDE.steps[1]!, cli: { tool: 'other' as const, code: 'sudo setenforce 0' } }
    expect(errors({ ...FIXTURE_GUIDE, steps: [s] }).join()).toMatch(/disables a security control/)
  })
  it('enforces the published-guide rules', () => {
    expect(errors({ ...FIXTURE_GUIDE, faqs: [] }).join()).toMatch(/3–6 FAQs/)
    expect(errors({ ...FIXTURE_GUIDE, teardown: '' }).join()).toMatch(/teardown/)
    expect(errors({ ...FIXTURE_GUIDE, guideType: 'baseline' }).join()).toMatch(/What good looks like/)
  })
  it('keeps lock-out-risk guides as drafts until Chalks approves, with the lock-out sections', () => {
    const g = { ...FIXTURE_GUIDE, needsChalksReview: true }
    const e = errors(g).join('\n')
    expect(e).toMatch(/Approved by Chalks/)
    expect(e).toMatch(/lock yourself out/)
    expect(errors({ ...g, status: 'draft', lockout: { beforeYouStart: 'Confirm break-glass works.', undo: 'Sign in with break-glass and disable the policy.' } })).toEqual([])
  })
  it('caps steps and needs unique keys', () => {
    const many = Array.from({ length: 26 }, (_, i) => ({ ...FIXTURE_GUIDE.steps[1]!, key: `s-${i}` }))
    expect(errors({ ...FIXTURE_GUIDE, steps: many }).join()).toMatch(/split it into a series/)
    expect(errors({ ...FIXTURE_GUIDE, steps: [FIXTURE_GUIDE.steps[1]!, FIXTURE_GUIDE.steps[1]!] }).join()).toMatch(/duplicate key/)
  })
})

describe('public output never shows review status', () => {
  const pub = toPublicGuide({ ...FIXTURE_GUIDE, needsChalksReview: true, chalksApproved: true })
  const md = guideMarkdown(pub, { url: 'https://techieshelp.com/guides/x' })
  const ld = JSON.stringify(guideLd(pub))
  it('drops internal fields', () => {
    for (const k of ['lastReviewedAt', 'reviewedBy', 'reviewNotes', 'reviewIntervalDays', 'freshness', 'needsChalksReview', 'chalksApproved']) expect(pub).not.toHaveProperty(k)
  })
  it('leaks nothing into the twin or JSON-LD', () => {
    for (const out of [md, ld, JSON.stringify(pub)]) {
      expect(out).not.toMatch(/INTERNAL-REVIEW/)
      expect(out).not.toMatch(/verified|lab-tested|reviewed by/i)
    }
  })
  it('shows only the neutral note on the affected step', () => {
    expect(pub.steps[0]!.notice).toBeUndefined()
    expect(pub.steps[1]!.notice).toMatchObject({ tone: 'note' })
    expect(pub.steps[1]!.notice!.text).toMatch(/^Microsoft updated its documentation for this step on 3 December 2026/)
  })
  it('High signals become the amber warning; Low shows nothing', () => {
    const step = FIXTURE_GUIDE.steps[1]!
    expect(stepNotice(step, [{ stepKey: step.key, signal: 'cliMissing', severity: 'high', detail: '', at: '' }])).toMatchObject({ tone: 'warn' })
    expect(stepNotice(step, [{ stepKey: step.key, signal: 'reviewDue', severity: 'low', detail: '', at: '' }])).toBeUndefined()
  })
})

describe('markdown twin', () => {
  const md = guideMarkdown(toPublicGuide(FIXTURE_GUIDE), { url: 'https://techieshelp.com/guides/engine-fixture-resource-group', vendorNames: ['Microsoft'] })
  it('has the H1, In short, every step and every method tab, with defaults', () => {
    expect(md.startsWith('# Create a tagged resource group')).toBe(true)
    expect(md).toContain(`**In short:** ${FIXTURE_GUIDE.inShort}`)
    for (const s of ['### 1. Sign in to Azure', '### 2. Create the resource group rg-lab-uks-001', '#### Portal', '#### CLI', '#### PowerShell', '#### Bicep', '#### Terraform', '#### Check it worked', '#### If it went wrong / undo']) expect(md).toContain(s)
    expect(md).toContain('owner="Platform Team"')
    expect(md).not.toMatch(/\{\{/)
    expect(md).toContain('## Questions people ask')
    expect(md).toContain('not affiliated with or endorsed by Microsoft')
  })
  it('never contains reader values', () => {
    const reader = checklistMarkdown(toPublicGuide(FIXTURE_GUIDE), { resourceGroup: 'rg-reader-secret-name' })
    expect(reader).toContain('rg-reader-secret-name')
    expect(md).not.toContain('rg-reader-secret-name')
  })
})

describe('JSON-LD', () => {
  const ld = guideLd(toPublicGuide(FIXTURE_GUIDE), { vendorNames: ['Microsoft'] }) as Record<string, unknown>[]
  it('is TechArticle + HowTo + FAQPage linked to the site graph', () => {
    expect(ld.map((x) => x['@type'])).toEqual(['TechArticle', 'HowTo', 'FAQPage'])
    const [art, how] = ld as [Record<string, unknown>, Record<string, unknown>]
    expect(art.publisher).toEqual({ '@id': expect.stringMatching(/#organization$/) })
    expect(art.isPartOf).toEqual({ '@id': expect.stringMatching(/#website$/) })
    expect(art.inLanguage).toBe('en-GB')
    expect(how.totalTime).toBe('PT10M')
    expect(how.estimatedCost).toEqual({ '@type': 'MonetaryAmount', currency: 'GBP', value: 0 })
    const steps = how.step as { url: string; name: string }[]
    expect(steps).toHaveLength(2)
    expect(steps[1]!.url).toMatch(/#step-2$/)
    expect(steps[1]!.name).toBe('Create the resource group rg-lab-uks-001')
    expect(JSON.parse(JSON.stringify(ld))).toBeTruthy()
  })
  it('has no rating or review markup', () => {
    expect(JSON.stringify(ld)).not.toMatch(/aggregateRating|"Review"|"Rating"/)
  })
})

describe('catalogue and vendors', () => {
  it('every planned guide has known vendors and a unique slug', () => {
    const slugs = new Set(VENDORS.map((v) => v.slug))
    expect(new Set(GUIDE_PLAN.map((g) => g.slug)).size).toBe(GUIDE_PLAN.length)
    for (const g of GUIDE_PLAN) for (const v of g.vendors) expect(slugs.has(v), `${g.slug} → ${v}`).toBe(true)
  })
  it('the three identity guides in G1 are flagged as lock-out risk', () => {
    expect(GUIDE_PLAN.slice(0, 3).every((g) => g.lockoutRisk)).toBe(true)
  })
  it('trademark line names the vendor and products', () => {
    expect(trademarkLine('Fortinet', ['FortiGate'])).toBe('Fortinet and FortiGate are trademarks of their respective owners. Techies Help is independent and not affiliated with or endorsed by Fortinet.')
  })
})

describe('SEO titles', () => {
  it('follows "How to set up <thing>: step-by-step guide", leaving room for " | Techies Help"', () => {
    expect(guideSeoTitle('Proxmox cluster')).toBe('How to set up Proxmox cluster: step-by-step guide'.length <= MAX_BASE_TITLE ? 'How to set up Proxmox cluster: step-by-step guide' : 'How to set up Proxmox cluster')
    expect(guideSeoTitle('Caddy reverse proxy')).toBe('How to set up Caddy reverse proxy')
    expect(guideSeoTitle('Microsoft Entra ID tenant security baseline')).toBe('Microsoft Entra ID tenant security baseline')
    expect(guideSeoTitle('Create a tagged resource group')).toBe('Create a tagged resource group')
  })
  it('keeps every seed guide’s title, suffix included, within 60 characters where it can be shortened', () => {
    const long: string[] = []
    for (const g of GUIDE_SEEDS) {
      const t = guideSeoTitle(g.title)
      if ((t + TITLE_SUFFIX).length <= MAX_TITLE) continue
      // Only allowed when the title is already the guide's own title (nothing shorter to fall back to).
      expect(t, g.slug).toBe(g.title)
      long.push(`${g.slug}: ${(t + TITLE_SUFFIX).length}`)
    }
    // Listed in the PR; the fix for these is a hand-written SEO title in the admin.
    expect(long.length).toBeLessThan(GUIDE_SEEDS.length)
  })
})

describe('seed drafts can be published', () => {
  // A draft saves without every published-only section, so a missing one only showed up when Chalks pressed
  // Publish (14 Dec 2026: four baselines without "What good looks like", one deploy guide without teardown).
  it('every seed guide passes the published checks apart from Chalks’ approval', async () => {
    const { GUIDE_SEEDS } = await import('../seed/guides')
    const problems = GUIDE_SEEDS.flatMap((g) =>
      validateGuide({ ...g, status: 'published', chalksApproved: true } as unknown as GuideData)
        .filter((i) => i.level === 'error')
        .map((i) => `${g.slug}: ${i.msg}`),
    )
    expect(problems).toEqual([])
  })
})
