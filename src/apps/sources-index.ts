/**
 * Machine-readable "last checked" dates and official sources for every tool that shows them (APP_PRINCIPLES 4.3),
 * keyed by the tool's component (registry.tsx). Served at /data/tool-sources.json for the site-wide freshness job.
 * src/apps/sources.test.ts fails if a tool with LAST_CHECKED is missing here.
 */
import type { Source } from './kit/sources'
import { LAST_CHECKED as AiActChecked, SOURCES as AiActSources } from './AiAct.logic'
import { LAST_CHECKED as AiModelChecked } from './AiModel.data'
import { LAST_CHECKED as AiPolicyChecked } from './AiPolicy.logic'
import { LAST_CHECKED as AiRoiChecked } from './AiRoi.logic'
import { LAST_CHECKED as CaPlannerChecked, SOURCES as CaPlannerSources } from './CaPlanner.logic'
import { LAST_CHECKED as CertPathChecked } from './CertPath.data'
import { LAST_CHECKED as CloudNamingChecked, SOURCES as CloudNamingSources } from './CloudNaming.logic'
import { LAST_CHECKED as ComplianceChecked } from './Compliance.logic'
import { LAST_CHECKED as DataContractChecked } from './DataContract.logic'
import { LAST_CHECKED as DataProductChecked } from './DataProduct.logic'
import { LAST_CHECKED as DataQualityChecked } from './DataQuality.logic'
import { LAST_CHECKED as DeadlineChecked, SOURCES as DeadlineSources } from './DeadlineCalendar.logic'
import { LAST_CHECKED as DayRateChecked, SOURCES as DayRateSources } from './DayRate.logic'
import { LAST_CHECKED as DomainHealthChecked, SOURCES as DomainHealthSources } from './DomainHealth.logic'
import { LAST_CHECKED as EgressChecked, SOURCES as EgressSources } from './Egress.logic'
import { LAST_CHECKED as EmailAuthChecked, SOURCES as EmailAuthSources } from './EmailAuth.logic'
import { LAST_CHECKED as EsphomeChecked, SOURCES as EsphomeSources } from './Esphome.logic'
import { LAST_CHECKED as FileFormatChecked, SOURCES as FileFormatSources } from './FileFormat.logic'
import { LAST_CHECKED as HomeAssistantChecked } from './HomeAssistant.logic'
import { LAST_CHECKED as HomebridgeChecked, SOURCES as HomebridgeSources } from './Homebridge.logic'
import { LAST_CHECKED as IotBatteryChecked } from './IotBattery.logic'
import { LAST_CHECKED as IotCostChecked } from './IotCost.logic'
import { LAST_CHECKED as IotProtocolChecked } from './IotProtocol.data'
import { LAST_CHECKED as LlmCostChecked, SOURCES as LlmCostSources } from './LlmCost.logic'
import { LAST_CHECKED as LlmVramChecked, SOURCES as LlmVramSources } from './LlmVram.logic'
import { LAST_CHECKED as LoraAirtimeChecked, SOURCES as LoraAirtimeSources } from './LoraAirtime.logic'
import { LAST_CHECKED as M365LicencesChecked, SOURCES as M365LicencesSources } from './M365Licences.logic'
import { LAST_CHECKED as MailFlowChecked } from './MailFlow.logic'
import { LAST_CHECKED as McpConfigChecked, SOURCES as McpConfigSources } from './McpConfig.logic'
import { LAST_CHECKED as ObsCostChecked } from './ObsCost.logic'
import { LAST_CHECKED as PowerShellBuilderChecked, SOURCES as PowerShellBuilderSources } from './PowerShellBuilder.logic'
import { LAST_CHECKED as PstiChecked, SOURCES as PstiSources } from './Psti.logic'
import { LAST_CHECKED as QueryCostChecked } from './QueryCost.logic'
import { LAST_CHECKED as RagPlannerChecked } from './RagPlanner.logic'
import { LAST_CHECKED as RetentionChecked } from './Retention.logic'
import { LAST_CHECKED as RetryChecked, SOURCES as RetrySources } from './Retry.logic'
import { LAST_CHECKED as SyntheticChecked } from './Synthetic.logic'
import { LAST_CHECKED as TokenCounterChecked, SOURCES as TokenCounterSources } from './TokenCounter.logic'
import { LAST_CHECKED as ToolSchemaChecked, SOURCES as ToolSchemaSources } from './ToolSchema.logic'
import { LAST_CHECKED as HybridBenefitChecked, SOURCES as HybridBenefitSources } from './HybridBenefit.logic'
import { LAST_CHECKED as VmSizesChecked, SOURCES as VmSizesSources } from './VmSizes.data'
import { LAST_CHECKED as VmwareExitChecked, SOURCES as VmwareExitSources } from './VmwareExit.logic'
import { LAST_CHECKED as WinErrorsChecked, SOURCES as WinErrorsSources } from './WinErrors.logic'

