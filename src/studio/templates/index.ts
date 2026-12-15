/**
 * Starter templates for the new-project picker: 20 per notation (Chalks, 11 Dec 2026;
 * claude/decision-studio-multi-notation.md). Built ones carry a `build()`; the rest are listed as coming soon.
 * The first 5 per notation are built (C4 and ArchiMate in D2, AWS and Azure with the icon sets in D3); the rest come in D4.
 */
import { blankProject, type StudioNotation, type StudioProject } from '../model'
import { ARCHIMATE_TEMPLATES } from './archimate'
import { AWS_TEMPLATES } from './aws'
import { AZURE_TEMPLATES } from './azure'
import { C4_TEMPLATES } from './c4'
import type { StudioTemplate } from './build'

export type { StudioTemplate } from './build'
export { SAMPLES } from './samples'

const PLANNED: Record<StudioNotation, string[]> = {
  aws: [
    'Three-tier web app', 'Static website', 'Serverless API', 'Containers on ECS with Fargate', 'Kubernetes on EKS',
    'Multi-account landing zone', 'Hub-and-spoke network with Transit Gateway', 'Hybrid connectivity (VPN and Direct Connect)',
    'Data lake', 'Streaming analytics', 'Event-driven microservices', 'Disaster recovery: pilot light across two regions',
    'Centralised backup', 'Security and logging account', 'Workforce sign-in with IAM Identity Center', 'CI/CD pipeline to ECS',
    'Data warehouse and BI', 'Generative AI chat with retrieval', 'Windows workloads with Managed Microsoft AD and FSx', 'IoT telemetry',
  ],
  azure: [
    'Three-tier web app', 'App Service and Azure SQL with private endpoints', 'Static Web Apps with Azure Functions', 'AKS baseline cluster',
    'Microservices on Container Apps', 'Landing zone', 'Hub-and-spoke network with Azure Firewall', 'Global network with Virtual WAN',
    'Hybrid connectivity (ExpressRoute with VPN failover)', 'Azure Virtual Desktop', 'Lakehouse', 'Event-driven integration',
    'Global API front door', 'Disaster recovery with Site Recovery', 'Backup with a Recovery Services vault', 'Security operations',
    'Identity: Entra ID with Conditional Access and hybrid sync', 'CI/CD from GitHub Actions to AKS', 'Azure OpenAI chat with retrieval', 'IoT telemetry',
  ],
  c4: [
    'System context: online shop', 'Containers: online shop', 'Components: order API', 'System context: online banking',
    'Containers: online banking with mobile app', 'Dynamic view: sign-in with single sign-on', 'Dynamic view: card payment',
    'Deployment: cloud (one region, two zones)', 'Deployment: on-premises with a disaster recovery site', 'System landscape: a mid-sized organisation',
    'Containers: microservices with an event bus', 'Containers: multi-tenant SaaS product', 'Containers: data platform', 'Containers: integration platform',
    'System context: HR system and its integrations', 'Containers: booking system', 'Containers: content-managed website', 'Containers: IoT telemetry service',
    'Containers: AI assistant with retrieval', 'Components: identity service',
  ],
  archimate: [
    'Layered view', 'Application landscape', 'Capability map', 'Value stream', 'Business process cooperation', 'Application cooperation',
    'Application usage', 'Technology usage', 'Implementation and deployment', 'Physical', 'Organisation structure', 'Information structure',
    'Service realisation', 'Motivation', 'Strategy', 'Baseline and target with gaps', 'Projects and work packages', 'Stakeholder and concerns',
    'Cloud hosting', 'Security zones and trust boundaries',
  ],
}

export const TEMPLATES: StudioTemplate[] = [...AWS_TEMPLATES, ...AZURE_TEMPLATES, ...C4_TEMPLATES, ...ARCHIMATE_TEMPLATES]

export type PickerEntry = { name: string; template?: StudioTemplate }
/** The picker's list for one notation: built templates by name, the rest as “coming soon”, in the planned order. */
export function pickerEntries(n: StudioNotation): PickerEntry[] {
  return PLANNED[n].map((name) => ({ name, template: TEMPLATES.find((t) => t.notation === n && t.name === name) }))
}
export const PLANNED_COUNT = (n: StudioNotation) => PLANNED[n].length

/** A new project from a template: a fresh id and dates, remembering which template it came from. */
export function projectFromTemplate(t: StudioTemplate, now = new Date()): StudioProject {
  const base = blankProject(t.notation, t.name, now)
  return { ...base, ...t.build(), id: base.id, createdAt: base.createdAt, updatedAt: base.updatedAt, template: t.id }
}
