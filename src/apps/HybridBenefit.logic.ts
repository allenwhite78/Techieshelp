/**
 * Azure Hybrid Benefit for Windows Server and SQL Server: licences needed and savings.
 * Licensing rules summarised from Microsoft's Azure Hybrid Benefit and Product Terms pages, last checked Dec 2026.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'

export type Vm = { name: string; vcpu: number; count: number; hours: number; os: 'windows' | 'linux'; sql: 'none' | 'standard' | 'enterprise' }
export type Inputs = {
  vms: Vm[]
  winRate: number // Windows licence uplift per vCPU-hour
  sqlStdRate: number // SQL Standard per vCPU-hour
  sqlEntRate: number // SQL Enterprise per vCPU-hour
  ownedWin: number // Windows Server core licences with SA (or subscriptions)
  ownedSqlStd: number
  ownedSqlEnt: number
  currency: string
}

export const DEFAULTS: Inputs = {
  vms: [
    { name: 'Web servers', vcpu: 4, count: 6, hours: 730, os: 'windows', sql: 'none' },
    { name: 'App servers', vcpu: 8, count: 4, hours: 730, os: 'windows', sql: 'none' },
    { name: 'SQL (line of business)', vcpu: 8, count: 2, hours: 730, os: 'windows', sql: 'standard' },
    { name: 'SQL (data warehouse)', vcpu: 16, count: 1, hours: 730, os: 'windows', sql: 'enterprise' },
    { name: 'Dev/test', vcpu: 2, count: 10, hours: 220, os: 'windows', sql: 'none' },
  ],
  // example pay-as-you-go licence components; check the Azure pricing calculator for your region
  winRate: 0.046, sqlStdRate: 0.1, sqlEntRate: 0.375,
  ownedWin: 96, ownedSqlStd: 16, ownedSqlEnt: 16, currency: '$',
}

/** Windows Server: minimum 8 core licences per VM, then per vCPU in 2-core packs. */
export const winCores = (vcpu: number) => Math.max(8, Math.ceil(vcpu / 2) * 2)
/** SQL Server: minimum 4 core licences per VM. */
export const sqlCores = (vcpu: number) => Math.max(4, vcpu)

export function calc(i: Inputs) {
  let winNeeded = 0, stdNeeded = 0, entNeeded = 0
  let winSave = 0, sqlSave = 0
  const rows = i.vms.map((v) => {
    const n = Math.max(0, v.count)
    const h = Math.max(0, Math.min(744, v.hours))
    const w = v.os === 'windows' ? winCores(v.vcpu) * n : 0
    const s = v.sql === 'standard' ? sqlCores(v.vcpu) * n : 0
    const e = v.sql === 'enterprise' ? sqlCores(v.vcpu) * n : 0
    winNeeded += w; stdNeeded += s; entNeeded += e
    const ws = v.os === 'windows' ? v.vcpu * n * h * i.winRate : 0
    const ss = v.sql === 'standard' ? v.vcpu * n * h * i.sqlStdRate : v.sql === 'enterprise' ? v.vcpu * n * h * i.sqlEntRate : 0
    winSave += ws; sqlSave += ss
    return { ...v, winCores: w, sqlCores: s + e, winSave: ws, sqlSave: ss }
  })
  // Enterprise cores with SA can cover SQL Standard at 1 Enterprise core : 4 Standard vCPUs
  const entForEnt = Math.min(i.ownedSqlEnt, entNeeded)
  const spareEnt = i.ownedSqlEnt - entForEnt
  const stdCovered = Math.min(stdNeeded, i.ownedSqlStd + spareEnt * 4)
  const winCoverage = winNeeded ? Math.min(1, i.ownedWin / winNeeded) : 1
  const stdCoverage = stdNeeded ? stdCovered / stdNeeded : 1
  const entCoverage = entNeeded ? entForEnt / entNeeded : 1
  const stdSavePart = rows.filter((r) => r.sql === 'standard').reduce((a, r) => a + r.sqlSave, 0)
  const entSavePart = rows.filter((r) => r.sql === 'enterprise').reduce((a, r) => a + r.sqlSave, 0)
  const achievable = winSave * winCoverage + stdSavePart * stdCoverage + entSavePart * entCoverage
  return {
    rows, winNeeded, stdNeeded, entNeeded,
    winShort: Math.max(0, winNeeded - i.ownedWin), stdShort: Math.max(0, stdNeeded - stdCovered), entShort: Math.max(0, entNeeded - i.ownedSqlEnt),
    maxMonthly: winSave + sqlSave, achievableMonthly: achievable, achievableAnnual: achievable * 12, winSave, sqlSave,
  }
}

export function commands(): string {
  return [
    '# Turn on Azure Hybrid Benefit for an existing Windows VM',
    'az vm update --resource-group rg-app --name vm-app-01 --set licenseType=Windows_Server',
    '',
    '# For SQL Server on Azure VMs (SQL IaaS Agent extension)',
    'az sql vm update --resource-group rg-data --name vm-sql-01 --license-type AHUB',
    '',
    '# Find Windows VMs not using it yet',
    "az vm list --query \"[?storageProfile.osDisk.osType=='Windows' && licenseType==null].{name:name, rg:resourceGroup}\" -o table",
    '',
    '# Or in Azure Resource Graph',
    "resources | where type =~ 'microsoft.compute/virtualmachines' | where properties.storageProfile.osDisk.osType =~ 'Windows' | where isnull(properties.licenseType) | project name, resourceGroup",
  ].join('\n')
}

/** Official sources for the figures (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Azure Hybrid Benefit for Windows VMs (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/virtual-machines/windows/hybrid-use-benefit-licensing' },
  { label: 'Azure Hybrid Benefit for Azure SQL (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/azure-sql/azure-hybrid-benefit' },
]
