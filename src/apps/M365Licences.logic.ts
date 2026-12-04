/**
 * Microsoft 365 licence comparison: plans, features, add-ons and the cheapest way to cover a requirement.
 * Prices are USD list prices per user per month on an annual commitment, effective 1 July 2026.
 * Features reflect the July 2026 packaging update (Defender for Office 365 P1 in E3, 100 GB Business mailboxes).
 */

export const LAST_CHECKED = 'December 2026'

export const SOURCES = [
  { label: 'Microsoft 365 pricing and packaging updates (Microsoft Licensing News)', url: 'https://www.microsoft.com/en-us/licensing/news/2026-m365-packaging-pricing-updates' },
  { label: 'Pricing and packaging FAQ (Microsoft)', url: 'https://www.microsoft.com/en-us/licensing/news/2026-m365-packaging-pricing-updates-faq' },
  { label: 'Microsoft 365 service descriptions (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/office365/servicedescriptions/office-365-service-description/office-365-service-description' },
]

export type FeatureKey =
  | 'mailbox' | 'bigMailbox' | 'desktopApps' | 'archiving' | 'intune' | 'entraP1' | 'entraP2'
  | 'defenderO365P1' | 'defenderO365P2' | 'endpoint' | 'endpointP2' | 'windowsEnt'
  | 'labels' | 'advCompliance' | 'teamsPhone' | 'powerBiPro'

export const FEATURES: { key: FeatureKey; label: string; group: string; hint?: string }[] = [
  { key: 'mailbox', label: 'Exchange mailbox', group: 'Productivity' },
  { key: 'bigMailbox', label: '100 GB mailbox', group: 'Productivity', hint: 'Frontline F3 mailboxes are 2 GB' },
  { key: 'desktopApps', label: 'Desktop Office apps', group: 'Productivity', hint: 'Word, Excel, Outlook etc. installed on PC/Mac' },
  { key: 'archiving', label: 'Archiving & litigation hold', group: 'Compliance' },
  { key: 'labels', label: 'Sensitivity labels & DLP', group: 'Compliance' },
  { key: 'advCompliance', label: 'Advanced compliance', group: 'Compliance', hint: 'Auto-labelling, eDiscovery Premium, Insider Risk' },
  { key: 'intune', label: 'Intune device management', group: 'Devices' },
  { key: 'windowsEnt', label: 'Windows Enterprise', group: 'Devices' },
  { key: 'endpoint', label: 'Endpoint protection (EDR)', group: 'Security', hint: 'Defender for Business or Defender for Endpoint' },
  { key: 'endpointP2', label: 'Defender for Endpoint P2', group: 'Security', hint: 'Threat hunting, 6 months of data' },
  { key: 'defenderO365P1', label: 'Defender for Office 365 P1', group: 'Security', hint: 'Safe Links, Safe Attachments' },
  { key: 'defenderO365P2', label: 'Defender for Office 365 P2', group: 'Security', hint: 'Threat Explorer, attack simulation' },
  { key: 'entraP1', label: 'Entra ID P1', group: 'Identity', hint: 'Conditional Access' },
  { key: 'entraP2', label: 'Entra ID P2', group: 'Identity', hint: 'Risk-based policies, PIM' },
  { key: 'teamsPhone', label: 'Teams Phone', group: 'Voice', hint: 'Calling plan or Direct Routing still needed' },
  { key: 'powerBiPro', label: 'Power BI Pro', group: 'Analytics' },
]

export type Plan = {
  key: string
  name: string
  family: 'business' | 'enterprise' | 'frontline'
  price: number
  priceNoTeams: number | null
  features: FeatureKey[]
  note?: string
}

const ENT: FeatureKey[] = ['mailbox', 'bigMailbox']

export const PLANS: Plan[] = [
  { key: 'bb', name: 'Microsoft 365 Business Basic', family: 'business', price: 7, priceNoTeams: 5.4, features: ['mailbox', 'bigMailbox'], note: 'Web and mobile apps only' },
  { key: 'bs', name: 'Microsoft 365 Business Standard', family: 'business', price: 14, priceNoTeams: 10.79, features: ['mailbox', 'bigMailbox', 'desktopApps'] },
  { key: 'bp', name: 'Microsoft 365 Business Premium', family: 'business', price: 22, priceNoTeams: 18.79, features: ['mailbox', 'bigMailbox', 'desktopApps', 'archiving', 'labels', 'intune', 'endpoint', 'defenderO365P1', 'entraP1'], note: 'Includes Defender for Business and Windows Business upgrade rights' },
  { key: 'afb', name: 'Microsoft 365 Apps for business', family: 'business', price: 10, priceNoTeams: null, features: ['desktopApps'], note: 'Apps and OneDrive only, no mailbox, no Teams' },
  { key: 'f1', name: 'Microsoft 365 F1', family: 'frontline', price: 3, priceNoTeams: 2.5, features: ['intune', 'entraP1'], note: 'Frontline workers only. No mailbox; Teams, SharePoint and OneDrive (2 GB)' },
  { key: 'f3', name: 'Microsoft 365 F3', family: 'frontline', price: 10, priceNoTeams: 8.93, features: ['mailbox', 'intune', 'entraP1', 'windowsEnt'], note: 'Frontline workers only. 2 GB mailbox, web and mobile apps' },
  { key: 'e1', name: 'Office 365 E1', family: 'enterprise', price: 10, priceNoTeams: 6.79, features: [...ENT], note: 'Web and mobile apps only' },
  { key: 'o3', name: 'Office 365 E3', family: 'enterprise', price: 26, priceNoTeams: 17.45, features: [...ENT, 'desktopApps', 'archiving', 'labels', 'defenderO365P1'] },
  { key: 'o5', name: 'Office 365 E5', family: 'enterprise', price: 41, priceNoTeams: 32.45, features: [...ENT, 'desktopApps', 'archiving', 'labels', 'advCompliance', 'defenderO365P1', 'defenderO365P2', 'teamsPhone', 'powerBiPro'] },
  { key: 'm3', name: 'Microsoft 365 E3', family: 'enterprise', price: 39, priceNoTeams: 30.45, features: [...ENT, 'desktopApps', 'archiving', 'labels', 'intune', 'windowsEnt', 'endpoint', 'defenderO365P1', 'entraP1'], note: 'Defender for Endpoint P1' },
  { key: 'm5', name: 'Microsoft 365 E5', family: 'enterprise', price: 60, priceNoTeams: 51.45, features: [...ENT, 'desktopApps', 'archiving', 'labels', 'advCompliance', 'intune', 'windowsEnt', 'endpoint', 'endpointP2', 'defenderO365P1', 'defenderO365P2', 'entraP1', 'entraP2', 'teamsPhone', 'powerBiPro'] },
]