export type ToolSources = { lastChecked: string; sources: Source[] }

export const TOOL_SOURCES: Record<string, ToolSources> = {
  'eu-ai-act-classifier': { lastChecked: AiActChecked, sources: AiActSources },
  'ai-model-selector': { lastChecked: AiModelChecked, sources: [] },
  'ai-acceptable-use-policy': { lastChecked: AiPolicyChecked, sources: [] },
  'ai-roi-calculator': { lastChecked: AiRoiChecked, sources: [] },
  'ca-planner': { lastChecked: CaPlannerChecked, sources: CaPlannerSources },
  'cert-path-planner': { lastChecked: CertPathChecked, sources: [] },
  'cloud-naming': { lastChecked: CloudNamingChecked, sources: CloudNamingSources },
  'compliance-mapper': { lastChecked: ComplianceChecked, sources: [] },
  'data-contract-generator': { lastChecked: DataContractChecked, sources: [] },
  'data-product-canvas': { lastChecked: DataProductChecked, sources: [] },
  'data-quality-rules': { lastChecked: DataQualityChecked, sources: [] },
  'day-rate-salary-converter': { lastChecked: DayRateChecked, sources: DayRateSources },
  'domain-health-check': { lastChecked: DomainHealthChecked, sources: DomainHealthSources },
  'egress-estimator': { lastChecked: EgressChecked, sources: EgressSources },
  'email-auth-records': { lastChecked: EmailAuthChecked, sources: EmailAuthSources },
  'esphome-builder': { lastChecked: EsphomeChecked, sources: EsphomeSources },
  'file-format-comparer': { lastChecked: FileFormatChecked, sources: FileFormatSources },
  'home-assistant-yaml': { lastChecked: HomeAssistantChecked, sources: [] },
  'homebridge-config': { lastChecked: HomebridgeChecked, sources: HomebridgeSources },
  'iot-battery-calculator': { lastChecked: IotBatteryChecked, sources: [] },
  'iot-platform-cost': { lastChecked: IotCostChecked, sources: [] },
  'iot-protocol-selector': { lastChecked: IotProtocolChecked, sources: [] },
  'llm-cost': { lastChecked: LlmCostChecked, sources: LlmCostSources },
  'llm-vram-calculator': { lastChecked: LlmVramChecked, sources: LlmVramSources },
  'lorawan-airtime': { lastChecked: LoraAirtimeChecked, sources: LoraAirtimeSources },
  'm365-licences': { lastChecked: M365LicencesChecked, sources: M365LicencesSources },
  'mail-flow-troubleshooter': { lastChecked: MailFlowChecked, sources: [] },
  'mcp-config-builder': { lastChecked: McpConfigChecked, sources: McpConfigSources },
  'observability-cost': { lastChecked: ObsCostChecked, sources: [] },
  'powershell-builder': { lastChecked: PowerShellBuilderChecked, sources: PowerShellBuilderSources },
  'psti-readiness': { lastChecked: PstiChecked, sources: PstiSources },
  'query-cost-estimator': { lastChecked: QueryCostChecked, sources: [] },
  'rag-planner': { lastChecked: RagPlannerChecked, sources: [] },
  'data-retention-planner': { lastChecked: RetentionChecked, sources: [] },
  'integration-retry-builder': { lastChecked: RetryChecked, sources: RetrySources },
  'synthetic-check-planner': { lastChecked: SyntheticChecked, sources: [] },
  'token-counter': { lastChecked: TokenCounterChecked, sources: TokenCounterSources },
  'tool-schema-builder': { lastChecked: ToolSchemaChecked, sources: ToolSchemaSources },
  'vmware-exit': { lastChecked: VmwareExitChecked, sources: VmwareExitSources },
  'windows-errors': { lastChecked: WinErrorsChecked, sources: WinErrorsSources },
  'hybrid-benefit-calculator': { lastChecked: HybridBenefitChecked, sources: HybridBenefitSources },
  'vm-size-converter': { lastChecked: VmSizesChecked, sources: VmSizesSources },
  'it-deadline-calendar': { lastChecked: DeadlineChecked, sources: DeadlineSources },
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
/** "December 2026" or "Dec 2026" → "2026-12"; anything else → null. */
export function isoMonth(text: string): string | null {
  const m = text.trim().toLowerCase().match(/^([a-z]+)\s+(\d{4})$/)
  if (!m) return null
  const i = MONTHS.findIndex((n) => n.startsWith(m[1]!.slice(0, 3)))
  return i < 0 ? null : `${m[2]}-${String(i + 1).padStart(2, '0')}`
}
