import { describe, expect, it } from 'vitest'
import { PRESETS, awsScp, awsTagPolicy, azureDefinitions, gcpKey, gcpValue, keyFor, toAzureCli, toMarkdown, validate, type Spec } from './TagStrategy.logic'

const base: Spec = { org: 'Contoso', convention: 'pascal', enforce: 'deny', azure: true, aws: true, gcp: false, tags: PRESETS.minimum.tags }

describe('Tagging strategy builder', () => {
  it('converts names to each convention', () => {
    expect(keyFor('Cost Centre', 'pascal')).toBe('CostCentre')
    expect(keyFor('cost centre', 'kebab')).toBe('cost-centre')
    expect(keyFor('CostCentre', 'snake')).toBe('cost_centre')
    expect(keyFor('Data Classification', 'lower')).toBe('dataclassification')
    expect(gcpKey('Cost Centre')).toBe('cost_centre')
    expect(gcpValue('Tier 1')).toBe('tier-1')
  })
  it('validates names, duplicates and reserved prefixes', () => {
    expect(validate(base).errors).toEqual([])
    expect(validate({ ...base, tags: [...base.tags, { ...base.tags[0], name: 'cost centre' }] }).errors[0]).toMatch(/twice/)
    expect(validate({ ...base, tags: [{ ...base.tags[0], name: 'Azure Region' }] }).errors[0]).toMatch(/reserves/)
    expect(validate({ ...base, gcp: true }).warnings.join()).toMatch(/lower-case/)
    expect(validate({ ...base, tags: base.tags.slice(2) }).warnings.join()).toMatch(/cost centre/)
  })
  it('builds Azure policies for required tags and allowed values', () => {
    const d = azureDefinitions(base)
    expect(d.filter((x) => x.name.startsWith('require-rg-'))).toHaveLength(4)
    expect(d.filter((x) => x.name.startsWith('inherit-'))).toHaveLength(4)
    const allowed = d.find((x) => x.name === 'allowed-values-environment')!
    expect(JSON.stringify(allowed.policyRule)).toContain('"notIn":["prod","uat","test","dev"]')
    expect(JSON.stringify(d[0].policyRule)).toContain('"effect":"deny"')
    const cli = toAzureCli(base)
    expect(cli).toContain("<<'EOF'")
    expect(cli).toContain('--mi-system-assigned')
  })
  it('builds AWS tag policy and SCP', () => {
    const tp = awsTagPolicy(base) as { tags: Record<string, { tag_key: { '@@assign': string }; enforced_for?: unknown }> }
    expect(tp.tags.costcentre.tag_key['@@assign']).toBe('CostCentre')
    expect(tp.tags.environment.enforced_for).toBeDefined()
    expect(tp.tags.owner.enforced_for).toBeUndefined()
    expect(awsScp(base).Statement[0].Condition.Null).toEqual({ 'aws:RequestTag/CostCentre': 'true' })
    expect(toMarkdown(base)).toContain('| `CostCentre` | Yes |')
  })
})