export type AddOn = { key: string; name: string; price: number; features: FeatureKey[]; onlyFor?: string[] }

export const ADDONS: AddOn[] = [
  { key: 'apps', name: 'Microsoft 365 Apps for enterprise', price: 14, features: ['desktopApps'], onlyFor: ['e1', 'f3', 'f1'] },
  { key: 'entraP2', name: 'Microsoft Entra ID P2', price: 10, features: ['entraP1', 'entraP2'] },
  { key: 'emsE5', name: 'Enterprise Mobility + Security E5', price: 18, features: ['intune', 'entraP1', 'entraP2', 'labels'] },
  { key: 'winE5', name: 'Windows Enterprise E5', price: 12.81, features: ['windowsEnt', 'endpoint', 'endpointP2'] },
  { key: 'bpSuite', name: 'Defender & Purview Suites for Business Premium', price: 15, features: ['endpointP2', 'defenderO365P2', 'entraP2', 'advCompliance'], onlyFor: ['bp'] },
  { key: 'phone', name: 'Teams Phone Standard', price: 10, features: ['teamsPhone'] },
]

export type Option = {
  plan: Plan
  addOns: AddOn[]
  perUser: number
  monthly: number
  annual: number
  missing: FeatureKey[]
  extra: FeatureKey[]
}

export type Input = { required: FeatureKey[]; users: number; teams: boolean; frontline: boolean }

export function planPrice(plan: Plan, teams: boolean): number {
  return teams || plan.priceNoTeams == null ? plan.price : plan.priceNoTeams
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Cheapest set of add-ons that covers what the plan is missing (brute force: there are only a handful). */
export function cheapestAddOns(plan: Plan, required: FeatureKey[]): { addOns: AddOn[]; cost: number; missing: FeatureKey[] } {
  const missing = required.filter((f) => !plan.features.includes(f))
  if (!missing.length) return { addOns: [], cost: 0, missing: [] }
  const usable = ADDONS.filter((a) => (!a.onlyFor || a.onlyFor.includes(plan.key)) && a.features.some((f) => missing.includes(f)))
  let best: { addOns: AddOn[]; cost: number } | null = null
  for (let mask = 1; mask < 1 << usable.length; mask++) {
    const set = usable.filter((_, i) => mask & (1 << i))
    const covered = new Set(set.flatMap((a) => a.features))
    if (!missing.every((f) => covered.has(f))) continue
    const cost = set.reduce((s, a) => s + a.price, 0)
    if (!best || cost < best.cost - 1e-9 || (Math.abs(cost - best.cost) < 1e-9 && set.length < best.addOns.length)) best = { addOns: set, cost }
  }
  if (!best) {
    const coverable = new Set(usable.flatMap((a) => a.features))
    return { addOns: [], cost: 0, missing: missing.filter((f) => !coverable.has(f)) }
  }
  return { ...best, missing: [] }
}

export function compare(input: Input): Option[] {
  const users = Math.max(1, Math.floor(input.users) || 1)
  const required = [...new Set(input.required)]
  const out: Option[] = []
  for (const plan of PLANS) {
    if (plan.family === 'frontline' && !input.frontline) continue
    if (plan.family === 'business' && users > 300) continue
    const base = planPrice(plan, input.teams)
    const { addOns, cost, missing } = cheapestAddOns(plan, required)
    const perUser = round2(base + cost)
    out.push({
      plan, addOns, perUser,
      monthly: round2(perUser * users),
      annual: round2(perUser * users * 12),
      missing,
      extra: plan.features.filter((f) => !required.includes(f)),
    })
  }
  return out.sort((a, b) => (a.missing.length ? 1 : 0) - (b.missing.length ? 1 : 0) || a.perUser - b.perUser || a.addOns.length - b.addOns.length)
}

export const featureLabel = (k: FeatureKey) => FEATURES.find((f) => f.key === k)?.label ?? k
