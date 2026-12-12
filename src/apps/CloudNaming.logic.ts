import type { Source } from './kit/sources'
/**
 * Cloud Resource Naming Generator — pure logic.
 * Abbreviations follow the Microsoft Cloud Adoption Framework (CAF); limits are the documented Azure naming rules.
 */
export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Abbreviation recommendations for Azure resources (Cloud Adoption Framework)', url: 'https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/azure-best-practices/resource-abbreviations' },
  { label: 'Naming rules and restrictions for Azure resources (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/resource-name-rules' },
]

export type Rule = {
  key: string
  label: string
  abbr: string
  min: number
  max: number
  /** allowed characters */
  chars: 'alnum' | 'alnum-hyphen' | 'alnum-hyphen-underscore' | 'alnum-hyphen-underscore-period'
  lower?: boolean
  /** global = must be unique across Azure (part of a public DNS name) */
  global?: boolean
  noHyphen?: boolean
  startLetter?: boolean
  note?: string
}

export const RESOURCES: Rule[] = [
  { key: 'rg', label: 'Resource group', abbr: 'rg', min: 1, max: 90, chars: 'alnum-hyphen-underscore-period' },
  { key: 'vnet', label: 'Virtual network', abbr: 'vnet', min: 2, max: 64, chars: 'alnum-hyphen-underscore-period' },
  { key: 'snet', label: 'Subnet', abbr: 'snet', min: 1, max: 80, chars: 'alnum-hyphen-underscore-period' },
  { key: 'nsg', label: 'Network security group', abbr: 'nsg', min: 1, max: 80, chars: 'alnum-hyphen-underscore-period' },
  { key: 'pip', label: 'Public IP address', abbr: 'pip', min: 1, max: 80, chars: 'alnum-hyphen-underscore-period' },
  { key: 'vm', label: 'Virtual machine (Windows)', abbr: 'vm', min: 1, max: 15, chars: 'alnum-hyphen', note: 'Windows computer names are limited to 15 characters' },
  { key: 'vml', label: 'Virtual machine (Linux)', abbr: 'vm', min: 1, max: 64, chars: 'alnum-hyphen' },
  { key: 'st', label: 'Storage account', abbr: 'st', min: 3, max: 24, chars: 'alnum', lower: true, global: true, noHyphen: true },
  { key: 'kv', label: 'Key Vault', abbr: 'kv', min: 3, max: 24, chars: 'alnum-hyphen', global: true, startLetter: true },
  { key: 'cr', label: 'Container registry', abbr: 'cr', min: 5, max: 50, chars: 'alnum', global: true, noHyphen: true },
  { key: 'aks', label: 'AKS cluster', abbr: 'aks', min: 1, max: 63, chars: 'alnum-hyphen-underscore' },
  { key: 'asp', label: 'App Service plan', abbr: 'asp', min: 1, max: 60, chars: 'alnum-hyphen' },
  { key: 'app', label: 'Web app', abbr: 'app', min: 2, max: 60, chars: 'alnum-hyphen', global: true },
  { key: 'func', label: 'Function app', abbr: 'func', min: 2, max: 60, chars: 'alnum-hyphen', global: true },
  { key: 'sql', label: 'Azure SQL server', abbr: 'sql', min: 1, max: 63, chars: 'alnum-hyphen', lower: true, global: true },
  { key: 'sqldb', label: 'SQL database', abbr: 'sqldb', min: 1, max: 128, chars: 'alnum-hyphen-underscore-period' },
  { key: 'cosmos', label: 'Cosmos DB account', abbr: 'cosmos', min: 3, max: 44, chars: 'alnum-hyphen', lower: true, global: true },
  { key: 'log', label: 'Log Analytics workspace', abbr: 'log', min: 4, max: 63, chars: 'alnum-hyphen' },
  { key: 'appi', label: 'Application Insights', abbr: 'appi', min: 1, max: 255, chars: 'alnum-hyphen-underscore-period' },
  { key: 'agw', label: 'Application gateway', abbr: 'agw', min: 1, max: 80, chars: 'alnum-hyphen-underscore-period' },
  { key: 'apim', label: 'API Management', abbr: 'apim', min: 1, max: 50, chars: 'alnum-hyphen', global: true, startLetter: true },
  { key: 'evhns', label: 'Event Hubs namespace', abbr: 'evhns', min: 6, max: 50, chars: 'alnum-hyphen', global: true, startLetter: true },
  { key: 'sbns', label: 'Service Bus namespace', abbr: 'sbns', min: 6, max: 50, chars: 'alnum-hyphen', global: true, startLetter: true },
  { key: 'adf', label: 'Data Factory', abbr: 'adf', min: 3, max: 63, chars: 'alnum-hyphen', global: true },
]

export const REGIONS: { key: string; label: string; short: string }[] = [
  { key: 'uksouth', label: 'UK South', short: 'uks' },
  { key: 'ukwest', label: 'UK West', short: 'ukw' },
  { key: 'northeurope', label: 'North Europe', short: 'neu' },
  { key: 'westeurope', label: 'West Europe', short: 'weu' },
  { key: 'eastus', label: 'East US', short: 'eus' },
  { key: 'eastus2', label: 'East US 2', short: 'eus2' },
  { key: 'westus2', label: 'West US 2', short: 'wus2' },
  { key: 'centralus', label: 'Central US', short: 'cus' },
  { key: 'australiaeast', label: 'Australia East', short: 'aue' },
  { key: 'southeastasia', label: 'Southeast Asia', short: 'sea' },
]

export type Input = { org: string; workload: string; env: string; region: string; instance: number; order: 'type-first' | 'type-last'; resources: string[] }
export type Generated = { rule: Rule; name: string; problems: string[]; note?: string }

const clean = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')

export function generate(i: Input): Generated[] {
  const region = REGIONS.find((r) => r.key === i.region)?.short ?? clean(i.region)
  const inst = String(Math.max(1, Math.min(999, i.instance))).padStart(3, '0')
  return RESOURCES.filter((r) => i.resources.includes(r.key)).map((rule) => {
    const parts = [clean(i.org), clean(i.workload), clean(i.env), region, inst].filter(Boolean)
    const ordered = i.order === 'type-first' ? [rule.abbr, ...parts] : [...parts, rule.abbr]
    let name = rule.noHyphen ? ordered.join('').replace(/-/g, '') : ordered.join('-')
    if (rule.lower) name = name.toLowerCase()
    let note: string | undefined
    if (name.length > rule.max && name.includes('-') && name.replace(/-/g, '').length <= rule.max) {
      name = name.replace(/-/g, '')
      note = `Hyphens removed to fit the ${rule.max}-character limit`
    }
    const problems: string[] = []
    if (name.length > rule.max) problems.push(`${name.length} characters; the limit is ${rule.max}. Shorten the workload or org prefix`)
    if (name.length < rule.min) problems.push(`Must be at least ${rule.min} characters`)
    if (rule.startLetter && !/^[a-z]/i.test(name)) problems.push('Must start with a letter')
    if (/-$/.test(name)) problems.push('Can’t end with a hyphen')
    if (rule.key === 'vm' && /^\d+$/.test(name)) problems.push('Can’t be only numbers')
    return { rule, name, problems, note }
  })
}

export const DEFAULT_RESOURCES = ['rg', 'vnet', 'snet', 'nsg', 'vm', 'st', 'kv', 'app', 'sql', 'log']
