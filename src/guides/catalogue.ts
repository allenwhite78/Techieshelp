/**
 * The setup guides plan (setup guides part 2 §3). Each wave's guides are added here as `planned` when the
 * wave starts and flipped to `live` as they publish; the roadmap and ROADMAP.md read this list. The guide
 * content itself lives in Payload, seeded from src/seed/guides/<slug>.ts.
 */
import type { GuideCategory, GuideType } from './types'

export type GuidePlanStatus = 'planned' | 'in-development' | 'live'
export type GuidePlan = {
  slug: string
  title: string
  wave: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8'
  category: GuideCategory
  guideType: GuideType
  vendors: string[]
  status: GuidePlanStatus
  /** Lock-out risk (part 2 §2.3.2): stays a draft until Chalks approves it. */
  lockoutRisk?: boolean
  notation: 'azure' | 'aws' | 'network' | 'archimate'
}

export const GUIDE_PLAN: GuidePlan[] = [
  { slug: 'entra-id-tenant-security-baseline', title: 'Microsoft Entra ID tenant security baseline', wave: 'G1', category: 'identity', guideType: 'baseline', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'entra-break-glass-accounts', title: 'Break-glass (emergency access) accounts in Microsoft Entra ID', wave: 'G1', category: 'identity', guideType: 'baseline', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'conditional-access-baseline', title: 'Conditional Access baseline policy set', wave: 'G1', category: 'identity', guideType: 'baseline', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'exchange-online-spf-dkim-dmarc', title: 'Exchange Online SPF, DKIM and DMARC', wave: 'G1', category: 'email', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'aws-new-account-lockdown', title: 'AWS new-account lockdown', wave: 'G1', category: 'aws', guideType: 'baseline', vendors: ['aws'], status: 'live', notation: 'aws' },
  { slug: 'azure-hub-and-spoke-network', title: 'Azure hub-and-spoke network', wave: 'G1', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'planned', notation: 'azure' },
  { slug: 'opnsense-baseline', title: 'OPNsense firewall baseline', wave: 'G1', category: 'firewalls-vpn', guideType: 'baseline', vendors: ['opnsense'], status: 'planned', lockoutRisk: true, notation: 'network' },
  { slug: 'fortigate-azure-site-to-site-vpn', title: 'FortiGate to Azure site-to-site VPN', wave: 'G1', category: 'firewalls-vpn', guideType: 'integrate', vendors: ['fortinet', 'azure'], status: 'planned', notation: 'azure' },
  { slug: 'caddy-reverse-proxy-automatic-https', title: 'Caddy reverse proxy with automatic HTTPS', wave: 'G1', category: 'linux-devops', guideType: 'deploy', vendors: ['caddy'], status: 'planned', notation: 'network' },
  { slug: 'github-actions-pull-only-deploy', title: 'GitHub Actions: build a container and deploy by pull-only', wave: 'G1', category: 'linux-devops', guideType: 'deploy', vendors: ['github'], status: 'planned', notation: 'archimate' },
]

export const guidePlan = (slug: string) => GUIDE_PLAN.find((g) => g.slug === slug)
