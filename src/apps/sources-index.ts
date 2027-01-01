/**
 * Machine-readable "last checked" dates and official sources for every tool that shows them (APP_PRINCIPLES 4.3),
 * keyed by the tool's component (registry.tsx). Served at /data/tool-sources.json for the site-wide freshness job.
 * src/apps/sources.test.ts fails if a tool with LAST_CHECKED is missing here.
 */
import type { Source } from './kit/sources'
import { LAST_CHECKED as AiActChecked, SOURCES as AiActSources } from './AiAct.logic'
import { LAST_CHECKED as AiModelChecked, SOURCES as AiModelSources } from './AiModel.data'
import { LAST_CHECKED as AiPolicyChecked, SOURCES as AiPolicySources } from './AiPolicy.logic'
import { LAST_CHECKED as AiRoiChecked, SOURCES as AiRoiSources } from './AiRoi.logic'
import { LAST_CHECKED as CaPlannerChecked, SOURCES as CaPlannerSources } from './CaPlanner.logic'
import { LAST_CHECKED as CertPathChecked, SOURCES as CertPathSources } from './CertPath.data'
import { LAST_CHECKED as CloudNamingChecked, SOURCES as CloudNamingSources } from './CloudNaming.logic'
import { LAST_CHECKED as ComplianceChecked, SOURCES as ComplianceSources } from './Compliance.logic'
import { LAST_CHECKED as DataContractChecked, SOURCES as DataContractSources } from './DataContract.logic'
import { LAST_CHECKED as DataProductChecked, SOURCES as DataProductSources } from './DataProduct.logic'
import { LAST_CHECKED as DataQualityChecked, SOURCES as DataQualitySources } from './DataQuality.logic'
import { LAST_CHECKED as DeadlineChecked, SOURCES as DeadlineSources } from './DeadlineCalendar.logic'
import { LAST_CHECKED as DayRateChecked, SOURCES as DayRateSources } from './DayRate.logic'
import { LAST_CHECKED as DomainHealthChecked, SOURCES as DomainHealthSources } from './DomainHealth.logic'
import { LAST_CHECKED as EgressChecked, SOURCES as EgressSources } from './Egress.logic'
import { LAST_CHECKED as EmailAuthChecked, SOURCES as EmailAuthSources } from './EmailAuth.logic'
import { LAST_CHECKED as EsphomeChecked, SOURCES as EsphomeSources } from './Esphome.logic'
import { LAST_CHECKED as FileFormatChecked, SOURCES as FileFormatSources } from './FileFormat.logic'
import { LAST_CHECKED as HomeAssistantChecked, SOURCES as HomeAssistantSources } from './HomeAssistant.logic'
import { LAST_CHECKED as HomebridgeChecked, SOURCES as HomebridgeSources } from './Homebridge.logic'
import { LAST_CHECKED as IotBatteryChecked, SOURCES as IotBatterySources } from './IotBattery.logic'
import { LAST_CHECKED as IotCostChecked, SOURCES as IotCostSources } from './IotCost.logic'
import { LAST_CHECKED as IotProtocolChecked, SOURCES as IotProtocolSources } from './IotProtocol.data'
import { LAST_CHECKED as LlmCostChecked, SOURCES as LlmCostSources } from './LlmCost.logic'
import { LAST_CHECKED as LlmVramChecked, SOURCES as LlmVramSources } from './LlmVram.logic'
import { LAST_CHECKED as LoraAirtimeChecked, SOURCES as LoraAirtimeSources } from './LoraAirtime.logic'
import { LAST_CHECKED as M365LicencesChecked, SOURCES as M365LicencesSources } from './M365Licences.logic'
import { LAST_CHECKED as MailFlowChecked, SOURCES as MailFlowSources } from './MailFlow.logic'
import { LAST_CHECKED as McpConfigChecked, SOURCES as McpConfigSources } from './McpConfig.logic'
import { LAST_CHECKED as ObsCostChecked, SOURCES as ObsCostSources } from './ObsCost.logic'
import { LAST_CHECKED as PowerShellBuilderChecked, SOURCES as PowerShellBuilderSources } from './PowerShellBuilder.logic'
import { LAST_CHECKED as PstiChecked, SOURCES as PstiSources } from './Psti.logic'
import { LAST_CHECKED as QueryCostChecked, SOURCES as QueryCostSources } from './QueryCost.logic'
import { LAST_CHECKED as RagPlannerChecked, SOURCES as RagPlannerSources } from './RagPlanner.logic'
import { LAST_CHECKED as RetentionChecked, SOURCES as RetentionSources } from './Retention.logic'
import { LAST_CHECKED as RetryChecked, SOURCES as RetrySources } from './Retry.logic'
import { LAST_CHECKED as SyntheticChecked, SOURCES as SyntheticSources } from './Synthetic.logic'
import { LAST_CHECKED as TokenCounterChecked, SOURCES as TokenCounterSources } from './TokenCounter.logic'
import { LAST_CHECKED as ToolSchemaChecked, SOURCES as ToolSchemaSources } from './ToolSchema.logic'
import { LAST_CHECKED as HybridBenefitChecked, SOURCES as HybridBenefitSources } from './HybridBenefit.logic'
import { LAST_CHECKED as VmSizesChecked, SOURCES as VmSizesSources } from './VmSizes.data'
import { LAST_CHECKED as VmwareExitChecked, SOURCES as VmwareExitSources } from './VmwareExit.logic'
import { LAST_CHECKED as WinErrorsChecked, SOURCES as WinErrorsSources } from './WinErrors.logic'
import { LAST_CHECKED as DscpChecked, SOURCES as DscpSources } from './Dscp.logic'
import { LAST_CHECKED as Ipv6Checked, SOURCES as Ipv6Sources } from './Ipv6.logic'
import { LAST_CHECKED as PasswordPolicyChecked, SOURCES as PasswordPolicySources } from './PasswordPolicy.logic'
import { LAST_CHECKED as HttpReferenceChecked, SOURCES as HttpReferenceSources } from './HttpReference.data'
import { LAST_CHECKED as JwtChecked, SOURCES as JwtSources } from './Jwt.logic'
import { LAST_CHECKED as LdapChecked, SOURCES as LdapSources } from './Ldap.logic'
import { LAST_CHECKED as SemverChecked, SOURCES as SemverSources } from './Semver.logic'
import { LAST_CHECKED as CidrPlannerChecked, SOURCES as CidrPlannerSources } from './CidrPlanner.logic'
import { LAST_CHECKED as RouteSummaryChecked, SOURCES as RouteSummarySources } from './RouteSummary.logic'
import { LAST_CHECKED as CvssChecked, SOURCES as CvssSources } from './Cvss.logic'
import { LAST_CHECKED as CronGeneratorChecked, SOURCES as CronGeneratorSources } from './CronGenerator.logic'
import { LAST_CHECKED as HashChecked, SOURCES as HashSources } from './Hash.logic'
import { LAST_CHECKED as UuidUlidChecked, SOURCES as UuidUlidSources } from './UuidUlid.logic'
import { LAST_CHECKED as ChmodChecked, SOURCES as ChmodSources } from './Chmod.logic'
import { LAST_CHECKED as MtuMssChecked, SOURCES as MtuMssSources } from './MtuMss.logic'
import { LAST_CHECKED as DataSizeChecked, SOURCES as DataSizeSources } from './DataSize.logic'
import { LAST_CHECKED as TimestampChecked, SOURCES as TimestampSources } from './Timestamp.logic'
import { LAST_CHECKED as LogrotateChecked, SOURCES as LogrotateSources } from './Logrotate.logic'
import { LAST_CHECKED as FstabChecked, SOURCES as FstabSources } from './Fstab.logic'
import { LAST_CHECKED as SshConfigChecked, SOURCES as SshConfigSources } from './SshConfig.logic'
import { LAST_CHECKED as ReverseProxyChecked, SOURCES as ReverseProxySources } from './ReverseProxy.logic'
import { LAST_CHECKED as TlsConfigChecked, SOURCES as TlsConfigSources } from './TlsConfig.logic'
import { LAST_CHECKED as SecurityHeadersChecked, SOURCES as SecurityHeadersSources } from './SecurityHeaders.logic'
import { LAST_CHECKED as DockerfileChecked, SOURCES as DockerfileSources } from './Dockerfile.logic'
import { LAST_CHECKED as DockerComposeChecked, SOURCES as DockerComposeSources } from './DockerCompose.logic'
import { LAST_CHECKED as K8sYamlChecked, SOURCES as K8sYamlSources } from './K8sYaml.logic'
import { LAST_CHECKED as SudoersChecked, SOURCES as SudoersSources } from './Sudoers.logic'
import { LAST_CHECKED as SystemdChecked, SOURCES as SystemdSources } from './Systemd.logic'
import { LAST_CHECKED as ReverseDnsChecked, SOURCES as ReverseDnsSources } from './ReverseDns.logic'
import { LAST_CHECKED as LinuxAclChecked, SOURCES as LinuxAclSources } from './LinuxAcl.logic'

