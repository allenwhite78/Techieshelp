import { describe, expect, it } from 'vitest'
import { generate, names, nearestCwRetention, parseCidr, validate, type Spec } from './IacSnippets.logic'

const base: Spec = {
  target: 'azurerm', workload: 'Payments API', env: 'prod', region: 'uksouth', addressSpace: '10.20.0.0/16', subnetPrefix: 24, subnets: 3,
  resources: ['network', 'storage', 'keys', 'logs', 'vm'], owner: 'Platform "core"', costCentre: 'CC1', logRetentionDays: 90, vmSize: 'Standard_B2s',
}

const balanced = (s: string) => {
  let n = 0
  for (const c of s.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''")) {
    if (c === '{') n++
    if (c === '}') n--
    if (n < 0) return false
  }
  return n === 0
}

describe('Terraform & Bicep generator', () => {
  it('validates CIDR and subnet counts', () => {
    expect(validate(base)).toEqual([])
    expect(parseCidr('10.0.0.0/33')).toBeNull()
    expect(validate({ ...base, addressSpace: '10.20.1.0/16' })[0]).toMatch(/host bits/)
    expect(validate({ ...base, addressSpace: '10.0.0.0/24', subnetPrefix: 26, subnets: 5 })[0]).toMatch(/Only 4/)
    expect(validate({ ...base, subnetPrefix: 16 })[0]).toMatch(/smaller/)
    expect(validate({ ...base, resources: [] })).toContain('Choose at least one resource.')
  })
  it('builds names that meet Azure rules', () => {
    const n = names(base)
    expect(n.rg).toBe('rg-payments-api-prod-uksouth')
    expect(n.st).toMatch(/^[a-z0-9]{3,20}$/)
    expect(n.kv.length).toBeLessThanOrEqual(19)
  })
  it('generates AzureRM with secure defaults and escaped tags', () => {
    const tf = generate(base)
    expect(tf).toContain('cidrsubnet(var.address_space, 8, count.index)')
    expect(tf).toContain('allow_nested_items_to_be_public = false')
    expect(tf).toContain('purge_protection_enabled   = true')
    expect(tf).toContain('disable_password_authentication = true')
    expect(tf).toContain('Owner       = "Platform \\"core\\""')
    expect(balanced(tf)).toBe(true)
  })
  it('generates Bicep', () => {
    const b = generate({ ...base, target: 'bicep', owner: "O'Neil" })
    expect(b).toContain("cidrSubnet(addressSpace, 24, i)")
    expect(b).toContain('allowBlobPublicAccess: false')
    expect(b).toContain('param sshPublicKey string')
    expect(b).toContain("Owner: 'O\\'Neil'")
    expect(balanced(b)).toBe(true)
  })
  it('generates AWS with IMDSv2, KMS and blocked public access', () => {
    const tf = generate({ ...base, target: 'aws', region: 'eu-west-2', vmSize: 't3.small', logRetentionDays: 100 })
    expect(tf).toContain('http_tokens   = "required"')
    expect(tf).toContain('sse_algorithm     = "aws:kms"')
    expect(tf).toContain('restrict_public_buckets = true')
    expect(tf).toContain('retention_in_days = 120')
    expect(balanced(tf)).toBe(true)
    const noKms = generate({ ...base, target: 'aws', resources: ['storage'] })
    expect(noKms).toContain('sse_algorithm = "AES256"')
    expect(noKms).not.toContain('aws_vpc')
  })
  it('rounds CloudWatch retention up to an allowed value', () => {
    expect(nearestCwRetention(90)).toBe(90)
    expect(nearestCwRetention(100)).toBe(120)
    expect(nearestCwRetention(5000)).toBe(3653)
  })
})
