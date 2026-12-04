import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { ToolProps } from './kit'

/**
 * Coded tools. To add one (see APP_PRINCIPLES.md §5):
 * 1. Create src/apps/MyTool.tsx (a 'use client' component taking ToolProps) + MyTool.logic.ts with tests
 * 2. Register it below and add the same key to src/apps/options.ts
 * 3. In the admin, set the tool's Component to it and its status to Live
 */
export const appRegistry: Record<string, ComponentType<ToolProps>> = {
  'cidr-planner': dynamic(() => import('./CidrPlanner')),
  'log-sanitizer': dynamic(() => import('./LogSanitizer')),
  'cron-generator': dynamic(() => import('./CronGenerator')),
  'config-formatter': dynamic(() => import('./ConfigFormatter')),
  'copy-command-builder': dynamic(() => import('./CopyCommandBuilder')),
  'sla-calculator': dynamic(() => import('./SlaCalculator')),
  'overlap-checker': dynamic(() => import('./OverlapChecker')),
  'email-auth-records': dynamic(() => import('./EmailAuth')),
  'cert-toolkit': dynamic(() => import('./CertToolkit')),
  'header-analyzer': dynamic(() => import('./HeaderAnalyzer')),
  'security-headers': dynamic(() => import('./SecurityHeaders')),
  'cloud-naming': dynamic(() => import('./CloudNaming')),
  'm365-licences': dynamic(() => import('./M365Licences')),
  'llm-cost': dynamic(() => import('./LlmCost')),
  'powershell-builder': dynamic(() => import('./PowerShellBuilder')),
  'windows-errors': dynamic(() => import('./WinErrors')),
  'ca-planner': dynamic(() => import('./CaPlanner')),
  'adr-generator': dynamic(() => import('./AdrGenerator')),
  'ha-dr-planner': dynamic(() => import('./HaDrPlanner')),
  'well-architected': dynamic(() => import('./WellArchitected')),
  'vmware-exit': dynamic(() => import('./VmwareExit')),
  'tco-calc': dynamic(() => import('./TcoCalc')),
  'compliance-mapper': dynamic(() => import('./Compliance')),
  'jwt-decoder': dynamic(() => import('./Jwt')),
  'regex-tester': dynamic(() => import('./Regex')),
  'hash-suite': dynamic(() => import('./Hash')),
  'timestamp-converter': dynamic(() => import('./Timestamp')),
  'password-generator': dynamic(() => import('./Password')),
  'chmod-calculator': dynamic(() => import('./Chmod')),
  'port-lookup': dynamic(() => import('./Ports')),
  'ipv6-planner': dynamic(() => import('./Ipv6')),
  'ldap-filter-builder': dynamic(() => import('./Ldap')),
  'systemd-generator': dynamic(() => import('./Systemd')),
  'raid-calculator': dynamic(() => import('./Raid')),
  'ups-estimator': dynamic(() => import('./Ups')),
  'cvss-calculator': dynamic(() => import('./Cvss')),
  'backup-calculator': dynamic(() => import('./Backup')),
  'config-diff': dynamic(() => import('./Diff')),
  'egress-estimator': dynamic(() => import('./Egress')),
  'reservation-breakeven': dynamic(() => import('./Reservation')),
  'vm-rightsizing': dynamic(() => import('./Rightsize')),
  'cloud-selector': dynamic(() => import('./CloudSelector')),
  'db-selector': dynamic(() => import('./DbSelector')),
  'firewall-translator': dynamic(() => import('./Firewall')),
  'iam-blueprint': dynamic(() => import('./Iam')),
  'ir-playbooks': dynamic(() => import('./Playbooks')),
  'integration-advisor': dynamic(() => import('./Integration')),
  placeholder: dynamic(() => import('./Placeholder')),
}