export type ToolSources = { lastChecked: string; sources: Source[] }

export const TOOL_SOURCES: Record<string, ToolSources> = {
  'logrotate-generator': { lastChecked: LogrotateChecked, sources: LogrotateSources },
  'fstab-mount-builder': { lastChecked: FstabChecked, sources: FstabSources },
  'ssh-config-builder': { lastChecked: SshConfigChecked, sources: SshConfigSources },
  'reverse-proxy-generator': { lastChecked: ReverseProxyChecked, sources: ReverseProxySources },
  'tls-config-generator': { lastChecked: TlsConfigChecked, sources: TlsConfigSources },
  'security-headers': { lastChecked: SecurityHeadersChecked, sources: SecurityHeadersSources },
  'dockerfile-generator': { lastChecked: DockerfileChecked, sources: DockerfileSources },
  'docker-compose-builder': { lastChecked: DockerComposeChecked, sources: DockerComposeSources },
  'kubernetes-yaml-generator': { lastChecked: K8sYamlChecked, sources: K8sYamlSources },
  'sudoers-builder': { lastChecked: SudoersChecked, sources: SudoersSources },
  'systemd-generator': { lastChecked: SystemdChecked, sources: SystemdSources },
  'reverse-dns-checker': { lastChecked: ReverseDnsChecked, sources: ReverseDnsSources },
  'linux-acl-builder': { lastChecked: LinuxAclChecked, sources: LinuxAclSources },
  'timestamp-converter': { lastChecked: TimestampChecked, sources: TimestampSources },
  'data-size-converter': { lastChecked: DataSizeChecked, sources: DataSizeSources },
  'mtu-mss-calculator': { lastChecked: MtuMssChecked, sources: MtuMssSources },
  'chmod-calculator': { lastChecked: ChmodChecked, sources: ChmodSources },
  'uuid-ulid-tool': { lastChecked: UuidUlidChecked, sources: UuidUlidSources },
  'hash-suite': { lastChecked: HashChecked, sources: HashSources },
  'cron-generator': { lastChecked: CronGeneratorChecked, sources: CronGeneratorSources },
  'cvss-calculator': { lastChecked: CvssChecked, sources: CvssSources },
  'route-summarisation-calculator': { lastChecked: RouteSummaryChecked, sources: RouteSummarySources },
  'cidr-planner': { lastChecked: CidrPlannerChecked, sources: CidrPlannerSources },
  'semver-range-tester': { lastChecked: SemverChecked, sources: SemverSources },
  'ldap-filter-builder': { lastChecked: LdapChecked, sources: LdapSources },
  'jwt-decoder': { lastChecked: JwtChecked, sources: JwtSources },
  'http-reference': { lastChecked: HttpReferenceChecked, sources: HttpReferenceSources },
  'password-policy-checker': { lastChecked: PasswordPolicyChecked, sources: PasswordPolicySources },
  'ipv6-planner': { lastChecked: Ipv6Checked, sources: Ipv6Sources },
  'dscp-qos-reference': { lastChecked: DscpChecked, sources: DscpSources },
  'eu-ai-act-classifier': { lastChecked: AiActChecked, sources: AiActSources },
  'ai-model-selector': { lastChecked: AiModelChecked, sources: AiModelSources },
  'ai-acceptable-use-policy': { lastChecked: AiPolicyChecked, sources: AiPolicySources },
  'ai-roi-calculator': { lastChecked: AiRoiChecked, sources: AiRoiSources },
  'ca-planner': { lastChecked: CaPlannerChecked, sources: CaPlannerSources },
  'cert-path-planner': { lastChecked: CertPathChecked, sources: CertPathSources },
  'cloud-naming': { lastChecked: CloudNamingChecked, sources: CloudNamingSources },
  'compliance-mapper': { lastChecked: ComplianceChecked, sources: ComplianceSources },
  'data-contract-generator': { lastChecked: DataContractChecked, sources: DataContractSources },
  'data-product-canvas': { lastChecked: DataProductChecked, sources: DataProductSources },
  'data-quality-rules': { lastChecked: DataQualityChecked, sources: DataQualitySources },
  'day-rate-salary-converter': { lastChecked: DayRateChecked, sources: DayRateSources },
  'domain-health-check': { lastChecked: DomainHealthChecked, sources: DomainHealthSources },
  'egress-estimator': { lastChecked: EgressChecked, sources: EgressSources },
  'email-auth-records': { lastChecked: EmailAuthChecked, sources: EmailAuthSources },
  'esphome-builder': { lastChecked: EsphomeChecked, sources: EsphomeSources },
  'file-format-comparer': { lastChecked: FileFormatChecked, sources: FileFormatSources },
  'home-assistant-yaml': { lastChecked: HomeAssistantChecked, sources: HomeAssistantSources },
  'homebridge-config': { lastChecked: HomebridgeChecked, sources: HomebridgeSources },
  'iot-battery-calculator': { lastChecked: IotBatteryChecked, sources: IotBatterySources },
  'iot-platform-cost': { lastChecked: IotCostChecked, sources: IotCostSources },
  'iot-protocol-selector': { lastChecked: IotProtocolChecked, sources: IotProtocolSources },
  'llm-cost': { lastChecked: LlmCostChecked, sources: LlmCostSources },
  'llm-vram-calculator': { lastChecked: LlmVramChecked, sources: LlmVramSources },
  'lorawan-airtime': { lastChecked: LoraAirtimeChecked, sources: LoraAirtimeSources },
  'm365-licences': { lastChecked: M365LicencesChecked, sources: M365LicencesSources },
  'mail-flow-troubleshooter': { lastChecked: MailFlowChecked, sources: MailFlowSources },
  'mcp-config-builder': { lastChecked: McpConfigChecked, sources: McpConfigSources },
  'observability-cost': { lastChecked: ObsCostChecked, sources: ObsCostSources },
  'powershell-builder': { lastChecked: PowerShellBuilderChecked, sources: PowerShellBuilderSources },
  'psti-readiness': { lastChecked: PstiChecked, sources: PstiSources },
  'query-cost-estimator': { lastChecked: QueryCostChecked, sources: QueryCostSources },
  'rag-planner': { lastChecked: RagPlannerChecked, sources: RagPlannerSources },
  'data-retention-planner': { lastChecked: RetentionChecked, sources: RetentionSources },
  'integration-retry-builder': { lastChecked: RetryChecked, sources: RetrySources },
  'synthetic-check-planner': { lastChecked: SyntheticChecked, sources: SyntheticSources },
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
