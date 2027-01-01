/**
 * Techies Help tools for AI agents (competitive improvements §5). One registry, used by:
 * - packages/mcp: the local MCP server (`npx @techieshelp.com/mcp`), which runs on the user's machine over stdio;
 * - the site: the /mcp page, and the "Use this from your AI assistant" line on each tool page.
 *
 * Every tool calls the same pure logic as the web tool (src/apps/*.logic.ts), so results match the site.
 * Rules: deterministic, no network calls, no storage, text in and text out. (The IT Calendar tools read the dates
 * bundled into the package at release; each answer gives that date.) Each result ends with a link
 * to the tool page. New tools: add an entry here, or list the tool in ./coverage.ts with a reason.
 */
import { z } from 'zod'
import * as Mailbox from '../apps/MailboxChooser.logic'
import * as Win11 from '../apps/Win11.logic'
import * as Hybrid from '../apps/HybridBenefit.logic'
import * as Rag from '../apps/RagPlanner.logic'
import * as AiRoi from '../apps/AiRoi.logic'
import * as IotCost from '../apps/IotCost.logic'
import * as IotProtocol from '../apps/IotProtocol.data'
import * as DataPattern from '../apps/DataPattern.data'
import * as Retention from '../apps/Retention.logic'
import * as DataQuality from '../apps/DataQuality.logic'
import * as ObsCost from '../apps/ObsCost.logic'
import * as DayRate from '../apps/DayRate.logic'
import * as AiAct from '../apps/AiAct.logic'
import * as Ndr from '../apps/MailFlow.ndr'
import * as McpConfig from '../apps/McpConfig.logic'
import * as Advisor from '../apps/kit/advisor'
import * as Naming from '../apps/CloudNaming.logic'
import * as Health from '../apps/HealthCheck.logic'
import * as Spot from '../apps/SpotSavings.logic'
import * as Partition from '../apps/Partition.logic'
import * as FileFormat from '../apps/FileFormat.logic'
import * as Mqtt from '../apps/MqttTopics.logic'
import * as K8sCost from '../apps/K8sCost.logic'
import * as Alert from '../apps/AlertRule.logic'
import * as Tags from '../apps/TagStrategy.logic'
import * as Budget from '../apps/BudgetAlerts.logic'
import * as Vpn from '../apps/VpnTunnel.logic'
import * as QueryCost from '../apps/QueryCost.logic'
import * as Synthetic from '../apps/Synthetic.logic'
import * as Retry from '../apps/Retry.logic'
import * as ToolSchema from '../apps/ToolSchema.logic'
import * as OtSeg from '../apps/OtSeg.logic'
import * as Cidr from '../apps/CidrPlanner.logic'
import * as Overlap from '../apps/OverlapChecker.logic'
import * as Routes from '../apps/RouteSummary.logic'
import * as Ipv6 from '../apps/Ipv6.logic'
import * as Mtu from '../apps/MtuMss.logic'
import * as Bandwidth from '../apps/Bandwidth.logic'
import * as Latency from '../apps/Latency.logic'
import * as Sla from '../apps/SlaCalculator.logic'
import * as Slo from '../apps/SloBudget.logic'
import * as Cron from '../apps/CronGenerator.logic'
import * as Chmod from '../apps/Chmod.logic'
import * as Cvss from '../apps/Cvss.logic'
import * as Regex from '../apps/Regex.logic'
import * as Jwt from '../apps/Jwt.logic'
import * as Hash from '../apps/Hash.logic'
import * as Time from '../apps/Timestamp.logic'
import * as Uuid from '../apps/UuidUlid.logic'
import * as EmailAuth from '../apps/EmailAuth.logic'
import * as Dns from '../apps/DnsRecords.logic'
import * as DataSize from '../apps/DataSize.logic'
import * as Semver from '../apps/Semver.logic'
import * as Http from '../apps/HttpReference.logic'
import * as WinErr from '../apps/WinErrors.logic'
import * as Dscp from '../apps/Dscp.logic'
import * as Raid from '../apps/Raid.logic'
import * as Ports from '../apps/Ports.logic'
import * as Events from '../apps/EventIds.logic'
import * as Iops from '../apps/StorageIops.logic'
import * as Power from '../apps/PowerCooling.logic'
import * as PwPolicy from '../apps/PasswordPolicy.logic'
import * as Ioc from '../apps/IocExtractor.logic'
import * as GitIgnore from '../apps/Gitignore.logic'
import { TEMPLATES as GITIGNORE_TEMPLATES } from '../apps/Gitignore.data'
import * as Sanitizer from '../apps/LogSanitizer.logic'
import * as Secrets from '../apps/SecretsScanner.logic'
import * as DocText from '../docstudio/text'
import { RULES } from '../docstudio/rules'
import { dateEvidence, standardise } from '../docstudio/sheet/standardise'
import { studioById } from '../studio/platform/studios'
import * as Diff from '../apps/Diff.logic'
import * as Sql from '../apps/SqlFormat.logic'
import * as AdrDoc from '../apps/AdrGenerator.logic'
import * as Raci from '../apps/Raci.logic'
import * as Decision from '../apps/DecisionMatrix.logic'
import * as RaidLog from '../apps/RaidLog.logic'
import * as Comms from '../apps/IncidentComms.logic'
import * as Postmortem from '../apps/Postmortem.logic'
import * as ChangeRisk from '../apps/ChangeRisk.logic'
import * as Priority from '../apps/IncidentPriority.logic'
import * as Waves from '../apps/MigrationWaves.logic'
import * as Capture from '../apps/PacketFilter.logic'
import * as SchemaConv from '../apps/SchemaConvert.logic'
import * as Rota from '../apps/Rota.logic'
import * as BizCase from '../apps/BusinessCase.logic'
import * as LogQuery from '../apps/LogQuery.logic'
import * as Ldap from '../apps/Ldap.logic'
import * as Compose from '../apps/DockerCompose.logic'
import * as DockerfileGen from '../apps/Dockerfile.logic'
import * as K8s from '../apps/K8sYaml.logic'
import * as SystemdGen from '../apps/Systemd.logic'
import * as Ssh from '../apps/SshConfig.logic'
import * as SudoersGen from '../apps/Sudoers.logic'
import * as FstabGen from '../apps/Fstab.logic'
import * as LogrotateGen from '../apps/Logrotate.logic'
import * as Proxy from '../apps/ReverseProxy.logic'
import * as Tls from '../apps/TlsConfig.logic'
import * as Cicd from '../apps/Cicd.logic'
import * as AnsibleGen from '../apps/Ansible.logic'
import * as Iac from '../apps/IacSnippets.logic'
import * as Esphome from '../apps/Esphome.logic'
import * as HaPaste from '../apps/HomeAssistant.paste.logic'
import * as PsBash from '../apps/PsBash.data'
import * as Jq from '../apps/Jq.logic'
import * as Homebridge from '../apps/Homebridge.logic'
import * as Headers from '../apps/HeaderAnalyzer.logic'
import * as Cert from '../apps/CertToolkit.logic'
import * as SecHeaders from '../apps/SecurityHeaders.logic'
import * as Fw from '../apps/Firewall.logic'
import * as EntraRoles from '../apps/EntraRoles.data'
import * as GraphPerms from '../apps/GraphPerms.data'
import * as Acl from '../apps/LinuxAcl.logic'
import * as PsAdmin from '../apps/PowerShellBuilder.logic'
import * as Copy from '../apps/CopyCommandBuilder.logic'
import * as Rightsize from '../apps/Rightsize.logic'
import * as Reservation from '../apps/Reservation.logic'
import * as VmwareExit from '../apps/VmwareExit.logic'
import * as Tco from '../apps/TcoCalc.logic'
import * as Shutdown from '../apps/ShutdownSavings.logic'
import * as Tiering from '../apps/StorageTiering.logic'
import * as BackupCalc from '../apps/Backup.logic'
import * as EgressCalc from '../apps/Egress.logic'
import * as LlmCost from '../apps/LlmCost.logic'
import * as LlmVram from '../apps/LlmVram.logic'
import * as Tokens from '../apps/TokenCounter.logic'
import * as VmSizes from '../apps/VmSizes.logic'
import * as VmSizeData from '../apps/VmSizes.data'
import * as Ups from '../apps/Ups.logic'
import * as Battery from '../apps/IotBattery.logic'
import * as Lora from '../apps/LoraAirtime.logic'
import * as Rf from '../apps/RfLink.logic'
import * as IotData from '../apps/IotData.logic'
import * as Modbus from '../apps/Modbus.logic'
import * as Fibre from '../apps/LinkBudget.logic'
import * as Capacity from '../apps/CapacityPlanner.logic'
import * as Toil from '../apps/Toil.logic'
import * as UnitCost from '../apps/UnitEconomics.logic'
import * as SlaOla from '../apps/SlaOla.logic'
import * as DataContract from '../apps/DataContract.logic'
import * as HaDr from '../apps/HaDrPlanner.logic'
import * as Wifi from '../apps/WifiPlanner.logic'
import * as TeamsPol from '../apps/TeamsPolicy.logic'
import { SETTINGS as TEAMS_SETTINGS } from '../apps/TeamsPolicy.data'
import * as IntuneComp from '../apps/IntuneCompliance.logic'
import * as M365Gov from '../apps/M365Governance.logic'
import * as Nfr from '../apps/Nfr.logic'
import * as Hld from '../apps/Hld.logic'
import * as Dpia from '../apps/Dpia.logic'
import * as Jml from '../apps/Jml.logic'
import * as Purview from '../apps/Purview.logic'
import * as AgentDocs from '../apps/AgentInstructions.logic'
import * as AiUse from '../apps/AiPolicy.logic'
import * as DataProduct from '../apps/DataProduct.logic'
import * as Kb from '../apps/KbArticle.logic'
import * as Psti from '../apps/Psti.logic'
import * as Golden from '../apps/GoldenSignals.logic'
import * as AiVendor from '../apps/AiVendor.logic'
import * as VendorSaq from '../apps/VendorSaq.logic'
import { pluginChecks as homebridgePluginChecks } from '../apps/Homebridge.plugins'
import { calendarData } from '../itcal/data'
import importedCalendar from '../itcal/data/endoflife.json'
import * as ItCal from '../itcal/mcp'
import { CATEGORIES } from '../itcal/model'

export const SITE = 'https://techieshelp.com'

const today = () => new Date().toISOString().slice(0, 10)
let calendarCache: { day: string; data: ReturnType<typeof calendarData> } | undefined
/** The calendar for today, built once a day; "as of" is when the bundled dates were imported, not now. */
const itcal = () => {
  if (calendarCache?.day !== today()) calendarCache = { day: today(), data: calendarData() }
  return { ...calendarCache.data, generatedAt: (importedCalendar as { importedAt: string }).importedAt }
}

export type McpTool = {
  /** snake_case, unique: what the agent calls. */
  name: string
  /** The site tool's slug: /apps/<slug>. */
  slug: string
  title: string
  /** For the agent: what it does, when to use it, what it returns. */
  description: string
  input: z.ZodRawShape
  run: (args: Record<string, unknown>) => string | Promise<string>
}

const lines = (...xs: (string | false | null | undefined)[]) => xs.filter((x): x is string => typeof x === 'string').join('\n')
const n = (v: number, d = 2) => (Number.isInteger(v) ? v.toLocaleString('en-GB') : v.toLocaleString('en-GB', { maximumFractionDigits: d }))
const fail = (msg: string) => `Error: ${msg}`

/** Shared input pieces for the document builders (batch 4). */
const isoDay = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'use YYYY-MM-DD').default('')
const isoMinute = z.string().regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/, 'use YYYY-MM-DDTHH:MM').default('')
const textList = (what: string) => z.array(z.string()).default([]).describe(what)
const notes = (title: string, xs: string[]) => (xs.length ? `\n${title}\n${xs.map((x) => `- ${x}`).join('\n')}` : '')
const steps = (xs: string[]) => xs.map((x, i) => `${i + 1}. ${x}`).join('\n')
/** The same details for each of P1 to P4. */
const slaPriorities = <T extends z.ZodTypeAny>(t: T) => z.object({ P1: t, P2: t, P3: t, P4: t })
/** One of a change-risk question's own answers, chosen by its wording. */
const riskAnswer = (key: string) => {
  const q = ChangeRisk.QUESTIONS.find((x) => x.key === key)!
  return z.enum(q.options.map((o) => o.label) as [string, ...string[]]).describe(q.label)
}
const riskIndex = (key: string, label: string) => ChangeRisk.QUESTIONS.find((x) => x.key === key)!.options.findIndex((o) => o.label === label)

/** One end of a VPN, and the Diffie-Hellman groups on offer (batch 6). Names go into configuration, so they stay simple. */
const vpnDh = z.union([z.literal(14), z.literal(19), z.literal(20), z.literal(21), z.literal(24)])
const vpnSide = z.object({ name: z.string().regex(/^[A-Za-z][\w-]{0,30}$/, 'letters, digits, hyphens and underscores'), platform: z.enum(Object.keys(Vpn.PLATFORMS) as [Vpn.Platform, ...Vpn.Platform[]]), publicIp: z.string(), networks: z.array(z.string()).min(1).max(20).describe('Networks behind this end, for example 10.10.0.0/16') })
/** A parameter of an AI tool being defined (batch 6). */
const aiParam = z.object({ name: z.string().min(1), type: z.enum(['string', 'integer', 'number', 'boolean']).default('string'), description: z.string().default(''), required: z.boolean().default(true), allowed: z.array(z.string()).default([]), min: z.number().optional().describe('Smallest number, or shortest length'), max: z.number().optional(), pattern: z.string().default(''), format: z.enum(['email', 'date', 'date-time', 'uri']).optional() })

/** One optional answer per question of a "choose the best option" tool, and its ranked result (batch 7). */
const camel = (id: string) => id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())
const advisorInput = (qs: Advisor.Question[]) => Object.fromEntries(qs.map((q) => {
  const one = z.enum(q.choices.map((c) => c.v) as [string, ...string[]])
  const text = `${q.text} ${q.choices.map((c) => `${c.v} = ${c.label}`).join('; ')}`
  return [camel(q.id), q.multi ? z.array(one).default([]).describe(text) : one.optional().describe(text)]
}))
function advise(qs: Advisor.Question[], cs: Advisor.Candidate[], a: Record<string, unknown>): string {
  const answers: Advisor.Answers = Object.fromEntries(qs.map((q) => { const v = a[camel(q.id)]; return [q.id, Array.isArray(v) ? v as string[] : typeof v === 'string' ? [v] : []] }))
  if (!Advisor.answeredCount(qs, answers)) return fail(`answer at least one question: ${qs.map((q) => camel(q.id)).join(', ')}`)
  const all = Advisor.rank(cs, qs, answers)
  const fit = all.filter((r) => !r.excluded), out = all.filter((r) => r.excluded)
  if (!fit.length) return 'Every option is ruled out by these answers. Relax one of them.'
  const skipped = qs.filter((q) => !answers[q.id].length)
  return lines(...fit.slice(0, 3).map((r, i) => lines(`${i + 1}. ${r.candidate.name} (score ${r.score})`, `   ${r.candidate.summary}`, r.reasons.length > 0 && `   For: ${r.reasons.join('; ')}`, r.against.length > 0 && `   Against: ${r.against.join('; ')}`, r.candidate.watch?.length ? `   Watch for: ${r.candidate.watch.join('; ')}` : null)),
    out.length > 0 && `\nRuled out: ${out.map((r) => `${r.candidate.name}${r.against.length ? ` (${r.against.join('; ')})` : ''}`).join(', ')}`,
    skipped.length > 0 && `Not answered, so not counted: ${skipped.map((q) => camel(q.id)).join(', ')}`)
}
/** A yes/no list from a tool's own keys and labels, for example the AI Act's Annex III areas. */
const keyList = (xs: readonly { key: string; label: string }[], what: string) => z.array(z.enum(xs.map((x) => x.key) as [string, ...string[]])).default([]).describe(`${what}: ${xs.map((x) => `${x.key} = ${x.label}`).join('; ')}`)

function tool<S extends z.ZodRawShape>(t: { name: string; slug: string; title: string; description: string; input: S; run: (a: z.infer<z.ZodObject<S>>) => string | Promise<string> }): McpTool {
  return t as unknown as McpTool
}

/**
 * An input shape built from a tool's own defaults (the generator batches): every field optional and typed like its
 * default, choice fields limited to their values. Unset fields keep the web tool's example values.
 */
function optionsFrom(defaults: Record<string, unknown>, choices: Record<string, readonly string[]> = {}, notes: Record<string, string> = {}): Record<string, z.ZodTypeAny> {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const [k, v] of Object.entries(defaults)) {
    let f: z.ZodTypeAny
    if (choices[k]) f = z.enum(choices[k] as [string, ...string[]])
    else if (typeof v === 'number') f = z.number()
    else if (typeof v === 'boolean') f = z.boolean()
    else if (typeof v === 'string') f = z.string().max(10_000)
    else continue
    shape[k] = (notes[k] ? f.describe(notes[k]) : f).optional()
  }
  return shape
}
const merged = <T,>(defaults: T, args: Record<string, unknown>): T => ({ ...defaults, ...Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined)) }) as T
/** Issues from any of the tools' check functions, as plain lines (blocking ones first). */
function issueLines(list: { level?: string; msg?: string; text?: string; field?: unknown }[]): string[] {
  if (!list.length) return []
  return ['Checks:', ...[...list].sort((a, b) => Number(b.level === 'error') - Number(a.level === 'error')).map((x) => `- ${(x.level ?? 'warn').toUpperCase()}: ${x.msg ?? x.text ?? ''}${x.field ? ` (${String(x.field)})` : ''}`)]
}
const hasErrors = (list: { level?: string }[]) => list.some((x) => x.level === 'error')

/** Money and number formats for the sizing and cost tools (batch 3). */
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const num = (n: number, dp = 0) => n.toLocaleString('en-GB', { maximumFractionDigits: dp, minimumFractionDigits: 0 })

const STOP = new Set(['a', 'an', 'the', 'to', 'of', 'for', 'and', 'or', 'in', 'on', 'my', 'all', 'how', 'do', 'i', 'can', 'with'])
/**
 * The site's own search first; if an agent's phrasing finds nothing ("reset passwords"), retry word by word with
 * plurals trimmed and keep the items that match the most words.
 */
function searchLoose<T>(q: string, exact: (q: string) => T[], text: (t: T) => string, all: T[]): T[] {
  const hits = exact(q)
  if (hits.length) return hits
  const words = q.toLowerCase().split(/[^a-z0-9.\/-]+/).filter((w) => w && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(es|s)$/, '') : w))
  if (!words.length) return []
  const scored = all.map((t) => { const x = text(t).toLowerCase(); return { t, n: words.filter((w) => x.includes(w)).length } }).filter((x) => x.n > 0)
  const best = Math.max(0, ...scored.map((x) => x.n))
  return scored.filter((x) => x.n === best).map((x) => x.t)
}

/** The time now on another zone's clock, as a Date whose local fields read that time. Labels that aren't zones use this computer's clock. */
export function clockIn(zone: string, now = new Date()): Date {
  if (!/^(UTC|GMT)$|\//.test(zone)) return now
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, Number(x.value)]))
    return new Date(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!)
  } catch { return now }
}

export const MCP_TOOLS: McpTool[] = [
  /* ---------------------------------------------------------------- Networking */
  tool({
    name: 'subnet_info',
    slug: 'cidr-subnet-planner',
    title: 'IPv4 subnet calculator',
    description: 'Details of an IPv4 CIDR block: network and broadcast addresses, mask, wildcard, usable range, host count and address type (private, CGNAT, public…).',
    input: { cidr: z.string().describe('An IPv4 CIDR, e.g. 10.20.0.0/16 or 192.168.1.77/26') },
    run: ({ cidr }) => {
      const c = Cidr.parseCidr(cidr)
      if (typeof c === 'string') return fail(c)
      const i = Cidr.subnetInfo(c) as Record<string, unknown>
      return Object.entries(i).map(([k, v]) => `${k}: ${typeof v === 'number' && /base|first|last|broadcast|mask|wildcard/i.test(k) ? Cidr.intToIp(v) : String(v)}`).join('\n')
    },
  }),
  tool({
    name: 'plan_subnets',
    slug: 'cidr-subnet-planner',
    title: 'Subnet planner (Azure, AWS or on-premises)',
    description: 'Packs named subnets, each needing a number of hosts, into an address space with no overlaps, allowing for the addresses Azure (5) and AWS (5) reserve per subnet. Returns a table and Terraform.',
    input: {
      addressSpace: z.string().describe('e.g. 10.20.0.0/16'),
      platform: z.enum(['azure', 'aws', 'generic']).default('azure'),
      subnets: z.array(z.object({ name: z.string(), hosts: z.number().int().positive() })).min(1).max(256),
    },
    run: ({ addressSpace, platform, subnets }) => {
      const c = Cidr.parseCidr(addressSpace)
      if (typeof c === 'string') return fail(c)
      const { allocs, used } = Cidr.plan(c.base, c.prefix, subnets.map((s, i) => ({ id: i, name: s.name, hosts: s.hosts })), platform)
      return lines(
        `Address space ${addressSpace}: ${n((used / Cidr.size(c.prefix)) * 100, 1)}% allocated.`,
        '',
        Cidr.toCsv(allocs, platform),
        '',
        Cidr.toTerraform(allocs, platform),
      )
    },
  }),
  tool({
    name: 'check_address_overlaps',
    slug: 'address-overlap-checker',
    title: 'VNet / VPC address overlap checker',
    description: 'Finds overlapping IPv4 ranges (VNets, VPCs, on-premises sites, VPN peers) and suggests a free block. One range per line, optionally "name cidr".',
    input: { ranges: z.string().describe('One per line, e.g. "hub 10.0.0.0/16"'), suggestPrefix: z.number().int().min(8).max(30).optional().describe('Suggest a free block of this size, e.g. 24') },
    run: ({ ranges, suggestPrefix }) => {
      const { ranges: rs, errors } = Overlap.parseRanges(ranges)
      const conflicts = Overlap.findConflicts(rs)
      const free = suggestPrefix ? Overlap.suggestFree(rs, suggestPrefix) : null
      return lines(
        ...errors.map((e) => `Line ${e.line} ignored: ${e.error}`),
        conflicts.length ? `${conflicts.length} overlap${conflicts.length === 1 ? '' : 's'}:` : 'No overlaps.',
        ...conflicts.map((c) => `- ${c.a.name || c.a.cidr} (${c.a.cidr}) ${c.kind === 'identical' ? 'is identical to' : c.kind === 'contains' ? 'contains' : 'is inside'} ${c.b.name || c.b.cidr} (${c.b.cidr})`),
        free && `Free /${suggestPrefix}: ${free}`,
      )
    },
  }),
  tool({
    name: 'summarise_routes',
    slug: 'route-summarisation-calculator',
    title: 'Route summarisation calculator',
    description: 'Summarises a list of IPv4 networks into the fewest exact CIDRs, the single covering supernet (with how many extra addresses it includes), and which inputs are redundant.',
    input: { networks: z.string().describe('IPv4 CIDRs, one per line or comma-separated') },
    run: ({ networks }) => {
      const p = Routes.parse(networks.replace(/,/g, '\n'))
      const exact = Routes.summarise(p.nets)
      const sup = Routes.supernet(p.nets)
      return lines(
        ...p.errors.map((e) => `Line ${e.line} ignored: ${e.msg}`),
        `Exact summary (${exact.length}): ${exact.map((x) => Routes.cidr(x.start, x.prefix)).join(', ') || 'none'}`,
        sup && `Single supernet: ${Routes.cidr(sup.start, sup.prefix)} (covers ${n(sup.covered)} input addresses plus ${n(sup.extra)} extra)`,
        Routes.redundant(p.nets).length ? `Redundant inputs: ${Routes.redundant(p.nets).join(', ')}` : 'No redundant inputs.',
      )
    },
  }),
  tool({
    name: 'ipv6_address_info',
    slug: 'ipv6-planner',
    title: 'IPv6 address and prefix tool',
    description: 'Compresses, expands and classifies an IPv6 address, or for a prefix (e.g. 2001:db8::/48) works out nibble-aligned site and /64 sizes for a number of sites and VLANs.',
    input: { address: z.string().describe('An IPv6 address or prefix'), sites: z.number().int().positive().optional(), vlansPerSite: z.number().int().positive().optional() },
    run: ({ address, sites, vlansPerSite }) => {
      if (address.includes('/')) {
        const p = Ipv6.parsePrefix(address)
        if ('error' in p) return fail(p.error)
        const pl = Ipv6.plan(p, sites ?? 1, vlansPerSite ?? 1)
        return lines(
          `Prefix: ${Ipv6.fmtPrefix(p)} (${Ipv6.expandIpv6(p.addr)})`,
          `Type: ${Ipv6.addressType(p.addr)}`,
          pl.error ? fail(pl.error) : `Plan for ${pl.sites} site(s), ${pl.vlansPerSite} VLAN(s) each: one /${pl.siteLen} per site (room for ${pl.maxSites.toString()}), /${pl.vlanLen} per VLAN (room for ${pl.maxVlans.toString()} per site).`,
        )
      }
      const v = Ipv6.parseIpv6(address)
      if (v === null) return fail('not a valid IPv6 address')
      return lines(`Compressed: ${Ipv6.formatIpv6(v)}`, `Expanded: ${Ipv6.expandIpv6(v)}`, `Type: ${Ipv6.addressType(v)}`)
    },
  }),
  tool({
    name: 'mtu_mss',
    slug: 'mtu-mss-calculator',
    title: 'MTU and MSS calculator',
    description: `Works out the effective MTU, the TCP MSS to clamp to (IPv4 and IPv6) and the largest unfragmented ping, given a base MTU and the encapsulations on the path. Layer ids: ${Mtu.LAYERS.map((l) => l.id).join(', ')}.`,
    input: { baseMtu: z.number().int().min(576).max(9216).default(1500), layers: z.array(z.string()).default([]).describe('Encapsulation layer ids, in any order'), tcpOptions: z.boolean().default(false).describe('Allow 12 bytes for TCP timestamps') },
    run: ({ baseMtu, layers, tcpOptions }) => {
      const unknown = layers.filter((l) => !Mtu.LAYERS.some((x) => x.id === l))
      if (unknown.length) return fail(`unknown layer id: ${unknown.join(', ')}`)
      const r = Mtu.calculate(baseMtu, layers, tcpOptions)
      return lines(`Overhead: ${r.overhead} bytes`, `Effective MTU: ${r.mtu}`, `MSS: IPv4 ${r.mss4}, IPv6 ${r.mss6}`, `Largest unfragmented ping payload: IPv4 ${r.ping4}, IPv6 ${r.ping6}`, ...r.warnings.map((w) => `Warning: ${w}`), '', Mtu.commands(r))
    },
  }),
  tool({
    name: 'transfer_time',
    slug: 'bandwidth-calculator',
    title: 'Bandwidth and transfer time calculator',
    description: 'Give any two of data size, link speed and time; get the third, allowing for protocol overhead and link sharing. Size units: MB, GB, TB, PB, MiB, GiB, TiB, PiB. Speed units: Mbit/s, Gbit/s, MB/s, GB/s.',
    input: {
      solve: z.enum(['time', 'speed', 'size']),
      size: z.number().nonnegative().default(0),
      sizeUnit: z.enum(Object.keys(Bandwidth.SIZE_UNITS) as [string, ...string[]]).default('GB'),
      speed: z.number().nonnegative().default(0),
      speedUnit: z.enum(Object.keys(Bandwidth.SPEED_UNITS) as [string, ...string[]]).default('Mbit/s'),
      hours: z.number().nonnegative().default(0),
      overheadPct: z.number().min(0).max(90).default(10),
      utilisationPct: z.number().min(1).max(100).default(100),
    },
    run: (a) => {
      const o = Bandwidth.solve({ solve: a.solve, size: a.size, sizeUnit: a.sizeUnit, speed: a.speed, speedUnit: a.speedUnit, hours: a.hours, overhead: a.overheadPct, utilisation: a.utilisationPct })
      if (o.error) return fail(o.error)
      return lines(`Time: ${Bandwidth.formatDuration(o.seconds)}`, `Link speed: ${Bandwidth.formatBps(o.bitsPerSecond)}`, `Data: ${Bandwidth.formatBytes(o.bytes)}`, `Goodput: ${Bandwidth.formatBps(o.goodputBps)}`)
    },
  }),
  tool({
    name: 'tcp_throughput',
    slug: 'latency-throughput-calculator',
    title: 'Latency and TCP throughput calculator',
    description: 'Estimates single-stream TCP throughput from distance or measured RTT, link speed, receive window and packet loss (Mathis), with the bandwidth-delay product and the bottleneck.',
    input: {
      rttMs: z.number().positive().optional().describe('Measured round-trip time; or give distanceKm'),
      distanceKm: z.number().positive().optional(),
      linkMbps: z.number().positive().default(1000),
      windowKB: z.number().positive().default(64),
      lossPct: z.number().min(0).max(50).default(0.01),
      transferGB: z.number().positive().default(10),
    },
    run: (a) => {
      if (!a.rttMs && !a.distanceKm) return fail('give rttMs or distanceKm')
      const i = { ...Latency.DEFAULTS, rttMode: a.rttMs ? ('measured' as const) : ('distance' as const), rttMs: a.rttMs ?? 0, distanceKm: a.distanceKm ?? 0, linkMbps: a.linkMbps, windowKB: a.windowKB, lossPct: a.lossPct, transferGB: a.transferGB }
      const r = Latency.calc(i)
      return lines(
        `RTT: ${n(r.rtt, 1)} ms`,
        `Bandwidth-delay product: ${n(r.bdp / 1024, 0)} KB (window needed to fill the link)`,
        `Single-stream limit: ${Latency.mbps(r.perStream)} (limited by ${r.limitedBy}; window limit ${Latency.mbps(r.win)}, loss limit ${Latency.mbps(r.loss)})`,
        `Streams needed to fill the link: ${r.streams}`,
        `${a.transferGB} GB takes ${Latency.duration(r.singleStreamSeconds)} on one stream, ${Latency.duration(r.fullLinkSeconds)} at full link speed`,
      )
    },
  }),
  tool({
    name: 'dscp_lookup',
    slug: 'dscp-qos-reference',
    title: 'DSCP and QoS converter',
    description: 'Converts between DSCP values, PHB names (EF, AF41, CS3…), ToS bytes and IP precedence, with what each class is used for.',
    input: { value: z.string().describe('e.g. "46", "EF", "AF41", "cs3", "tos 184", "0xb8"') },
    run: ({ value }) => {
      const c = Dscp.parseAny(value)
      if ('error' in c) return fail(c.error)
      return lines(`DSCP ${c.dscp} (binary ${c.bin}, ${c.hex})`, `ToS byte: ${c.tos} (${c.tosHex}), IP precedence ${c.precedence}`, c.phb && `PHB: ${c.phb.name} (${c.phb.cls}): ${c.phb.use}`, c.ecnNote)
    },
  }),
  tool({
    name: 'port_lookup',
    slug: 'port-lookup',
    title: 'TCP and UDP port lookup',
    description: 'Looks up a port number, range or keyword (e.g. 3389, "kerberos", "sql") and returns the services that use it, the protocol and whether it is encrypted.',
    input: { query: z.string() },
    run: ({ query }) => {
      const r = Ports.search(query).slice(0, 25)
      if (!r.length) return `No ports match "${query}".`
      return r.map((p) => `${Ports.portLabel(p)}/${p.proto}: ${p.service}. ${p.desc} (encrypted: ${p.enc})${p.note ? ` Note: ${p.note}` : ''}`).join('\n')
    },
  }),
  tool({
    name: 'build_dns_zone',
    slug: 'dns-record-generator',
    title: 'DNS record and zone file generator',
    description: 'Checks a set of DNS records for mistakes (CNAME at the apex, CNAME clashes, bad values) and writes a BIND zone file, Azure CLI and Windows DNS PowerShell for them.',
    input: {
      domain: z.string(),
      records: z.array(z.object({ type: z.enum(['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV', 'CAA', 'NS', 'PTR']), name: z.string().describe('@ for the apex'), value: z.string(), ttl: z.number().int().positive().default(3600), priority: z.number().int().optional(), weight: z.number().int().optional(), port: z.number().int().optional() })).min(1).max(200),
    },
    run: ({ domain, records }) => {
      const recs = records as Dns.Rec[]
      const issues = Dns.check(domain, recs)
      return lines(
        issues.length ? issues.map((i) => `${i.level}: ${i.index !== undefined ? `record ${i.index + 1}: ` : ''}${i.msg}`).join('\n') : 'No problems found.',
        '',
        '; Zone file',
        Dns.zoneFile(domain, recs),
        '# Azure CLI',
        Dns.azureCli(domain, recs),
        '# Windows DNS (PowerShell)',
        Dns.windowsDns(domain, recs),
      )
    },
  }),
  tool({
    name: 'check_spf',
    slug: 'email-auth-record-generator',
    title: 'SPF record checker',
    description: 'Checks an SPF record you provide (text only, nothing is looked up): explains each mechanism, counts DNS lookups against the limit of 10, and lists problems such as +all.',
    input: { record: z.string().describe('e.g. "v=spf1 include:spf.protection.outlook.com -all"') },
    run: ({ record }) => {
      const c = EmailAuth.checkSpf(record)
      return lines(`${c.ok ? 'Valid' : 'Problems found'}; DNS lookups: ${c.lookups}/10`, ...c.mechanisms.map((m) => `- ${m.term}: ${m.note}`), ...c.problems.map((p) => `Problem: ${p}`))
    },
  }),
  tool({
    name: 'build_dmarc',
    slug: 'email-auth-record-generator',
    title: 'DMARC record generator',
    description: 'Builds a DMARC TXT record for a domain from the policy, reporting addresses and alignment settings, with warnings.',
    input: {
      domain: z.string(),
      policy: z.enum(['none', 'quarantine', 'reject']).default('none'),
      subdomainPolicy: z.enum(['', 'none', 'quarantine', 'reject']).default(''),
      pct: z.number().int().min(1).max(100).default(100),
      rua: z.string().default('').describe('Aggregate report address(es), comma-separated'),
      ruf: z.string().default(''),
      adkim: z.enum(['r', 's']).default('r'),
      aspf: z.enum(['r', 's']).default('r'),
    },
    run: (a) => {
      const b = EmailAuth.buildDmarc(a.domain, { p: a.policy, sp: a.subdomainPolicy, pct: a.pct, rua: a.rua, ruf: a.ruf, adkim: a.adkim, aspf: a.aspf, fo: '0' })
      return lines(`Host: ${b.host}`, `Type: ${b.type}`, `Value: ${b.value}`, ...b.warnings.map((w) => `Warning: ${w}`))
    },
  }),

  /* ---------------------------------------------------------------- Reliability and capacity */
  tool({
    name: 'sla_downtime',
    slug: 'sla-downtime-calculator',
    title: 'SLA and downtime calculator',
    description: 'Allowed downtime per day, week, month and year for an availability percentage, and the composite availability of components in series (with redundant copies).',
    input: {
      availability: z.string().optional().describe('e.g. "99.95" or "99.95%"'),
      components: z.array(z.object({ name: z.string(), sla: z.number().min(0).max(100), copies: z.number().int().min(1).default(1) })).optional().describe('Components a request depends on, in series'),
    },
    run: ({ availability, components }) => {
      const out: string[] = []
      if (availability) {
        const p = Sla.parsePercent(availability)
        if (typeof p === 'string') return fail(p)
        out.push(`${Sla.fmtPct(p)} allows:`, ...Sla.allowedDowntime(p).map((d) => `- ${d.label}: ${Sla.formatDuration(d.downtime)}`))
      }
      if (components?.length) {
        const c = Sla.composite(components)
        out.push(`Composite availability of ${components.length} component(s): ${Sla.fmtPct(c)}`, ...Sla.allowedDowntime(c).filter((d) => /month|year/i.test(d.label)).map((d) => `- downtime ${d.label.toLowerCase()}: ${Sla.formatDuration(d.downtime)}`))
      }
      return out.length ? out.join('\n') : fail('give availability or components')
    },
  }),
  tool({
    name: 'slo_error_budget',
    slug: 'slo-error-budget',
    title: 'SLO and error budget calculator',
    description: 'Error budget for an SLO over a window, how much has been used, the projected burn and a verdict, plus the burn rate for a current error rate.',
    input: { slo: z.number().min(50).max(99.9999), windowDays: z.number().int().min(1).max(365).default(30), requests: z.number().int().positive(), badSoFar: z.number().int().min(0).default(0), elapsedDays: z.number().min(0).default(0), errorRatePct: z.number().min(0).max(100).default(0) },
    run: (a) => {
      const i = { ...Slo.DEFAULTS, slo: a.slo, window: a.windowDays, requests: a.requests, badSoFar: a.badSoFar, elapsedDays: a.elapsedDays, errorRate: a.errorRatePct }
      const b = Slo.budget(i)
      const s = Slo.status(i)
      const burn = Slo.burnRate(a.errorRatePct, a.slo)
      return lines(
        `Budget: ${n(b.requests)} failed requests or ${Slo.fmtMinutes(b.minutes)} of downtime over ${a.windowDays} days`,
        `Used so far: ${n(s.usedPct, 1)}% (expected by now: ${n(s.expectedPct, 1)}%), projected ${n(s.projectedPct, 1)}% by the end of the window`,
        s.exhaustDays !== null ? `At this pace the budget runs out in ${n(s.exhaustDays, 1)} days` : 'The budget won’t run out at this pace',
        `Verdict: ${s.verdict}`,
        a.errorRatePct > 0 && `Current burn rate: ${n(burn, 1)}× (budget gone in ${Number.isFinite(Slo.hoursToExhaust(burn, a.windowDays)) ? `${n(Slo.hoursToExhaust(burn, a.windowDays), 1)} hours` : 'never'})`,
      )
    },
  }),
  tool({
    name: 'raid_capacity',
    slug: 'raid-calculator',
    title: 'RAID capacity calculator',
    description: `Usable capacity, efficiency, fault tolerance and relative read/write performance for a RAID or ZFS layout. Levels: ${Raid.LEVELS.map((l) => l.key).join(', ')}.`,
    input: { level: z.enum(Raid.LEVELS.map((l) => l.key) as [Raid.Level, ...Raid.Level[]]), drives: z.number().int().min(1).max(512), driveTB: z.number().positive(), groups: z.number().int().min(2).default(2).describe('Span groups, for RAID 50/60') },
    run: ({ level, drives, driveTB, groups }) => {
      const r = Raid.calc(level, drives, driveTB, groups)
      if (r.error) return fail(r.error)
      return lines(`Usable: ${n(r.usableTB)} TB (${n(r.usableTiB)} TiB), ${n(r.efficiency * 100, 0)}% efficient`, `Survives: ${r.tolerance}`, `Compared with one drive: large reads about ${n(r.read, 1)}×, small random writes about ${n(r.write, 1)}×`)
    },
  }),

  /* ---------------------------------------------------------------- IT Calendar (bundled dates, no network) */
  tool({
    name: 'it_upcoming_deadlines',
    slug: 'it-deadline-calendar',
    title: 'IT deadlines coming up',
    description: `Upcoming end-of-support, end-of-life, extended-support, release and change dates for IT products (Windows, Windows Server, SQL Server, Exchange, VMware, Linux distributions, databases, runtimes, network gear and more), plus recurring dates such as Patch Tuesday. Filter by product (name, optionally with a version, e.g. "Windows Server 2016"), category (${Object.keys(CATEGORIES).filter((c) => c !== 'own').join(', ')}) and a window in days. Each date has its certainty and source. Uses the dates bundled with this package; the answer says how current they are.`,
    input: {
      product: z.string().optional().describe('A product, e.g. "SQL Server", "Ubuntu 22.04", "ESXi"'),
      category: z.string().optional().describe('A category id or name'),
      within_days: z.number().int().min(1).max(3660).default(90).describe('How far ahead to look, from today'),
      include_expected: z.boolean().default(false).describe('Also include dates the vendor has not confirmed'),
      limit: z.number().int().min(1).max(100).default(25),
    },
    run: ({ product, category, within_days, include_expected, limit }) => ItCal.upcoming(itcal(), { product: product as string | undefined, category: category as string | undefined, withinDays: within_days as number, includeExpected: include_expected as boolean, limit: limit as number }, today()),
  }),
  tool({
    name: 'it_product_lifecycle',
    slug: 'it-deadline-calendar',
    title: 'Product lifecycle dates',
    description: 'Every version of one IT product with its support dates (release, end of mainstream or active support, end of security support or life, extended support), newest first. Name a version too ("PostgreSQL 13") to get just that one. Uses the dates bundled with this package.',
    input: { product: z.string().describe('A product, optionally with a version, e.g. "Windows Server 2019"') },
    run: ({ product }) => ItCal.productLifecycle(itcal(), product as string, today()),
  }),
  /* ---------------------------------------------------------------- Sysadmin and developer */
  tool({
    name: 'explain_cron',
    slug: 'cron-task-generator',
    title: 'Cron expression explainer',
    description: 'Explains a cron expression in plain English, lists the next run times (UTC), and converts it to a systemd OnCalendar value. Also accepts simple English such as "every weekday at 9am".',
    input: { expression: z.string(), count: z.number().int().min(1).max(20).default(5) },
    run: ({ expression, count }) => {
      const expr = Cron.looksLikeCron(expression) ? expression : (Cron.englishToCron(expression) ?? expression)
      const s = Cron.parseCron(expr)
      if (typeof s === 'string') return fail(s)
      const sd = Cron.toSystemd(s)
      return lines(`Expression: ${s.expr}`, `Meaning: ${Cron.describe(s)}`, 'Next runs (UTC):', ...Cron.nextRuns(s, new Date(), count, 'UTC').map((d) => `- ${d.toISOString().replace('T', ' ').slice(0, 16)}`), `systemd: OnCalendar=${sd.onCalendar}${sd.caveat ? ` (${sd.caveat})` : ''}`)
    },
  }),
  tool({
    name: 'chmod',
    slug: 'chmod-calculator',
    title: 'chmod and umask calculator',
    description: 'Converts Unix permissions between octal (755), symbolic (rwxr-xr-x) and chmod syntax, with warnings for risky modes; or shows the file and directory defaults for a umask.',
    input: { mode: z.string().optional().describe('e.g. 755, 4755, rwxr-xr-x'), umask: z.string().optional().describe('e.g. 022') },
    run: ({ mode, umask }) => {
      if (umask) {
        const u = Chmod.parseUmask(umask)
        if (u === null) return fail('not a valid umask')
        const d = Chmod.umaskDefaults(u)
        return `umask ${umask}: new files ${Chmod.toOctal(d.file)} (${Chmod.toSymbolic(d.file)}), new directories ${Chmod.toOctal(d.dir)} (${Chmod.toSymbolic(d.dir)})`
      }
      const m = Chmod.parseMode(mode ?? '')
      if (m === null) return fail('give a mode such as 755 or rwxr-xr-x')
      return lines(`Octal: ${Chmod.toOctal(m)}`, `Symbolic: ${Chmod.toSymbolic(m)}`, `chmod: ${Chmod.toChmodSymbolic(m)}`, ...Chmod.warnings(m).map((w) => `Warning: ${w}`))
    },
  }),
  tool({
    name: 'test_regex',
    slug: 'regex-tester',
    title: 'Regular expression tester',
    description: 'Runs a JavaScript regular expression against text and returns the matches and capture groups, plus a token-by-token explanation of the pattern.',
    input: { pattern: z.string(), flags: z.string().default('g'), text: z.string().max(100_000) },
    run: ({ pattern, flags, text }) => {
      try {
        const { matches, capped } = Regex.collect(pattern, Regex.cleanFlags(flags), text, 200)
        return lines(
          'Pattern explained:',
          ...Regex.explain(pattern).map((x) => `- ${x}`),
          '',
          `${matches.length}${capped ? '+' : ''} match(es):`,
          ...matches.slice(0, 50).map((m, i) => `${i + 1}. at ${m.index}: ${JSON.stringify(m.text)}${m.groups.length ? ` groups ${JSON.stringify(m.groups)}` : ''}`),
        )
      } catch (e) {
        return fail((e as Error).message)
      }
    },
  }),
  tool({
    name: 'decode_jwt',
    slug: 'jwt-decoder',
    title: 'JWT decoder',
    description: 'Decodes a JSON Web Token’s header and payload locally (the signature is not verified), shows whether it is expired, and warns about risky settings such as alg "none".',
    input: { token: z.string() },
    run: ({ token }) => {
      const r = Jwt.decodeJwt(token)
      if (!r.ok) return fail(r.error)
      const j = r.jwt as unknown as { header: Record<string, unknown>; payload: Record<string, unknown> }
      return lines(`Header: ${JSON.stringify(j.header, null, 2)}`, `Payload: ${JSON.stringify(j.payload, null, 2)}`, `Timing: ${Jwt.timing(j.payload).text}`, ...Jwt.warningsFor(r.jwt).map((w) => `Warning: ${w}`), 'The signature has not been verified.')
    },
  }),
  tool({
    name: 'hash_or_encode',
    slug: 'hash-encoding-suite',
    title: 'Hashes and encodings',
    description: 'Hashes text with SHA-256, SHA-384, SHA-512, SHA-1 or MD5, or encodes and decodes Base64, Base64url, URL, hex and HTML entities.',
    input: { action: z.enum(['hash', 'encode', 'decode']), text: z.string().max(1_000_000), algorithm: z.enum(['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1', 'MD5']).default('SHA-256'), codec: z.enum(['base64', 'base64url', 'url', 'hex', 'html']).default('base64') },
    run: async ({ action, text, algorithm, codec }) => {
      if (action === 'hash') {
        const data = new TextEncoder().encode(text)
        return `${algorithm}: ${algorithm === 'MD5' ? Hash.md5(data) : await Hash.digest(algorithm, data)}`
      }
      if (action === 'encode') return Hash.encode(codec, text)
      const d = Hash.decode(codec, text)
      return d.ok ? d.value : fail(d.error)
    },
  }),
  tool({
    name: 'convert_timestamp',
    slug: 'timestamp-converter',
    title: 'Timestamp converter',
    description: 'Reads a Unix timestamp (seconds, milliseconds, microseconds), ISO 8601, Windows FILETIME, LDAP or .NET ticks, or a date string, and shows it in every common format and an optional time zone.',
    input: { value: z.string(), timeZone: z.string().optional().describe('IANA zone, e.g. Europe/London') },
    run: ({ value, timeZone }) => {
      const rs = Time.parseTimestamp(value)
      if (!rs.length) return fail('could not read that as a timestamp')
      return rs
        .slice(0, 3)
        .map((r) => lines(`As ${r.as}${r.assumedUtc ? ' (assumed UTC)' : ''}:`, ...Time.formats(r.ms).map((f) => `- ${f.label}: ${f.value}`), timeZone && `- ${timeZone}: ${Time.inZone(r.ms, timeZone) ?? 'unknown time zone'}`))
        .join('\n\n')
    },
  }),
  tool({
    name: 'uuid_ulid',
    slug: 'uuid-ulid-tool',
    title: 'UUID and ULID generator and decoder',
    description: 'Generates UUID v4, UUID v7 or ULID values, or decodes an existing UUID or ULID (version, variant and embedded time).',
    input: { action: z.enum(['generate', 'decode']), kind: z.enum(['uuid4', 'uuid7', 'ulid']).default('uuid4'), count: z.number().int().min(1).max(100).default(1), value: z.string().optional() },
    run: ({ action, kind, count, value }) => {
      if (action === 'decode') {
        const d = Uuid.decode(value ?? '')
        if (d.kind === 'error') return fail(d.message)
        if (d.kind === 'ulid') return `ULID ${d.canonical}, created ${d.time.toISOString()}`
        return lines(`UUID ${d.canonical}`, `Version ${d.version}: ${d.versionName}`, `Variant: ${d.variant}`, d.time && `Time: ${d.time.toISOString()}`, d.note)
      }
      const gen = kind === 'uuid4' ? () => Uuid.uuidV4() : kind === 'uuid7' ? () => Uuid.uuidV7() : () => Uuid.ulid()
      return Array.from({ length: count }, gen).join('\n')
    },
  }),
  tool({
    name: 'semver_range',
    slug: 'semver-range-tester',
    title: 'Semver range tester',
    description: 'Explains an npm-style semver range (^, ~, x, hyphen ranges, ||) and tests which versions satisfy it, including the highest match.',
    input: { range: z.string(), versions: z.array(z.string()).default([]), includePrerelease: z.boolean().default(false) },
    run: ({ range, versions, includePrerelease }) => {
      const r = Semver.parseRange(range)
      if ('error' in r) return fail(r.error)
      const vs = versions.map((v) => ({ raw: v, v: Semver.parseVersion(v) }))
      const parsed = vs.flatMap((x) => (x.v ? [x.v] : []))
      const best = Semver.maxSatisfying(parsed, r, includePrerelease)
      return lines(`Means: ${Semver.desugared(r)}`, Semver.explain(r), ...vs.map((x) => `- ${x.raw}: ${!x.v ? 'not a version' : Semver.satisfies(x.v, r, includePrerelease) ? 'matches' : 'no match'}`), versions.length ? `Highest match: ${best?.raw ?? 'none'}` : null)
    },
  }),
  tool({
    name: 'convert_data_size',
    slug: 'data-size-converter',
    title: 'Data size and number base converter',
    description: 'Converts a data size between decimal (GB) and binary (GiB) units, or a number between decimal, hex, binary, octal and dotted IPv4.',
    input: { size: z.string().optional().describe('e.g. "500 GB", "1.5 TiB"'), number: z.string().optional().describe('e.g. 0xFF, 0b1010, 3232235777, 192.168.1.1') },
    run: ({ size, number }) => {
      if (size) {
        const p = DataSize.parseSize(size)
        if ('error' in p) return fail(p.error)
        return DataSize.UNITS.map((u) => `${DataSize.fmt(DataSize.convert(p.bits, u))} ${u.label}`).join('\n')
      }
      if (number) {
        const r = DataSize.parseNumber(number, 'auto')
        if ('error' in r) return fail(r.error)
        return lines(`Decimal: ${r.dec}`, `Hex: ${r.hex}`, `Binary: ${r.bin}`, `Octal: ${r.oct}`, r.ipv4 && `IPv4: ${r.ipv4}`, r.signed32 && `Signed 32-bit: ${r.signed32}`)
      }
      return fail('give size or number')
    },
  }),
  tool({
    name: 'http_reference',
    slug: 'http-reference',
    title: 'HTTP status codes and headers',
    description: 'Looks up HTTP status codes and headers by number or keyword, with what they mean, common causes and where to look (client, server or proxy).',
    input: { query: z.string().describe('e.g. "502", "cache", "strict-transport-security"') },
    run: ({ query }) => {
      const s = Http.searchStatuses(query).slice(0, 10)
      const h = Http.searchHeaders(query).slice(0, 10)
      if (!s.length && !h.length) return `Nothing matches "${query}".`
      return lines(...s.map((x) => `${x.code} ${x.name}: ${x.meaning}${x.causes ? ` Causes: ${x.causes}` : ''}${x.look ? ` Look at: ${x.look}.` : ''}`), ...h.map((x) => `${x.name} (${x.dir}): ${x.meaning}${x.example ? ` Example: ${x.example}` : ''}`))
    },
  }),
  tool({
    name: 'windows_error',
    slug: 'windows-error-translator',
    title: 'Windows error code translator',
    description: 'Decodes a Windows, HRESULT or NTSTATUS error code (decimal, hex or negative), or searches by name, and returns the meaning, likely causes and checks.',
    input: { code: z.string().describe('e.g. 0x80070005, -2147024891, 5, ERROR_ACCESS_DENIED') },
    run: ({ code }) => {
      const r = WinErr.lookup(code)
      if (!r.decoded.length && !r.matches.length) return `No match for "${code}". Search Microsoft Learn: ${WinErr.learnSearch(code)}`
      return lines(
        ...r.decoded.map((d) => `${d.hex} (${d.decimal}, ${d.kind}${d.facility ? `, facility ${d.facility.name}` : ''}${d.win32 !== undefined ? `, wraps Win32 error ${d.win32}` : ''})`),
        ...r.matches.slice(0, 8).map((m) => lines(`${m.entry.name}: ${m.entry.meaning}`, (m.entry.causes?.length ?? 0) > 0 && `Causes: ${(m.entry.causes ?? []).join('; ')}`, (m.entry.checks?.length ?? 0) > 0 && `Checks: ${(m.entry.checks ?? []).join('; ')}`)),
      )
    },
  }),
  tool({
    name: 'windows_event_id',
    slug: 'windows-event-id-lookup',
    title: 'Windows event ID lookup',
    description: 'Looks up Windows event IDs (Security, System and other logs) by number or keyword, with what they mean and what to watch for, and builds a PowerShell or KQL query for them.',
    input: { query: z.string().describe('e.g. "4625", "kerberos", "account lockout"'), hours: z.number().int().min(1).max(720).default(24) },
    run: ({ query, hours }) => {
      const evs = Events.search(query).slice(0, 10)
      if (!evs.length) return `No events match "${query}".`
      const o = { hours, computer: '', max: 100 }
      return lines(...evs.map((e) => `${e.id} (${e.log}): ${e.title}. ${e.meaning}${e.watch ? ` Watch for: ${e.watch}` : ''}`), '', '# PowerShell', Events.powershell(evs, o), '', '// KQL', Events.kql(evs, o))
    },
  }),

  /* ---------------------------------------------------------------- Security */
  tool({
    name: 'cvss31_score',
    slug: 'cvss-calculator',
    title: 'CVSS v3.1 calculator',
    description: 'Scores a CVSS v3.1 vector string (base and temporal) to the FIRST specification and gives the severity.',
    input: { vector: z.string().describe('e.g. CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H') },
    run: ({ vector }) => {
      const v = Cvss.parse31(vector)
      if (!v) return fail('not a valid CVSS v3.1 vector')
      const s = Cvss.score31(v)
      return lines(`Base score: ${s.base.toFixed(1)} (${Cvss.severity(s.base)})`, `Temporal score: ${s.temporal.toFixed(1)}`, `Impact sub-score: ${s.impact.toFixed(1)}, exploitability: ${s.exploitability.toFixed(1)}`)
    },
  }),
  /* ---------------------------------------------------------------- Infrastructure */
  tool({
    name: 'storage_iops',
    slug: 'storage-iops-calculator',
    title: 'Storage IOPS and RAID sizing',
    description: `How many drives a workload needs for its IOPS and capacity, with the RAID write penalty applied. RAID: ${Object.keys(Iops.RAID).join(', ')} (raid1 covers RAID 10). Drives: ${Object.entries(Iops.DISKS).map(([k, d]) => `${k} (${d.label})`).join(', ')}. Per-drive IOPS are typical figures; check your drive's datasheet.`,
    input: {
      iops: z.number().positive().describe('Front-end IOPS the workload needs'),
      readPct: z.number().min(0).max(100).default(70),
      blockKb: z.number().positive().default(8),
      raid: z.enum(Object.keys(Iops.RAID) as [string, ...string[]]).default('raid5'),
      disk: z.enum(Object.keys(Iops.DISKS) as [string, ...string[]]).default('sata'),
      capacityTb: z.number().min(0).default(0).describe('Usable capacity needed, TB'),
      diskTb: z.number().min(0).default(0).describe('Size of one drive, TB'),
    },
    run: (a) => {
      const r = Iops.calculate(a)
      return lines(
        `Back-end IOPS: ${n(r.backend, 0)} (${n(r.frontRead, 0)} reads + ${n(r.frontWrite, 0)} writes × ${Iops.RAID[a.raid].penalty} write penalty)`,
        `Throughput needed: ${n(r.mbps, 1)} MB/s`,
        `Drives: ${r.disks} (${r.disksForIops} for IOPS, ${r.disksForCapacity} for capacity; limited by ${r.bottleneck})`,
        a.diskTb > 0 && `Usable: ${n(r.usableTb, 1)} TB`,
        `That array delivers about ${n(r.arrayIops, 0)} IOPS and ${n(r.arrayMbps, 0)} MB/s at this mix.`,
      )
    },
  }),
  tool({
    name: 'rack_power_cooling',
    slug: 'power-cooling-calculator',
    title: 'Rack power, cooling and PDU sizing',
    description: `Power draw, current, heat (BTU/h and tons) and PDU count for a rack. Supplies: ${Object.entries(Power.SUPPLIES).map(([k, v]) => `${k} (${v.label})`).join(', ')}. PDUs are planned at 80% of their rating.`,
    input: {
      items: z.array(z.object({ name: z.string(), qty: z.number().int().min(0), watts: z.number().min(0).describe('Nameplate watts each') })).min(1),
      loadPct: z.number().min(1).max(100).default(60).describe('Expected draw as % of nameplate'),
      pf: z.number().min(0.5).max(1).default(0.95),
      supply: z.enum(Object.keys(Power.SUPPLIES) as [Power.Supply, ...Power.Supply[]]).default('uk1'),
      pduAmps: z.number().positive().default(32),
      redundant: z.boolean().default(true).describe('A and B feeds'),
      growthPct: z.number().min(0).default(20),
    },
    run: (a) => {
      const r = Power.calculate(a)
      return lines(
        `Nameplate: ${n(r.nameplate, 0)} W; expected draw with growth: ${n(r.withGrowth, 0)} W (${n(r.va, 0)} VA)`,
        `Current: ${n(r.amps, 1)} A${Power.SUPPLIES[a.supply].phases === 3 ? ' per phase (line current)' : ''}`,
        `Heat: ${n(r.btu, 0)} BTU/h, ${n(r.tons, 2)} tons of cooling (${n(r.coolingKw, 2)} kW)`,
        `PDUs: ${r.pdus} × ${a.pduAmps} A (${n(r.pduCapacityW, 0)} W usable each), about ${n(r.pduLoadPct, 0)}% loaded`,
        ...r.warnings.map((w) => `Note: ${w}`),
      )
    },
  }),

  /* ---------------------------------------------------------------- Security (batch 2) */
  tool({
    name: 'check_password_policy',
    slug: 'password-policy-checker',
    title: 'Password policy checker (NIST and NCSC)',
    description: 'Checks a password policy against NIST SP 800-63B and NCSC guidance, area by area, with a score and the settings to change.',
    input: {
      minLength: z.number().int().min(0), maxLength: z.number().int().min(0).default(0).describe('0 = no limit'),
      mfa: z.enum(['all', 'some', 'none']), complexity: z.boolean().describe('Composition rules (upper, lower, digit, symbol)'),
      expiryDays: z.number().int().min(0).describe('0 = never'), history: z.number().int().min(0).default(0),
      blocklist: z.boolean().describe('Checks against breached or banned passwords'),
      lockoutThreshold: z.number().int().min(0).default(0), lockoutMinutes: z.number().min(0).default(0),
      allowPaste: z.boolean().default(true), hints: z.boolean().default(false), securityQuestions: z.boolean().default(false),
      truncates: z.boolean().default(false), spaces: z.boolean().default(true).describe('Spaces and all printable characters allowed'),
    },
    run: (p) => {
      const f = PwPolicy.assess(p)
      const mark = { good: 'OK', improve: 'Improve', conflict: 'Against guidance' }
      return lines(`Score: ${PwPolicy.score(f)}/100`, ...f.map((x) => `- ${x.area}: ${mark[x.verdict]}. Yours: ${x.yours}. ${x.guidance}${x.fix ? ` Fix: ${x.fix}` : ''}`))
    },
  }),
  tool({
    name: 'extract_iocs',
    slug: 'ioc-extractor',
    title: 'IOC extractor',
    description: 'Pulls indicators of compromise (URLs, domains, IPs, email addresses, hashes, CVE IDs, MITRE ATT&CK IDs) out of text such as a threat report, refanging hxxp and [.] first. Runs locally.',
    input: {
      text: z.string().max(Ioc.MAX_INPUT),
      excludePrivate: z.boolean().default(true).describe('Leave out private and reserved IPs'),
      allowList: z.string().default('').describe('Domains to leave out, comma-separated'),
      defang: z.boolean().default(true).describe('Return values defanged (hxxp, [.]) so they are not clickable'),
    },
    run: ({ text, excludePrivate, allowList, defang }) => {
      const r = Ioc.extract(text, { excludePrivate, excludeAllow: allowList, includeSubdomainsOfUrls: false })
      if (!r.iocs.length) return 'No indicators found.'
      return lines(`${r.iocs.length} indicator(s)${r.truncated ? ' (input truncated)' : ''}:`, Ioc.asText(r.iocs, defang))
    },
  }),
  tool({
    name: 'scan_for_secrets',
    slug: 'secrets-scanner',
    title: 'Secrets scanner',
    description: 'Finds passwords, API keys, tokens, private keys and connection strings in code, config or logs. Returns masked findings with line numbers and how to fix each; the secrets themselves are never repeated.',
    input: { text: z.string().max(Secrets.MAX_CHARS) },
    run: ({ text }) => {
      const r = Secrets.scan(text)
      if (!r.findings.length) return 'No secrets found.'
      const s = Secrets.summary(r.findings)
      return lines(
        `Found: ${s.high} high, ${s.medium} medium, ${s.low} low${s.placeholders ? `; ${s.placeholders} look like placeholders` : ''}${r.truncated ? ' (input truncated)' : ''}`,
        ...r.findings.map((f) => `- Line ${f.line}: ${f.rule.name} (${f.rule.severity})${f.placeholder ? ', placeholder' : ''}: ${f.masked}. ${f.rule.fix}`),
      )
    },
  }),
  tool({
    name: 'sanitize_log',
    slug: 'log-sanitizer',
    title: 'Log sanitiser',
    description: `Replaces secrets, email addresses, IPs, MAC addresses, host names, usernames and GUIDs in a log with consistent tokens (or [REDACTED]) so it can be shared. Kinds: ${Sanitizer.KINDS.map((k) => k.kind).join(', ')}. Runs locally.`,
    input: {
      text: z.string().max(Sanitizer.MAX_INPUT),
      style: z.enum(['tokens', 'redact']).default('tokens'),
      terms: z.array(z.string()).default([]).describe('Extra words to hide, such as company or server names'),
      keepDomains: z.array(z.string()).default(Sanitizer.DEFAULT_KEEP).describe('Public domains to leave as they are'),
      skip: z.array(z.enum(Sanitizer.KINDS.map((k) => k.kind) as [Sanitizer.Kind, ...Sanitizer.Kind[]])).default([]).describe('Kinds to leave alone'),
    },
    run: ({ text, style, terms, keepDomains, skip }) => {
      const kinds = Object.fromEntries(Sanitizer.KINDS.map((k) => [k.kind, !skip.includes(k.kind)])) as Record<Sanitizer.Kind, boolean>
      const r = Sanitizer.sanitize(text, { kinds, style, terms, keepDomains })
      const counts = Sanitizer.KINDS.filter((k) => r.counts[k.kind]).map((k) => `${k.label}: ${r.counts[k.kind]}`)
      return lines(counts.length ? `Replaced: ${counts.join(', ')}` : 'Nothing needed replacing.', 'Check the result before sharing it.', '', r.output)
    },
  }),

  // Document Studio's text redaction (handoff §14): listed once the studio is live, so the link it gives works.
  ...(studioById('documents')?.status === 'live' ? [tool({
    name: 'redact_text',
    slug: 'redact-documents',
    title: 'Redact text (Document Studio)',
    description: `Redacts personal data and secrets in plain text with Document Studio's rules: emails, UK and international phone numbers, postcodes, NI, NHS (check digit), driving licence, VAT and passport numbers, card numbers (Luhn), IBANs, sort codes, dates of birth, IP and MAC addresses and secrets. Add names to always redact and values to keep. Returns the redacted text, counts by type, and whether a check of the output found any redacted value. Rules: ${RULES.map((r) => r.id).filter((id) => !id.startsWith('secret-')).join(', ')}, secret-*.`,
    input: {
      text: z.string().max(DocText.REDACT_TEXT_MAX),
      always: z.array(z.string().max(200)).max(2000).default([]).describe('Names or terms to always redact (other name orders, possessives and plurals are found too)'),
      never: z.array(z.string().max(200)).max(2000).default([]).describe('Exact values to leave alone, such as a public helpdesk address'),
      rules: z.array(z.string()).default([]).describe('Rule ids to use; empty means the default set'),
      style: z.enum(['placeholder', 'tag', 'bar']).default('placeholder').describe('placeholder: [EMAIL-1], the same value always the same; tag: [REDACTED] or the label; bar: █████'),
      label: z.string().max(20).optional().describe('With style "tag": a code such as s.40'),
    },
    run: ({ text, always, never, rules, style, label }) => {
      const r = DocText.redactText(text, { always, never, rules, style, label })
      return lines(
        r.found ? `Redacted ${r.found} item(s): ${r.counts.join(', ')}${r.truncated ? ' (input truncated)' : ''}.` : 'Nothing matched.',
        r.verified ? 'Checked: no redacted value is left in the output.' : 'Warning: a redacted value is still in the output; do not share it.',
        'Rules can miss unusual formats and over-match: check the result before sharing it.',
        '',
        r.output,
      )
    },
  }), tool({
    name: 'standardise_values',
    slug: 'spreadsheet-cleaner',
    title: 'Standardise values (Document Studio)',
    description: 'Gives a list of values one format: dates, UK phone numbers, UK postcodes, email addresses or people\'s names. Rules only: a value that doesn\'t fit is returned unchanged with the reason. For numeric dates that could be day first or month first, it uses proof in the list (13/04/2026 can only be day first), and otherwise asks for dateOrder instead of guessing. Checks the format only, not whether a number or postcode exists.',
    input: {
      values: z.array(z.string().max(500)).min(1).max(1000),
      kind: z.enum(['date', 'phone', 'postcode', 'email', 'name']),
      dateOrder: z.enum(['dmy', 'mdy']).optional().describe('How numeric dates are written: dmy (25/12/2026) or mdy (12/25/2026)'),
      dateFormat: z.enum(['iso', 'dmy', 'mdy', 'long']).default('iso').describe('iso: 2026-12-25; dmy: 25/12/2026; mdy: 12/25/2026; long: 25 Dec 2026'),
      phoneFormat: z.enum(['national', 'international', 'e164']).default('national').describe('national: 020 7946 0958; international: +44 20 7946 0958; e164: +442079460958'),
    },
    run: ({ values, kind, dateOrder, dateFormat, phoneFormat }) => {
      const e = kind === 'date' && !dateOrder ? dateEvidence(values) : null
      if (e && !e.order && (e.ambiguous || e.dmy)) return fail(e.dmy ? 'the list mixes day-first and month-first dates; set dateOrder, and check the ones that are left' : `${e.example} could be day first or month first, and nothing in the list settles it; set dateOrder`)
      const order = dateOrder ?? e?.order ?? 'dmy'
      const out = values.map((v) => ({ v, f: standardise(kind, v, { order, dateOut: dateFormat, phoneOut: phoneFormat }) }))
      const left = out.filter((x) => !x.f.ok).length
      return lines(
        `${values.length - left} of ${values.length} value(s) fit${kind === 'date' ? `, read ${order === 'dmy' ? 'day' : 'month'} first` : ''}.${left ? ` ${left} left unchanged.` : ''}`,
        '',
        ...out.map(({ v, f }) => (f.ok ? `${v} -> ${f.value}${f.note ? ` (${f.note})` : ''}` : `${v} -> unchanged: ${f.why}`)),
      )
    },
  })] : []),

  /* ---------------------------------------------------------------- Sysadmin and developer (batch 2) */
  tool({
    name: 'build_ldap_filter',
    slug: 'ldap-filter-builder',
    title: 'LDAP filter builder (Active Directory)',
    description: `Builds an Active Directory LDAP filter and a matching PowerShell report command. Conditions: ${Ldap.CONDITIONS.map((c) => `${c.key}${c.needs ? ` (needs ${c.needs})` : ''}`).join(', ')}.`,
    input: {
      objectType: z.enum(['user', 'computer', 'group', 'contact', 'any']),
      conditions: z.array(z.object({ key: z.enum(Ldap.CONDITIONS.map((c) => c.key) as [Ldap.CondKey, ...Ldap.CondKey[]]), value: z.string().optional() })).min(1),
      mode: z.enum(['and', 'or']).default('and'),
      searchBase: z.string().default('').describe('Optional OU distinguished name'),
    },
    run: ({ objectType, conditions, mode, searchBase }) => {
      const bad = conditions.find((c) => !Ldap.CONDITIONS.find((x) => x.key === c.key)?.for.includes(objectType))
      if (bad) return fail(`"${bad.key}" doesn't apply to ${objectType} objects`)
      const missing = conditions.find((c) => Ldap.CONDITIONS.find((x) => x.key === c.key)?.needs && !c.value?.trim())
      if (missing) return fail(`"${missing.key}" needs a value`)
      const filter = Ldap.buildFilter(objectType, conditions, mode)
      if (!Ldap.balanced(filter)) return fail('the filter has unbalanced brackets; check any custom clause')
      return lines(`Filter: ${filter}`, '', '# PowerShell (RSAT ActiveDirectory module)', Ldap.powershell(objectType, filter, searchBase, conditions))
    },
  }),
  /* ---------------------------------------------------------------- Config and code generators (MCP batch 1) */
  tool({
    name: 'build_docker_compose',
    slug: 'docker-compose-builder',
    title: 'Docker Compose builder',
    description: 'Writes a compose.yaml from a list of services (image or build context, ports, environment, volumes, depends_on, restart, healthcheck, command, networks, memory limit), with checks for port clashes, missing images, unknown dependencies and secrets in plain environment variables.',
    input: {
      project: z.string().max(100).default('app'),
      services: z.array(z.object({
        name: z.string().max(100), image: z.string().max(300).default(''), build: z.string().max(300).default('').describe('Build context; used instead of image'),
        ports: z.string().max(2000).default('').describe('"8080:80" per line'), env: z.string().max(10_000).default('').describe('KEY=value per line'), envFile: z.string().max(300).default(''),
        volumes: z.string().max(4000).default('').describe('"data:/var/lib/x" or "./site:/srv:ro" per line'), dependsOn: z.string().max(500).default('').describe('Service names, comma separated'),
        restart: z.enum(['', 'no', 'always', 'unless-stopped', 'on-failure']).default('unless-stopped'), healthcheck: z.string().max(500).default(''), command: z.string().max(1000).default(''),
        networks: z.string().max(500).default(''), memLimit: z.string().max(20).default('').describe('e.g. 512M'),
      })).min(1).max(30),
    },
    run: ({ project, services }) => {
      const sv = services as Compose.Service[]
      const issues = Compose.check(sv)
      return lines(Compose.generate(sv, project), '', ...issueLines(issues))
    },
  }),
  tool({
    name: 'generate_dockerfile',
    slug: 'dockerfile-generator',
    title: 'Dockerfile generator and linter',
    description: `Writes a multi-stage, non-root Dockerfile (with a health check where the image can run one) for ${Object.keys(DockerfileGen.VERSIONS).join(', ')} (and a .dockerignore), or lints an existing Dockerfile (latest tags, root user, secrets in ENV, ADD vs COPY, apt caches and more).`,
    input: {
      lint: z.string().max(100_000).optional().describe('An existing Dockerfile to lint instead of generating one'),
      ...optionsFrom(DockerfileGen.DEFAULTS, { stack: Object.keys(DockerfileGen.VERSIONS) }, { version: 'Runtime version; defaults per stack', entry: 'Entry point, e.g. dist/server.js or app:app' }),
    },
    run: (args) => {
      const a = args as Record<string, unknown>
      if (typeof a.lint === 'string' && a.lint.trim()) {
        const f = DockerfileGen.lint(a.lint)
        return f.length ? lines(`${f.length} finding(s):`, ...f.map((x) => `- line ${x.line} ${x.level.toUpperCase()} [${x.rule}]: ${x.msg}`)) : 'No findings.'
      }
      const stack = (a.stack as DockerfileGen.Stack | undefined) ?? DockerfileGen.DEFAULTS.stack
      const i = merged({ ...DockerfileGen.DEFAULTS, stack, version: DockerfileGen.VERSIONS[stack], entry: DockerfileGen.ENTRIES[stack] }, a)
      return lines(DockerfileGen.generate(i), '', '# .dockerignore', DockerfileGen.DOCKERIGNORE)
    },
  }),
  tool({
    name: 'generate_kubernetes_yaml',
    slug: 'kubernetes-yaml-generator',
    title: 'Kubernetes manifest generator',
    description: 'Writes Kubernetes YAML for one app: Deployment (probes, requests and limits, hardened security context), Service, Ingress with TLS and cert-manager, HorizontalPodAutoscaler, PodDisruptionBudget, ConfigMap and Namespace, with checks and kubectl commands. Unset fields use the web tool’s example values.',
    input: {
      env: z.string().max(10_000).default('').describe('KEY=value per line, for the ConfigMap'),
      ...optionsFrom(K8s.DEFAULTS, { probe: ['http', 'tcp', 'none'], service: ['none', 'ClusterIP', 'NodePort', 'LoadBalancer'] }),
    },
    run: ({ env, ...a }) => {
      const i = merged(K8s.DEFAULTS, a)
      const issues = K8s.check(i, env)
      if (hasErrors(issues)) return lines(...issueLines(issues))
      return lines(K8s.generate(i, env), '', ...issueLines(issues), '', '# Apply', K8s.commands(i))
    },
  }),
  tool({
    name: 'generate_systemd_unit',
    slug: 'systemd-unit-generator',
    title: 'systemd service and timer generator',
    description: 'Writes a systemd .service (and optional .timer) with restart policy, environment, user and basic or strict hardening, plus the commands to install and enable it.',
    input: optionsFrom(SystemdGen.DEFAULTS, { type: ['simple', 'exec', 'oneshot', 'notify', 'forking'], restart: ['no', 'on-failure', 'always', 'on-abnormal'], hardening: ['none', 'basic', 'strict'] }, { environment: 'KEY=value per line', readWritePaths: 'One per line', onCalendar: 'systemd calendar, e.g. *-*-* 02:30:00' }),
    run: (a) => {
      const o = merged(SystemdGen.DEFAULTS, a)
      const bad = Object.entries(SystemdGen.validate(o))
      if (bad.length) return fail(bad.map(([k, v]) => `${k}: ${v}`).join('; '))
      return lines(`# /etc/systemd/system/${SystemdGen.unitName(o.name)}.service`, SystemdGen.service(o), ...(o.timer ? ['', `# /etc/systemd/system/${SystemdGen.unitName(o.name)}.timer`, SystemdGen.timer(o)] : []), '', '# Install', SystemdGen.install(o))
    },
  }),
  tool({
    name: 'build_ssh_config',
    slug: 'ssh-config-builder',
    title: 'SSH config builder',
    description: 'Writes ~/.ssh/config host entries (jump hosts, identities, local forwards, keep-alive), the ssh-keygen command and a restricted authorized_keys line, with checks.',
    input: {
      hosts: z.array(z.object({ alias: z.string().max(100), hostname: z.string().max(255), user: z.string().max(100).default(''), port: z.number().int().min(1).max(65535).default(22), identity: z.string().max(300).default(''), jump: z.string().max(100).default('').describe('Alias of a jump host'), forwardAgent: z.boolean().default(false), localForward: z.string().max(100).default('').describe('e.g. 5432:localhost:5432') })).min(1).max(50),
      ...optionsFrom(Object.fromEntries(Object.entries(Ssh.DEFAULTS).filter(([k]) => k !== 'hosts')), { keyType: ['ed25519', 'ed25519-sk', 'rsa', 'ecdsa'] }, { akFrom: 'authorized_keys from= (addresses or CIDRs)', akExpiry: 'YYYYMMDD' }),
    },
    run: (a) => {
      const i = merged(Ssh.DEFAULTS, a)
      return lines(Ssh.config(i), '', '# Make a key', Ssh.keygen(i), '', '# authorized_keys on the server', Ssh.authorizedKey(i), '', ...issueLines(Ssh.check(i).map((x) => ({ level: 'warn', msg: x.msg, field: x.field }))))
    },
  }),
  tool({
    name: 'build_sudoers',
    slug: 'sudoers-builder',
    title: 'sudoers rule builder',
    description: 'Writes a sudoers.d drop-in from rules (who, hosts, run-as, commands, NOPASSWD) with I/O logging and timeout options, and warns about rules that give a shell away (editors, pagers, interpreters, wildcards, ALL).',
    input: {
      file: z.string().max(100).default(SudoersGen.DEFAULTS.file).describe('File name under /etc/sudoers.d'),
      rules: z.array(z.object({ who: z.string().max(200).describe('user, %group or +netgroup'), hosts: z.string().max(200).default('ALL'), runas: z.string().max(200).default('root'), commands: z.string().max(4000).describe('Full command paths, one per line'), nopasswd: z.boolean().default(false) })).min(1).max(50),
      logInput: z.boolean().default(SudoersGen.DEFAULTS.logInput).describe('Record what is typed in sudo sessions'), timeout: z.number().int().min(0).max(1440).default(SudoersGen.DEFAULTS.timeout).describe('Minutes before sudo asks for the password again'),
    },
    run: (a) => {
      const i = a as SudoersGen.Inputs
      return lines(SudoersGen.generate(i), '', ...issueLines(SudoersGen.check(i)), '', '# Install', SudoersGen.commands(i))
    },
  }),
  tool({
    name: 'build_fstab_mount',
    slug: 'fstab-mount-builder',
    title: 'fstab and mount builder',
    description: 'Writes an /etc/fstab line and the setup commands for a local disk (by UUID), an NFS export, an SMB/CIFS share or an Azure Files share, with safe options (nofail, automount, credentials file) and an explanation of each option.',
    input: optionsFrom(FstabGen.DEFAULTS, { kind: ['local', 'nfs', 'cifs', 'azurefiles'], fs: ['ext4', 'xfs', 'btrfs', 'vfat'], nfsVersion: ['4.2', '4.1', '3'], smbVersion: ['3.1.1', '3.0', '2.1'] }),
    run: (a) => {
      const i = merged(FstabGen.DEFAULTS, a)
      const issues = FstabGen.check(i)
      if (issues.length) return fail(issues.map((x) => `${x.field}: ${x.msg}`).join('; '))
      return lines('# /etc/fstab', FstabGen.fstabLine(i), '', '# Set up', FstabGen.setup(i), '', '# Options', ...FstabGen.explain(i).map((x) => `- ${x}`))
    },
  }),
  tool({
    name: 'generate_logrotate',
    slug: 'logrotate-generator',
    title: 'logrotate config generator',
    description: 'Writes an /etc/logrotate.d file (frequency or size, rotations, compression, create or copytruncate, dateext, maxage, su, postrotate), with checks and the commands to test it.',
    input: optionsFrom(LogrotateGen.DEFAULTS, { frequency: ['daily', 'weekly', 'monthly', 'size'], mode: ['create', 'copytruncate'] }, { paths: 'One per line; globs allowed', size: 'e.g. 100M', su: '"user group" when the log directory is writable by non-root' }),
    run: (a) => {
      const i = merged(LogrotateGen.DEFAULTS, a)
      const issues = LogrotateGen.check(i)
      if (hasErrors(issues)) return lines(...issueLines(issues))
      return lines(LogrotateGen.generate(i, false), '', ...issueLines(issues), '', '# Install and test', LogrotateGen.commands(i))
    },
  }),
  tool({
    name: 'generate_reverse_proxy',
    slug: 'reverse-proxy-generator',
    title: 'Reverse proxy config generator',
    description: 'Writes a reverse proxy config for nginx, Apache, Caddy, Traefik, HAProxy or IIS: TLS, WebSockets, upload size, timeouts, security headers, HSTS and compression, with checks and the commands to test and reload.',
    input: optionsFrom(Proxy.DEFAULTS as unknown as Record<string, unknown>, { server: ['nginx', 'apache', 'caddy', 'traefik', 'haproxy', 'iis'] }, { upstream: 'e.g. http://127.0.0.1:3000' }),
    run: (a) => {
      const i = merged(Proxy.DEFAULTS, a)
      const issues = Proxy.check(i)
      if (issues.length) return fail(issues.map((x) => `${x.field}: ${x.msg}`).join('; '))
      return lines(Proxy.generate(i), '', '# Test and reload', Proxy.commands(i))
    },
  }),
  tool({
    name: 'generate_tls_config',
    slug: 'tls-config-generator',
    title: 'TLS configuration generator',
    description: 'Writes the TLS protocol and cipher settings for nginx, Apache, HAProxy, Caddy, IIS or Traefik at the modern, intermediate or old compatibility level, with HSTS and OCSP stapling options and commands to test the result.',
    input: optionsFrom(Tls.DEFAULTS, { level: ['modern', 'intermediate', 'old'], server: ['nginx', 'apache', 'haproxy', 'caddy', 'iis', 'traefik'] }),
    run: (a) => {
      const i = merged(Tls.DEFAULTS, a)
      const t = Tls.testCommands(i) as unknown
      return lines(Tls.generate(i), '', '# Test', ...(Array.isArray(t) ? t.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))) : [typeof t === 'string' ? t : JSON.stringify(t)]))
    },
  }),
  tool({
    name: 'generate_cicd_pipeline',
    slug: 'cicd-pipeline-generator',
    title: 'CI/CD pipeline generator',
    description: 'Writes a GitHub Actions workflow or an Azure Pipelines YAML for Node.js, .NET, Python, Go, Docker or Terraform (lint, test, cache, build, deploy with approvals), plus a Dependabot config for GitHub.',
    input: optionsFrom(Cicd.DEFAULTS, { platform: ['github', 'azure'], stack: ['node', 'dotnet', 'python', 'go', 'docker', 'terraform'] }),
    run: (a) => {
      const i = merged(Cicd.DEFAULTS, a)
      const issues = Cicd.check(i)
      if (issues.length) return fail(issues.map((x) => `${x.field}: ${x.msg}`).join('; '))
      return i.platform === 'github' ? lines('# .github/workflows/ci.yml', Cicd.github(i), '', '# .github/dependabot.yml', Cicd.dependabot(i)) : lines('# azure-pipelines.yml', Cicd.azure(i))
    },
  }),
  tool({
    name: 'generate_ansible_playbook',
    slug: 'ansible-snippet-generator',
    title: 'Ansible playbook generator',
    description: 'Writes an Ansible playbook for a Debian or Red Hat server baseline (updates, packages, users and SSH keys, services, firewall ports, time zone, sysctl, cron, a templated file, reboot if needed), with an inventory and the commands to run it.',
    input: optionsFrom(AnsibleGen.DEFAULTS, { family: ['debian', 'redhat'] }, { users: '"alice:wheel,docker" per line', ports: 'e.g. "80/tcp 443/tcp"', sysctl: 'key=value per line', cron: 'One cron line per line' }),
    run: (a) => {
      const i = merged(AnsibleGen.DEFAULTS, a)
      const issues = AnsibleGen.check(i)
      if (issues.length) return fail(issues.map((x) => `${x.field}: ${x.msg}`).join('; '))
      return lines('# site.yml', AnsibleGen.playbook(i), '', '# inventory.ini', AnsibleGen.inventory(i), '', '# Run', AnsibleGen.runCommands(i))
    },
  }),
  tool({
    name: 'generate_iac_snippet',
    slug: 'iac-snippet-generator',
    title: 'Terraform and Bicep starter generator',
    description: 'Writes a Terraform (azurerm or AWS) or Bicep starter for a workload: network with subnets, storage, keys, logs and a VM, with consistent names and tags (owner, cost centre, environment).',
    input: {
      ...optionsFrom(Object.fromEntries(Object.entries(Iac.SAMPLE as unknown as Record<string, unknown>).filter(([k]) => k !== 'resources')), { target: ['azurerm', 'bicep', 'aws'] }, { addressSpace: 'CIDR, e.g. 10.20.0.0/16', region: 'e.g. uksouth or eu-west-2' }),
      resources: z.array(z.enum(['network', 'storage', 'keys', 'logs', 'vm'])).optional(),
    },
    run: (a) => {
      const s = merged(Iac.SAMPLE, a)
      const bad = Iac.validate(s)
      if (bad.length) return fail(bad.join('; '))
      return Iac.generate(s)
    },
  }),
  tool({
    name: 'check_home_assistant_yaml',
    slug: 'home-assistant-yaml',
    title: 'Home Assistant YAML checker and upgrader',
    description: 'Checks pasted Home Assistant YAML (automations, scripts, templates): parse errors with line numbers, unknown trigger and condition types, actions without an action, template mistakes and unknown entities (if you pass the entity list), and upgrades the pre-2024.10 syntax (trigger/condition/action lists, platform:, service:, data_template:) to the current one.',
    input: { yaml: z.string().max(200_000), entities: z.string().max(200_000).default('').describe('Optional: entity IDs, one per line, to flag unknown ones') },
    run: ({ yaml, entities }) => {
      const r = HaPaste.checkPaste(yaml, entities.split(/\s+/).filter(Boolean))
      if (r.errors.length) return lines(`Not valid YAML (${r.kind}):`, ...r.errors.map((e) => `- ${e.line ? `line ${e.line}: ` : ''}${e.text}`))
      return lines(`Read as: ${r.kind}`, ...(r.changes.length ? ['', 'Upgraded:', ...r.changes.map((c) => `- ${c.path}: ${c.from} → ${c.to}`), '', r.upgraded] : []), '', ...issueLines(r.checks.map((c) => ({ level: c.level === 'warn' ? 'warn' : 'info', msg: c.text }))))
    },
  }),
  tool({
    name: 'build_esphome_config',
    slug: 'esphome-builder',
    title: 'ESPHome config builder with pin checks',
    description: `Writes ESPHome YAML for an ESP32 or ESP8266 board (Wi-Fi, encrypted API, OTA, fallback hotspot) with sensors, relays and LEDs, secrets as !secret references and a secrets.yaml template, and checks every pin against the chip's flash, strapping, input-only and ADC2 pins. Boards: ${Esphome.BOARDS.map((b) => b.key).join(', ')}.`,
    input: {
      ...optionsFrom(Object.fromEntries(Object.entries(Esphome.SAMPLE as unknown as Record<string, unknown>).filter(([k]) => k !== 'components')), { board: Esphome.BOARDS.map((b) => b.key), framework: ['arduino', 'esp-idf'] }),
      components: z.array(z.object({ kind: z.enum(['dht', 'bme280', 'ds18b20', 'pir', 'contact', 'button', 'relay', 'led', 'adc', 'wifi', 'uptime']), name: z.string().max(100), pins: z.array(z.number().int().min(0).max(48)).max(4).default([]), interval: z.number().int().min(0).max(86_400).default(60), extra: z.string().max(100).default('') })).max(40).optional(),
    },
    run: (a) => {
      const s = merged(Esphome.SAMPLE, a)
      return lines(Esphome.yaml(s), '', Esphome.secrets(s), '', ...issueLines(Esphome.checks(s).map((c) => ({ level: c.level === 'warn' ? 'warn' : 'info', msg: c.text }))))
    },
  }),
  tool({
    name: 'translate_powershell_bash',
    slug: 'powershell-bash-translator',
    title: 'PowerShell and Bash equivalents',
    description: `Finds the PowerShell and Bash commands for a common admin task (files, processes, services, networking, users, text and more), side by side, with notes. Categories: ${PsBash.CATS.join(', ')}.`,
    input: { query: z.string().max(200).describe('A task or command, e.g. "find large files" or "Get-ChildItem"'), category: z.string().max(100).default('all').describe('A category name, or all') },
    run: ({ query, category }) => {
      const hits = searchLoose(query, (q) => PsBash.search(q, category), (e) => `${e.task} ${e.ps} ${e.bash} ${e.note ?? ''}`, PsBash.ENTRIES.filter((e) => category === 'all' || e.cat === category)).slice(0, 8)
      if (!hits.length) return fail('no match; try fewer or different words')
      return lines(...hits.flatMap((e) => [`## ${e.task} (${e.cat})`, `PowerShell: ${e.ps}`, `Bash: ${e.bash}`, ...(e.note ? [`Note: ${e.note}`] : []), '']))
    },
  }),
  tool({
    name: 'run_jq',
    slug: 'jq-playground',
    title: 'jq and JSONPath runner',
    description: 'Runs a jq filter (or a JSONPath expression) against JSON and returns the results, using the site’s own jq implementation (common filters, pipes, select, map, keys, length, object construction and more).',
    input: { json: z.string().max(1_000_000), query: z.string().max(2000), mode: z.enum(['jq', 'jsonpath']).default('jq') },
    run: ({ json, query, mode }) => {
      let input: unknown
      try { input = JSON.parse(json) } catch (e) { return fail(`the JSON doesn't parse: ${(e as Error).message}`) }
      const r = mode === 'jq' ? Jq.jq(query, input as never) : Jq.jsonpath(query, input as never)
      if (!r.ok) return fail(r.error)
      return r.outputs.map((o) => JSON.stringify(o, null, 2)).join('\n') || '(no output)'
    },
  }),
  tool({
    name: 'check_homebridge_config',
    slug: 'homebridge-config-builder',
    title: 'Homebridge config.json checker',
    description: 'Checks a Homebridge config.json with the rules Homebridge 2.5 applies at start-up: valid JSON (finds comments and trailing commas by line), bridge and child bridge usernames, setup codes HomeKit refuses, child bridges shared by platforms, port clashes with each other, the Homebridge UI and the accessory port range, duplicate names and the 149-accessory bridge limit; and, for 15 popular Verified plugins, the settings against each plugin’s own config.schema.json. Can also return a fresh username and setup code.',
    input: {
      config: z.string().max(200_000).optional().describe('The config.json text to check'),
      generate: z.boolean().default(false).describe('Also return a new random bridge username and setup code'),
    },
    run: ({ config, generate }) => {
      const gen = generate ? ['', `New username: ${Homebridge.newUsername()}`, `New setup code (pin): ${Homebridge.newPin()}`] : []
      if (!config?.trim()) return generate ? lines(...gen.slice(1)) : fail('pass config (the config.json text) or generate: true')
      const r = Homebridge.parseConfig(config)
      if ('error' in r) return lines(`Not valid: ${r.error.message}${r.error.line ? ` (line ${r.error.line}, column ${r.error.col})` : ''}`, r.error.hint, ...gen)
      const c = Homebridge.checks(r.state, homebridgePluginChecks)
      return lines(
        `${r.state.blocks.length} block(s), ${r.state.blocks.filter((b) => b.child.enabled).length} on child bridges.`,
        ...r.warnings.map((w) => `NOTE: ${w}`),
        ...c.map((x) => `${x.level === 'warn' ? 'WARN' : x.level === 'info' ? 'INFO' : 'OK'}: ${x.text}`),
        ...gen,
      )
    },
  }),
  /* ---------------------------------------------------------------- Security and admin (MCP batch 2) */
  tool({
    name: 'analyze_email_headers',
    slug: 'email-header-analyzer',
    title: 'Email header analyser',
    description: 'Reads pasted email headers: every Received hop with the delay between them, SPF, DKIM and DMARC results from Authentication-Results, the sender, reply-to and return-path, spam verdicts, and findings that point at spoofing or delivery problems.',
    input: { headers: z.string().max(Headers.MAX_INPUT).describe('The raw message headers (the body is ignored)') },
    run: ({ headers }) => {
      const a = Headers.analyze(headers)
      if (!a.headers.length) return fail('no headers found; paste the full header block')
      const hop = (h: Headers.Hop, i: number) => `${i + 1}. ${h.from ?? '?'}${h.fromIp && !(h.from ?? '').includes(h.fromIp) ? ` [${h.fromIp}]` : ''} → ${h.by ?? '?'}${h.with ? ` (${h.with})` : ''}${h.delay !== undefined ? `, +${Math.round(h.delay)}s` : ''}`
      return lines(
        ...a.summary.map((x) => `${x.label}: ${x.value}`),
        '', `Hops (oldest first)${a.totalSeconds !== undefined ? `, ${Math.round(a.totalSeconds)}s in all` : ''}:`, ...a.hops.map(hop),
        ...(a.auth.length ? ['', 'Authentication:', ...a.auth.map((x) => `- ${x.method}: ${x.result}${Object.keys(x.props).length ? ` (${Object.entries(x.props).map(([k, v]) => `${k}=${v}`).join(', ')})` : ''}`)] : []),
        '', 'Findings:', ...a.findings.map((f) => `- ${f.level.toUpperCase()}: ${f.text}`),
      )
    },
  }),
  tool({
    name: 'decode_certificate',
    slug: 'ssl-certificate-csr-toolkit',
    title: 'Certificate and CSR decoder',
    description: 'Decodes PEM certificates and certificate signing requests (one or a chain): subject, issuer, validity and days left, key type and size, signature algorithm, SANs, key usage, basic constraints, SHA-256 fingerprint, and warnings (expired, weak key, SHA-1, missing SANs). Private keys are refused, never read.',
    input: { pem: z.string().max(200_000).describe('One or more -----BEGIN CERTIFICATE----- or CERTIFICATE REQUEST----- blocks') },
    run: async ({ pem }) => {
      const r = Cert.decodeAll(pem)
      if (r.privateKey) return fail('that includes a private key; remove it and never share it')
      if (!r.items.length) return fail(r.errors.join('; ') || 'no PEM blocks found')
      const day = (d?: Date) => (d ? d.toISOString().slice(0, 10) : '?')
      const out: string[] = []
      for (const [i, d] of r.items.entries()) {
        const left = d.notAfter ? Math.floor((d.notAfter.getTime() - Date.now()) / 86_400_000) : undefined
        out.push(
          `## ${i + 1}. ${d.kind === 'csr' ? 'CSR' : 'Certificate'}: ${d.subject}`,
          ...(d.issuer ? [`Issuer: ${d.issuer}${d.selfSigned ? ' (self-signed)' : ''}`] : []),
          ...(d.notAfter ? [`Valid: ${day(d.notBefore)} to ${day(d.notAfter)}${left !== undefined ? ` (${left} days left)` : ''}`] : []),
          `Key: ${d.key.detail || `${d.key.algorithm}${d.key.bits ? ` ${d.key.bits}-bit` : ''}`}; signature ${d.signature}`,
          ...(d.serial ? [`Serial: ${d.serial}`] : []),
          ...(d.ext.san.length ? [`SANs: ${d.ext.san.join(', ')}`] : []),
          ...(d.ext.keyUsage.length ? [`Key usage: ${d.ext.keyUsage.join(', ')}`] : []),
          ...(d.ext.eku.length ? [`Extended key usage: ${d.ext.eku.join(', ')}`] : []),
          ...(d.ext.isCA !== undefined ? [`CA: ${d.ext.isCA ? 'yes' : 'no'}${d.ext.pathLen !== undefined ? `, path length ${d.ext.pathLen}` : ''}`] : []),
          `SHA-256 fingerprint: ${await Cert.fingerprint(d.der)}`,
          ...d.findings.map((f) => `- ${f.level.toUpperCase()}: ${f.text}`), '',
        )
      }
      return lines(...out, ...(r.errors.length ? ['Not read:', ...r.errors.map((e) => `- ${e}`)] : []))
    },
  }),
  tool({
    name: 'build_csr',
    slug: 'ssl-certificate-csr-toolkit',
    title: 'CSR request builder',
    description: 'Writes the OpenSSL config and command, and a Windows certreq INF, to create a private key and certificate signing request with SANs (key made on your machine; nothing secret passes through here), with warnings for common mistakes.',
    input: {
      cn: z.string().min(1).max(253).describe('Common name, e.g. www.contoso.com'), sans: z.string().max(4000).default('').describe('Extra names, comma or space separated'),
      o: z.string().max(200).default(''), l: z.string().max(200).default(''), st: z.string().max(200).default(''), c: z.string().max(2).default('').describe('Two-letter country code'),
      key: z.enum(['rsa2048', 'rsa3072', 'rsa4096', 'p256', 'p384']).default('rsa2048'), file: z.string().max(100).default('').describe('File name stem; defaults from the common name'),
    },
    run: (a) => {
      const i = { ...a, file: (a.file as string) || String(a.cn).replace(/[^a-z0-9.-]/gi, '_') } as Cert.CsrInput
      const w = Cert.csrWarnings(i)
      return lines(`Names: ${Cert.sanList(i).join(', ')}`, ...(w.length ? ['', 'Warnings:', ...w.map((x) => `- ${x}`)] : []), '', `# ${i.file}.cnf`, Cert.opensslConfig(i), '', '# OpenSSL', Cert.opensslCommand(i), '', `# ${i.file}.inf (Windows: certreq -new ${i.file}.inf ${i.file}.csr)`, Cert.certreqInf(i))
    },
  }),
  tool({
    name: 'build_security_headers',
    slug: 'security-header-builder',
    title: 'HTTP security header builder',
    description: `Writes HTTP security headers (HSTS, Content-Security-Policy or report-only, frame-ancestors / X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP, CORP, COEP) as config for ${SecHeaders.SERVERS.map((x) => x.label).join(', ')}, with warnings. Unset fields keep the web tool's example values.`,
    input: {
      server: z.enum(SecHeaders.SERVERS.map((x) => x.key) as [string, ...string[]]).default('nginx'),
      ...optionsFrom(Object.fromEntries(Object.entries(SecHeaders.SAMPLE).filter(([k]) => k !== 'server')), { frameAncestors: ['none', 'self', 'custom'], referrer: SecHeaders.REFERRER, xfo: ['DENY', 'SAMEORIGIN', 'off'], corp: ['off', 'same-origin', 'same-site'] }, { permissions: `Features to disable, comma separated: ${SecHeaders.PERMISSION_FEATURES.join(', ')}`, scriptSrc: 'Extra script sources, space separated' }),
    },
    run: ({ server, ...a }) => {
      const o = merged(SecHeaders.SAMPLE as unknown as SecHeaders.HeaderOpts, a)
      const { headers, warnings } = SecHeaders.buildHeaders(o)
      const file = SecHeaders.SERVERS.find((x) => x.key === server)!.file
      return lines(`# ${file}`, SecHeaders.render(server as SecHeaders.Server, headers), ...(warnings.length ? ['', 'Warnings:', ...warnings.map((x) => `- ${x}`)] : []))
    },
  }),
  tool({
    name: 'translate_firewall_rule',
    slug: 'firewall-rule-translator',
    title: 'Firewall rule translator',
    description: `Writes one firewall rule (allow or deny, direction, protocol, sources, destinations, ports, logging, optional port-forward NAT) for ${Fw.TARGETS.map((t) => t.label).join(', ')}. Unset fields keep the web tool's example rule.`,
    input: {
      targets: z.array(z.enum(Fw.TARGETS.map((t) => t.key) as [string, ...string[]])).optional().describe('Leave out for all'),
      ...optionsFrom(Fw.DEFAULTS, { action: ['allow', 'deny'], direction: ['in', 'out'], scope: ['host', 'gateway'], proto: ['tcp', 'udp', 'icmp', 'any'] }, { src: 'IPv4 addresses or CIDRs, comma separated, or any', ports: 'e.g. "443, 8000-8100"', scope: 'host = the machine’s own firewall; gateway = traffic passing through' }),
    },
    run: ({ targets, ...a }) => {
      const r = merged(Fw.DEFAULTS, a)
      const bad = Object.entries(Fw.validate(r))
      if (bad.length) return fail(bad.map(([k, v]) => `${k}: ${v}`).join('; '))
      const want = (targets as string[] | undefined) ?? Fw.TARGETS.map((t) => t.key)
      return lines(...Fw.TARGETS.filter((t) => want.includes(t.key)).flatMap((t) => [`## ${t.label}`, t.fn(r), '']))
    },
  }),
  tool({
    name: 'find_entra_role',
    slug: 'entra-role-finder',
    title: 'Least-privilege Entra ID role finder',
    description: `Finds the least-privileged Microsoft Entra ID admin role for a task (reset passwords, manage Conditional Access, read sign-in logs, manage apps and more), with alternatives, whether the role is privileged, and optionally the PowerShell to make a user eligible for it in PIM. Areas: ${EntraRoles.AREAS.join(', ')}.`,
    input: { task: z.string().max(200).describe('What the admin needs to do, e.g. "reset passwords"'), area: z.string().max(100).default('all'), pimFor: z.string().max(200).default('').describe('Optional UPN to write a PIM eligibility command for the first match') },
    run: ({ task, area, pimFor }) => {
      const hits = searchLoose(task, (q) => EntraRoles.search(q, area), (t) => `${t.area} ${t.task} ${t.least} ${t.alternatives.join(' ')} ${t.note ?? ''}`, EntraRoles.TASKS.filter((t) => area === 'all' || t.area === area)).slice(0, 6)
      if (!hits.length) return fail('no matching task; try other words')
      const role = (n: string) => { const r = EntraRoles.ROLES[n]; return r ? `${n}${r.privileged ? ' (privileged)' : ''}: ${r.scope}` : n }
      return lines(
        ...hits.flatMap((t) => [`## ${t.task} (${t.area})`, `Least privilege: ${role(t.least)}`, ...(t.alternatives.length ? [`Also works: ${t.alternatives.join(', ')}`] : []), ...(t.note ? [`Note: ${t.note}`] : []), '']),
        ...(pimFor ? [`# Make ${pimFor} eligible for ${hits[0]!.least} in PIM`, EntraRoles.pimCommand(hits[0]!.least, pimFor)] : []),
      )
    },
  }),
  tool({
    name: 'find_graph_permission',
    slug: 'graph-permission-finder',
    title: 'Microsoft Graph permission finder',
    description: `Finds the least-privileged Microsoft Graph permission for an API call (delegated and application), whether it needs admin consent, the Graph PowerShell cmdlet, and the Connect-MgGraph line for the calls found. Areas: ${GraphPerms.AREAS.join(', ')}.`,
    input: { query: z.string().max(200).describe('What you want to do or the endpoint, e.g. "list users" or "/groups"'), area: z.string().max(100).default('all'), type: z.enum(['delegated', 'application']).default('delegated') },
    run: ({ query, area, type }) => {
      const hits = searchLoose(query, (q) => GraphPerms.search(q, area), (c) => `${c.area} ${c.what} ${c.path} ${c.cmdlet}`, GraphPerms.CALLS.filter((c) => area === 'all' || c.area === area)).slice(0, 8)
      if (!hits.length) return fail('no matching call; try other words')
      const t = type as 'delegated' | 'application'
      return lines(
        ...hits.flatMap((c) => {
          const perm = c[t]
          return [`## ${c.what} (${c.area})`, `${c.method} ${c.path}`, `${t === 'delegated' ? 'Delegated' : 'Application'}: ${perm ?? 'not available'}${perm && GraphPerms.needsAdminConsent(perm, t) ? ' (needs admin consent)' : ''}`, `Other type: ${c[t === 'delegated' ? 'application' : 'delegated'] ?? 'not available'}`, `PowerShell: ${c.cmdlet}`, ...(c.note ? [`Note: ${c.note}`] : []), '']
        }),
        '# Connect', GraphPerms.connect(hits, t),
      )
    },
  }),
  tool({
    name: 'build_linux_acl',
    slug: 'linux-acl-builder',
    title: 'Linux ACL (setfacl) builder',
    description: 'Writes setfacl and getfacl commands for POSIX ACLs on a file or folder (add, remove or replace entries, recursive, default ACLs for new files, capital X), shows the resulting getfacl view, and explains a pasted getfacl output.',
    input: {
      path: z.string().max(1000).default('/srv/projects'),
      entries: z.string().max(4000).default('user:alice:rwX,group:auditors:rX').describe('kind:name:perm, comma separated; kinds user, group, mask, other, owner, owning-group; perm from r w x X; add :d for a default entry'),
      action: z.enum(['modify', 'remove', 'set']).default('modify'), recursive: z.boolean().default(true), withDefaults: z.boolean().default(true), dirs: z.boolean().default(true).describe('The path is a directory'),
      owner: z.string().max(100).default('root'), group: z.string().max(100).default('staff'), mode: z.string().regex(/^[0-7]{3,4}$/).default('750'),
      explain: z.string().max(20_000).optional().describe('A getfacl output to explain instead'),
    },
    run: (a) => {
      if (typeof a.explain === 'string' && a.explain.trim()) return lines(...Acl.explainGetfacl(a.explain).map((x) => `${x.line}  →  ${x.meaning}`))
      const entries = Acl.decode(String(a.entries))
      const o = { path: String(a.path), recursive: !!a.recursive, action: a.action as Acl.Opts['action'], withDefaults: !!a.withDefaults, dirs: !!a.dirs }
      const issues = Acl.check(entries, o)
      if (hasErrors(issues)) return lines(...issueLines(issues))
      return lines('# Commands', Acl.commands(entries, o), '', '# getfacl afterwards', Acl.preview(entries, { owner: String(a.owner), group: String(a.group), mode: String(a.mode) }, o), '', ...issueLines(issues))
    },
  }),
  tool({
    name: 'build_m365_powershell',
    slug: 'powershell-admin-builder',
    title: 'Microsoft 365 PowerShell script builder',
    description: `Writes a ready-to-run PowerShell script for a Microsoft 365 admin task (Exchange Online, Microsoft Graph, Teams, SharePoint Online, Security & Compliance): connect with the right module and scopes, the cmdlets with your values, -WhatIf where it applies. Call with only "task" set to an unknown value to list tasks. Tasks: ${PsAdmin.TASKS.map((t) => t.key).join(', ')}.`,
    input: {
      task: z.string().max(100).describe('Task key'),
      values: z.record(z.string(), z.string().max(4000)).default({}).describe('Field values by key; the error lists the fields a task needs'),
      remove: z.boolean().default(false).describe('Remove instead of add, where the task supports it'), whatIf: z.boolean().default(true),
    },
    run: ({ task, values, remove, whatIf }) => {
      const t = PsAdmin.TASKS.find((x) => x.key === task)
      if (!t) { const m = PsAdmin.searchTasks(String(task)).slice(0, 10); return fail(`unknown task. ${m.length ? `Closest: ${m.map((x) => `${x.key} (${x.label})`).join('; ')}` : `Tasks: ${PsAdmin.TASKS.map((x) => x.key).join(', ')}`}`) }
      const v = values as Record<string, string>
      const bad = Object.entries(PsAdmin.validate(t, v))
      if (bad.length) return fail(`${bad.map(([k, m]) => `${k}: ${m}`).join('; ')}. Fields: ${t.fields.map((f) => `${f.key}${f.optional ? ' (optional)' : ''} = ${f.label}${f.options ? ` [${f.options.map((o) => o.value).join('|')}]` : ''}`).join('; ')}`)
      return PsAdmin.buildScript(t, v, { remove: !!remove && !!t.removable, whatIf: !!whatIf })
    },
  }),
  tool({
    name: 'build_copy_command',
    slug: 'robocopy-rsync-builder',
    title: 'Robocopy and rsync command builder',
    description: 'Writes a robocopy (Windows) or rsync (Linux, macOS) command for copying, mirroring or moving folders, with retries, threads, exclusions, logging, SSH options and a dry run, explains every flag, and warns about mirrors that delete. Unset fields keep the web tool’s example values.',
    input: {
      tool: z.enum(['robocopy', 'rsync']).default('robocopy'),
      robocopy: z.object({ src: z.string().max(1000), dst: z.string().max(1000), files: z.string().max(500), mode: z.enum(['copy', 'mirror', 'move', 'top']), emptyDirs: z.boolean(), restart: z.enum(['none', 'Z', 'B', 'ZB']), threads: z.number().int().min(0).max(128), retries: z.number().int().min(0).max(1000), wait: z.number().int().min(0).max(3600), copyAll: z.boolean(), dirTimestamps: z.boolean(), excludeDirs: z.string().max(2000), excludeFiles: z.string().max(2000), skipJunctions: z.boolean(), skipOlder: z.boolean(), fft: z.boolean(), dryRun: z.boolean(), log: z.string().max(1000), appendLog: z.boolean(), tee: z.boolean() }).partial().default({}),
      rsync: z.object({ src: z.string().max(1000), dst: z.string().max(1000), contents: z.boolean(), archive: z.boolean(), verbose: z.boolean(), human: z.boolean(), compress: z.boolean(), progress: z.boolean(), del: z.boolean(), dryRun: z.boolean(), checksum: z.boolean(), perms: z.boolean(), sshPort: z.number().int().min(1).max(65535), sshKey: z.string().max(1000), bwlimit: z.number().int().min(0), excludes: z.string().max(2000), backupDir: z.string().max(1000) }).partial().default({}),
    },
    run: ({ tool: which, robocopy, rsync }) => {
      const S = Copy.SAMPLE
      const b = which === 'rsync'
        ? Copy.buildRsync(merged<Copy.RsyncOpts>({ src: S.sSrc, dst: S.sDst, contents: S.sContents, archive: S.sArchive, verbose: S.sVerbose, human: S.sHuman, compress: S.sCompress, progress: S.sProgress, del: S.sDel, dryRun: S.sDry, checksum: S.sChecksum, perms: S.sPerms, sshPort: S.sPort, sshKey: S.sKey, bwlimit: S.sBw, excludes: S.sEx, backupDir: S.sBackup }, rsync as Record<string, unknown>))
        : Copy.buildRobocopy(merged<Copy.RoboOpts>({ src: S.rSrc, dst: S.rDst, files: S.rFiles, mode: S.rMode as Copy.RoboOpts['mode'], emptyDirs: S.rEmpty, restart: S.rRestart as Copy.RoboOpts['restart'], threads: S.rThreads, retries: S.rRetries, wait: S.rWait, copyAll: S.rCopyAll, dirTimestamps: S.rDirTs, excludeDirs: S.rXd, excludeFiles: S.rXf, skipJunctions: S.rXj, skipOlder: S.rXo, fft: S.rFft, dryRun: S.rDry, log: S.rLog, appendLog: S.rAppend, tee: S.rTee }, robocopy as Record<string, unknown>))
      return lines(b.command, '', 'Flags:', ...b.flags.map((f) => `- ${f.flag}: ${f.meaning}`), ...(b.warnings.length ? ['', 'Warnings:', ...b.warnings.map((w) => `- ${w}`)] : []))
    },
  }),
  /* ---------------------------------------------------------------- Cost and sizing (MCP batch 3) */
  tool({
    name: 'size_virtualisation_hosts',
    slug: 'vm-rightsizing-calculator',
    title: 'Virtualisation host sizing',
    description: 'Works out how many hypervisor hosts a set of VMs needs (by CPU, RAM and storage, with right-sizing from real utilisation, overcommit ratios, headroom and N+x spares), and the physical cores to license for Windows Server and VMware. Unset fields keep the web tool’s example estate.',
    input: optionsFrom(Rightsize.DEFAULTS, {}, { cpuUtil: 'Average peak CPU % across VMs', ramUtil: '% of allocated RAM in use', ratio: 'vCPU per physical core', headroom: '% kept free', spares: 'Spare hosts (N+x)', hostStorageTB: 'Usable storage per host for HCI; 0 = external storage' }),
    run: (a) => {
      const r = Rightsize.size(merged(Rightsize.DEFAULTS, a))
      return lines(
        `Hosts: ${r.total} (${r.hosts} for the load + spares), limited by ${r.bound}`,
        `Needed after right-sizing: ${num(r.vcpus)} vCPU, ${num(r.ramGB)} GB RAM`,
        `Hosts by CPU ${r.byCpu}, by RAM ${r.byRam}${r.byStorage ? `, by storage ${r.byStorage}` : ''}`,
        `Use per host at that size: CPU ${num(r.cpuUsePct)}%, RAM ${num(r.ramUsePct)}%; about ${num(r.vmsPerHost)} VMs per host`,
        `Physical cores: ${num(r.physCores)}; to license: Windows Server ${num(r.windowsCores)} cores, VMware ${num(r.vmwareCores)} cores`,
      )
    },
  }),
  tool({
    name: 'compare_reservations',
    slug: 'reservation-breakeven',
    title: 'Reserved instance and savings plan break-even',
    description: 'Compares on-demand, 1-year and 3-year commitments (reserved instances or savings plans) for an hourly price: cost over the term, effective hourly rate, saving, and the minimum usage at which each commitment pays off. Discounts are what you enter; check your provider’s price for the instance.',
    input: optionsFrom(Reservation.DEFAULTS, {}, { hourly: 'On-demand price per instance hour', discount1: '% off for 1 year', discount3: '% off for 3 years', upfrontPct: '% paid up front', expectedUse: '% of hours it will actually run' }),
    run: (a) => {
      const opts = Reservation.compare(merged(Reservation.DEFAULTS, a))
      return lines('Compared over 3 years:', ...opts.map((o) => `${o.name}: ${usd(o.costOverTerm)}${o.upfront ? ` (${usd(o.upfront)} up front)` : ''}, effective ${'$'}${o.effectiveHourly.toFixed(4)}/h${o.key !== 'od' ? `, saves ${usd(o.savingVsOd)}, pays off above ${num(o.breakEvenUse)}% use` : ''}`))
    },
  }),
  tool({
    name: 'compare_vmware_exit',
    slug: 'vmware-exit-calculator',
    title: 'VMware exit cost comparison',
    description: `Compares the cost of staying on VMware (VCF or VVF per-core subscriptions, at least 16 cores per CPU) with moving to Hyper-V, Proxmox VE or the cloud over a number of years: licences, hardware refresh, migration effort and training. List prices last checked ${VmwareExit.LAST_CHECKED}; enter your own quotes where you have them.`,
    input: optionsFrom(VmwareExit.DEFAULTS, { bundle: ['vcf', 'vvf'], proxmoxTier: Object.keys(VmwareExit.PROXMOX_EUR) }, { vmwarePrice: 'USD per core per year; 0 = list price', cloudVcpuMonth: 'USD per vCPU per month after reservations' }),
    run: (a) => {
      const i = merged(VmwareExit.DEFAULTS, a)
      const opts = VmwareExit.calculate(i)
      const best = VmwareExit.cheapest(opts)
      const c = VmwareExit.vmwareCores(i)
      return lines(
        `Over ${i.years} years (prices last checked ${VmwareExit.LAST_CHECKED}). VMware cores billed: ${c.billable}${c.reason ? ` (${c.reason})` : ''}.`, '',
        ...opts.flatMap((o) => [`## ${o.name}: ${usd(o.total)}${o.key === best.key ? ' (cheapest)' : ''}`, `${usd(o.perYear)} a year plus ${usd(o.oneOff)} one-off`, ...o.lines.map((l) => `- ${l.label}: ${usd(l.amount)}`), ...o.notes.map((n) => `Note: ${n}`), '']),
      )
    },
  }),
  tool({
    name: 'compare_cloud_onprem_tco',
    slug: 'cloud-vs-onprem-tco',
    title: 'Cloud vs on-premises TCO',
    description: 'Projects the year-by-year and cumulative total cost of running workloads on-premises (servers and refresh, power with PUE, space, support, licences, network, staff) against the cloud (compute with commitment discounts, storage, egress, support, licences, migration, staff), and the year one becomes cheaper. Unset fields keep the web tool’s example.',
    input: optionsFrom(Tco.DEFAULTS),
    run: (a) => {
      const ys = Tco.project(merged(Tco.DEFAULTS, a))
      const x = Tco.crossover(ys)
      const last = ys[ys.length - 1]!
      return lines(
        ...ys.map((y) => `Year ${y.year}: on-premises ${usd(y.onPrem)} (total ${usd(y.onPremCum)}), cloud ${usd(y.cloud)} (total ${usd(y.cloudCum)})`), '',
        `After ${last.year} years: ${last.cloudCum < last.onPremCum ? `cloud is cheaper by ${usd(last.onPremCum - last.cloudCum)}` : `on-premises is cheaper by ${usd(last.cloudCum - last.onPremCum)}`}.`,
        x ? `The cumulative totals cross in year ${x.year}; ${x.cheaper === 'cloud' ? 'cloud' : 'on-premises'} is cheaper from then.` : 'The cumulative totals don’t cross in this period.',
      )
    },
  }),
  tool({
    name: 'estimate_shutdown_savings',
    slug: 'dev-test-shutdown-savings',
    title: 'Dev/test shutdown schedule savings',
    description: 'Works out what switching dev and test VMs off outside working hours saves, and writes the Azure auto-shutdown/automation and AWS Instance Scheduler set-up for the schedule.',
    input: optionsFrom(Shutdown.DEFAULTS, {}, { hourly: 'Compute price per VM hour', storageMonthly: 'Disk cost per VM per month (still paid when off)', start: 'HH:MM', end: 'HH:MM', days: '1-5 = Monday to Friday, 1-6, or 0-6', tz: 'IANA time zone', currency: 'Symbol for the output' }),
    run: (a) => {
      const i = merged(Shutdown.DEFAULTS, a)
      const bad = Shutdown.check(i)
      if (bad.length) return fail(bad.map((x) => `${x.field}: ${x.msg}`).join('; '))
      const r = Shutdown.calc(i)
      const m = (n: number) => `${i.currency}${Math.round(n).toLocaleString('en-GB')}`
      const st = Shutdown.setup(i) as unknown
      return lines(`On ${num(r.onHoursWeek)} hours a week, off ${num(r.offHoursWeek)}.`, `Monthly: ${m(r.before)} always on → ${m(r.after)} on the schedule; saves ${m(r.monthlySaving)} a month, ${m(r.annualSaving)} a year (${num(r.savingPct)}%).`, '', typeof st === 'string' ? st : Object.entries(st as Record<string, string>).map(([k, v]) => `## ${k === 'aws' ? 'AWS' : k === 'azure' ? 'Azure' : k}\n${v}`).join('\n\n'))
    },
  }),
  tool({
    name: 'plan_storage_tiering',
    slug: 'storage-lifecycle-savings',
    title: 'Storage lifecycle tiering savings',
    description: 'Estimates what moving ageing object storage to cool, cold and archive tiers saves on Azure Blob or Amazon S3 (with retrieval costs), and writes the lifecycle policy JSON and the command to apply it.',
    input: optionsFrom(Tiering.DEFAULTS, { cloud: ['azure', 'aws'] }, { pct0_30: '% of data 0–30 days old', pct30_90: '% 30–90 days', pct90_180: '% 90–180 days', pct180: '% older than 180 days', readPctCold: '% of tiered data read back each month', deleteAfter: 'Days; 0 = keep' }),
    run: (a) => {
      const i = merged(Tiering.DEFAULTS, a)
      const bad = Tiering.check(i)
      if (bad.length) return fail(bad.map((x) => `${x.field}: ${x.msg}`).join('; '))
      const r = Tiering.calc(i)
      const m = (n: number) => `${'$'}${Math.round(n).toLocaleString('en-US')}`
      return lines(`Monthly: ${m(r.before)} all hot → ${m(r.after)} tiered (${m(r.storage)} storage + ${m(r.retrieval)} retrieval); saves ${m(r.monthlySaving)} a month, ${m(r.annualSaving)} a year (${num(r.pct)}%).`, `Data by tier (GB): ${Object.entries(r.byTier).map(([k, v]) => `${k} ${num(v)}`).join(', ')}`, '', '# Lifecycle policy', Tiering.policy(i), '', '# Apply', Tiering.applyCommand(i))
    },
  }),
  tool({
    name: 'estimate_backup_storage',
    slug: 'backup-retention-calculator',
    title: 'Backup storage and retention calculator',
    description: 'Estimates backup repository size for a retention scheme (simple days or GFS daily/weekly/monthly/yearly, full copies or block clone), with data reduction, growth, an offsite copy, and how long full and incremental backups take over a link.',
    input: optionsFrom(BackupCalc.DEFAULTS, { scheme: ['simple', 'gfs'], storage: ['full-copies', 'block-clone'] }, { changePct: 'Daily change, % of data', reduction: 'Compression and dedupe ratio, e.g. 2 halves it', mbps: 'Link speed in Mbit/s', linkEfficiency: '% of the link usable' }),
    run: (a) => {
      const r = BackupCalc.estimate(merged(BackupCalc.DEFAULTS, a))
      return lines(`Repository: ${num(r.totalTB, 1)} TB for ${r.points} restore points (full ${num(r.fullTB, 1)} TB, each incremental ${num(r.incTB, 2)} TB); plus ${num(r.growthTB, 1)} TB a year from growth.`, ...r.breakdown.map((b) => `- ${b.label}: ${num(b.tb, 1)} TB`), `Transfer: a full takes ${BackupCalc.fmtHours(r.fullHours)}, an incremental ${BackupCalc.fmtHours(r.incHours)}.`)
    },
  }),
  tool({
    name: 'estimate_egress_cost',
    slug: 'egress-cost-estimator',
    title: 'Cloud data transfer (egress) cost',
    description: `Estimates monthly data transfer charges on AWS and Azure: internet egress (tiered), cross-zone, inter-region and NAT gateway processing. Prices last checked ${EgressCalc.LAST_CHECKED}.`,
    input: { internetTB: z.number().min(0).max(100_000).default(20), crossZoneTB: z.number().min(0).max(100_000).default(10), interRegionTB: z.number().min(0).max(100_000).default(2), otherContinent: z.boolean().default(false), natTB: z.number().min(0).max(100_000).default(5) },
    run: (f) => lines(`Monthly, prices last checked ${EgressCalc.LAST_CHECKED}:`, ...(['aws', 'azure'] as const).map((p) => { const r = EgressCalc.monthly(p, f as EgressCalc.Flows); return `${p === 'aws' ? 'AWS' : 'Azure'}: ${usd(r.total)} (internet ${usd(r.internet)}, cross-zone ${usd(r.crossZone)}, inter-region ${usd(r.interRegion)}, NAT ${usd(r.nat)})` })),
  }),
  tool({
    name: 'estimate_llm_cost',
    slug: 'llm-cost-estimator',
    title: 'LLM API cost estimator',
    description: `Estimates monthly LLM API cost per model (Anthropic, OpenAI, Google) from tokens per request, cached share, requests per day and batch use, cheapest first. List prices last checked ${LlmCost.LAST_CHECKED}.`,
    input: { inputTokens: z.number().int().min(0).max(10_000_000).default(3000), outputTokens: z.number().int().min(0).max(1_000_000).default(400), cachedPct: z.number().min(0).max(100).default(60), requestsPerDay: z.number().min(0).max(100_000_000).default(2000), daysPerMonth: z.number().min(1).max(31).default(30), batch: z.boolean().default(false), providers: z.array(z.enum(['Anthropic', 'OpenAI', 'Google'])).optional() },
    run: ({ providers, ...u }) => {
      const want = (providers as string[] | undefined) ?? ['Anthropic', 'OpenAI', 'Google']
      const rows = LlmCost.compareAll(LlmCost.MODELS.filter((m) => want.includes(m.provider)), u as LlmCost.Usage).sort((x, y) => x.monthly - y.monthly)
      return lines(`Per month, list prices last checked ${LlmCost.LAST_CHECKED}:`, ...rows.map((e) => `- ${e.model.provider} ${e.model.name}: ${LlmCost.formatUsd(e.monthly)} a month (${LlmCost.formatUsd(e.perRequest)} per request)${e.longContext ? ', long-context pricing' : ''}`))
    },
  }),
  tool({
    name: 'estimate_llm_vram',
    slug: 'llm-vram-calculator',
    title: 'Local LLM VRAM calculator',
    description: `Works out the GPU memory a local LLM needs (weights at a quantisation, KV cache for the context and batch, overhead), whether it fits a GPU and roughly how fast it runs. Models: ${LlmVram.MODELS.map((m) => m.key).join(', ')}. GPUs: ${LlmVram.GPUS.map((g) => g.key).join(', ')}.`,
    input: { model: z.enum(LlmVram.MODELS.map((m) => m.key) as [string, ...string[]]).default(LlmVram.DEFAULTS.model), quant: z.enum(LlmVram.QUANTS.map((q) => q.key) as [string, ...string[]]).default(LlmVram.DEFAULTS.quant), kv: z.enum(Object.keys(LlmVram.KV_BYTES) as [string, ...string[]]).default(LlmVram.DEFAULTS.kv), ctx: z.number().int().min(256).max(10_000_000).default(LlmVram.DEFAULTS.ctx), batch: z.number().int().min(1).max(256).default(1), gpu: z.enum(LlmVram.GPUS.map((g) => g.key) as [string, ...string[]]).default(LlmVram.DEFAULTS.gpu), gpus: z.number().int().min(1).max(16).default(1) },
    run: (a) => {
      const m = LlmVram.MODELS.find((x) => x.key === a.model)!
      const i: LlmVram.Inputs = { ...LlmVram.DEFAULTS, model: m.key, params: m.params, layers: m.kvLayers ?? m.layers, kvHeads: m.kvHeads, headDim: m.headDim, quant: String(a.quant), kv: String(a.kv), ctx: Math.min(Number(a.ctx), m.ctx), batch: Number(a.batch), gpu: String(a.gpu), gpus: Number(a.gpus) }
      const g = LlmVram.GPUS.find((x) => x.key === i.gpu)!
      const e = LlmVram.memory(i)
      const f = LlmVram.fit(e, i, m.active, g, i.gpus)
      const need = LlmVram.gpusNeeded(e, g)
      return lines(
        `${m.name} at ${i.quant}, ${num(i.ctx)} tokens of context${i.batch > 1 ? `, batch ${i.batch}` : ''}:`,
        `Memory: ${num(e.total, 1)} GB (weights ${num(e.weights, 1)}, KV cache ${num(e.kv, 1)}, overhead ${num(e.overhead, 1)})`,
        `${i.gpus} × ${g.name} (${g.vram} GB): ${f.fits ? `fits with ${num(f.headroom, 1)} GB spare` : `doesn’t fit${need ? `; needs ${need} of them` : ''}`}${f.tps ? `, about ${num(f.tps)} tokens/s (${LlmVram.speedLabel(f.tps)})` : ''}`,
        `Longest context that fits: ${num(LlmVram.maxContext(i, g, i.gpus))} tokens`,
        ...LlmVram.warnings(i, m, e, g).map((w) => `- ${w}`), `Licence: ${m.licence}`,
      )
    },
  }),
  tool({
    name: 'count_tokens',
    slug: 'token-counter',
    title: 'Token counter and context window check',
    description: `Estimates how many tokens a text is for a model family (an estimate within about ±15%; the answer says how to count exactly), whether it fits a context window with an output reserve, and the cost per call and per batch. Families: ${Tokens.FAMILIES.map((f) => f.key).join(', ')}.`,
    input: { text: z.string().max(2_000_000), family: z.enum(Tokens.FAMILIES.map((f) => f.key) as [string, ...string[]]).default('openai'), window: z.number().int().min(1000).max(10_000_000).default(200_000), output: z.number().int().min(0).max(1_000_000).default(4000), inPrice: z.number().min(0).default(3).describe('USD per million input tokens'), outPrice: z.number().min(0).default(15).describe('USD per million output tokens'), calls: z.number().int().min(0).default(1000) },
    run: ({ text, ...a }) => {
      const s = { ...Tokens.DEFAULTS, ...a } as Tokens.Inputs
      const b = Tokens.budget([{ name: 'Text', text }], s)
      const fam = Tokens.FAMILIES.find((f) => f.key === s.family)!
      const st = Tokens.stats(text)
      return lines(`About ${Tokens.fmt(b.input)} tokens for ${fam.label} (range ${Tokens.fmt(b.low)}–${Tokens.fmt(b.high)}); ${num(st.words)} words, ${num(st.chars)} characters.`, `With ${Tokens.fmt(s.output)} reserved for output: ${Tokens.fmt(b.used)} of a ${Tokens.fmt(s.window)} window (${num(b.pct * 100)}%).`, `Cost: ${Tokens.money(b.perCall)} per call, ${Tokens.money(b.perBatch)} for ${num(s.calls)} calls.`, ...Tokens.advice(b, s).map((x) => `- ${x}`), `Exact count: ${fam.exact}.`)
    },
  }),
  tool({
    name: 'convert_vm_size',
    slug: 'vm-size-converter',
    title: 'VM size converter (AWS, Azure, Google Cloud)',
    description: `Finds the closest equivalent VM sizes across AWS, Azure and Google Cloud from a size name (e.g. m6i.xlarge, Standard_D4s_v5, n2-standard-4) or from vCPU and memory. Sizes from each provider’s docs, last checked ${VmSizeData.LAST_CHECKED}; the newest generations aren’t listed yet.`,
    input: { name: z.string().max(100).optional().describe('A size name to convert'), vcpu: z.number().int().min(1).max(1000).optional(), mem: z.number().min(0.5).max(30_000).optional().describe('GiB'), family: z.enum(['any', 'general', 'compute', 'memory', 'burstable']).default('any'), arch: z.enum(['any', 'x86', 'arm']).default('any') },
    run: ({ name, vcpu, mem, family, arch }) => {
      let q: VmSizes.Query
      let from = ''
      if (name) {
        const p = VmSizes.parseName(String(name))
        if (!p) return fail(`couldn’t read “${name}” as an AWS, Azure or Google Cloud size`)
        q = { vcpu: p.vcpu, mem: p.mem, family: p.family, arch: p.arch, burstable: p.family === 'burstable' }
        from = `${p.name}: ${p.vcpu} vCPU, ${p.mem} GiB, ${VmSizeData.FAMILY_LABEL[p.family]}, ${p.arch}${p.exact ? '' : ' (read from the name)'}`
      } else {
        if (!vcpu || !mem) return fail('give a size name, or vcpu and mem')
        const fam = family === 'any' ? VmSizes.familyFor(Number(vcpu), Number(mem)) : family
        q = { vcpu: Number(vcpu), mem: Number(mem), family: fam as VmSizes.Query['family'], arch: arch as VmSizes.Query['arch'], burstable: fam === 'burstable' }
        from = `${vcpu} vCPU, ${mem} GiB`
      }
      return lines(from, '', ...(['aws', 'azure', 'gcp'] as const).flatMap((c) => [`## ${VmSizeData.CLOUD_LABEL[c]}`, ...VmSizes.matches(q, c).map((m) => `- ${m.name}: ${m.vcpu} vCPU, ${m.mem} GiB, ${m.arch}${m.fits ? '' : ', smaller than asked'}${m.delta ? ` (${m.delta.toLowerCase()})` : ''}`), '']))
    },
  }),
  tool({
    name: 'size_ups',
    slug: 'ups-runtime-estimator',
    title: 'UPS sizing and runtime',
    description: 'Sizes a UPS (watts with headroom, VA at the power factor, the next standard size) for a list of devices, and estimates battery runtime with inverter losses, usable depth, battery age and high-load (Peukert) effects.',
    input: {
      devices: z.array(z.object({ name: z.string().max(100), watts: z.number().min(0).max(100_000), qty: z.number().int().min(1).max(1000).default(1) })).min(1).max(100),
      pf: z.number().min(0.5).max(1).default(0.9).describe('UPS power factor'), headroomPct: z.number().min(0).max(200).default(25),
      volts: z.number().min(0).max(1000).default(12).describe('Battery voltage'), ah: z.number().min(0).max(10_000).default(9).describe('Battery amp-hours'), batteries: z.number().int().min(0).max(1000).default(2),
      ageFactor: z.number().min(0.3).max(1).default(1).describe('1 = new; 0.8 = about 3 years old'),
    },
    run: ({ devices, pf, headroomPct, volts, ah, batteries, ageFactor }) => {
      const load = Ups.totalWatts(devices as Ups.Device[])
      const s = Ups.sizeUps(load, Number(pf), Number(headroomPct))
      const wh = Ups.batteryWh(Number(volts), Number(ah), Number(batteries))
      const mins = Ups.runtimeMinutes(load, wh, { ageFactor: Number(ageFactor) })
      return lines(`Load: ${num(load)} W`, `UPS: at least ${num(s.minW)} W / ${num(s.minVA)} VA with ${headroomPct}% headroom; ${s.suggestedVA ? `next standard size ${num(s.suggestedVA)} VA` : 'larger than the standard sizes listed; split the load or use a modular UPS'}`, wh ? `Runtime on ${batteries} × ${volts} V ${ah} Ah (${num(wh)} Wh): about ${num(mins)} minutes` : 'Add battery details for a runtime estimate.')
    },
  }),
  tool({
    name: 'format_sql',
    slug: 'sql-formatter',
    title: 'SQL formatter',
    description: `Formats or minifies SQL for ${Object.values(Sql.DIALECT_LABEL).join(', ')}. Comments and strings are kept exactly.`,
    input: {
      sql: z.string().max(500_000),
      dialect: z.enum(['tsql', 'postgres', 'mysql']).default('tsql'),
      action: z.enum(['format', 'minify']).default('format'),
      keywordCase: z.enum(['upper', 'lower', 'keep']).default('upper'),
      indent: z.number().int().min(1).max(8).default(4),
      leadingCommas: z.boolean().default(false),
    },
    run: ({ sql, dialect, action, keywordCase, indent, leadingCommas }) => (action === 'minify' ? Sql.minify(sql, dialect) : Sql.format(sql, { dialect, keywordCase, indent, leadingCommas })),
  }),
  tool({
    name: 'diff_text',
    slug: 'config-diff',
    title: 'Config and text diff',
    description: 'Compares two texts as a unified diff, or two JSON/YAML documents key by key (structural: ignores key order and formatting).',
    input: {
      left: z.string().max(2_000_000), right: z.string().max(2_000_000),
      mode: z.enum(['lines', 'structure']).default('lines'),
      ignoreWhitespace: z.boolean().default(false), ignoreCase: z.boolean().default(false), ignoreBlank: z.boolean().default(false), sortLines: z.boolean().default(false),
    },
    run: ({ left, right, mode, ignoreWhitespace, ignoreCase, ignoreBlank, sortLines }) => {
      if (mode === 'structure') {
        const a = Diff.parseStructured(left), b = Diff.parseStructured(right)
        if (!a.ok) return fail(`left isn't valid JSON or YAML: ${a.error}`)
        if (!b.ok) return fail(`right isn't valid JSON or YAML: ${b.error}`)
        const ch = Diff.structuralDiff(a.value, b.value)
        if (!ch.length) return 'No differences.'
        const v = (x: unknown) => JSON.stringify(x)
        return lines(`${ch.length} difference(s):`, ...ch.map((c) => `- ${c.path || '(root)'}: ${c.kind}${c.kind === 'changed' ? ` ${v(c.from)} → ${v(c.to)}` : c.kind === 'added' ? ` ${v(c.to)}` : ` (was ${v(c.from)})`}`))
      }
      const out = Diff.unified(Diff.diffLines(left, right, { ignoreWhitespace, ignoreCase, ignoreBlank, sortLines }))
      return out || 'No differences.'
    },
  }),
  tool({
    name: 'generate_gitignore',
    slug: 'gitignore-generator',
    title: '.gitignore generator',
    description: `Builds a .gitignore from templates, with duplicates removed. Templates: ${GITIGNORE_TEMPLATES.map((t) => `${t.key} (${t.label})`).join(', ')}.`,
    input: { templates: z.array(z.enum(GITIGNORE_TEMPLATES.map((t) => t.key) as [string, ...string[]])).min(1), extra: z.string().default('').describe('Your own rules, one per line') },
    run: ({ templates, extra }) => GitIgnore.gitignore(templates, extra) || fail('nothing to write'),
  }),
  // Batch 4: document builders and planners
  tool({
    name: 'write_adr',
    slug: 'adr-generator',
    title: 'Architecture decision record',
    description: 'Writes an architecture decision record (ADR) in Markdown, in MADR or Nygard format, with a file name and a list of what is still missing.',
    input: {
      title: z.string().min(1).max(200), number: z.number().int().min(0).max(9999).default(1),
      status: z.enum(['Proposed', 'Accepted', 'Rejected', 'Deprecated', 'Superseded']).default('Proposed'),
      date: isoDay, deciders: z.string().default(''), context: z.string().default('').describe('The problem and why a decision is needed'),
      drivers: textList('What matters in the decision'),
      options: z.array(z.object({ name: z.string().min(1), pros: textList('Advantages'), cons: textList('Drawbacks') })).min(1).max(10),
      chosen: z.string().default('').describe('Name of the chosen option; the first one if empty'),
      rationale: z.string().default(''), positive: textList('Good consequences'), negative: textList('Bad consequences'), links: textList('Related documents'),
      supersedes: z.string().default(''), format: z.enum(['madr', 'nygard']).default('madr'),
    },
    run: (a) => {
      const chosen = a.chosen ? a.options.findIndex((o) => o.name.trim().toLowerCase() === a.chosen.trim().toLowerCase()) : 0
      if (chosen < 0) return fail(`chosen "${a.chosen}" isn't one of the options: ${a.options.map((o) => o.name).join(', ')}`)
      const doc: AdrDoc.Adr = {
        number: a.number, title: a.title, status: a.status, date: a.date, deciders: a.deciders, context: a.context, drivers: a.drivers.join('\n'),
        options: a.options.map((o) => ({ name: o.name, pros: o.pros.join('\n'), cons: o.cons.join('\n') })), chosen, rationale: a.rationale,
        positive: a.positive.join('\n'), negative: a.negative.join('\n'), links: a.links.join('\n'), supersedes: a.supersedes,
      }
      const c = AdrDoc.completeness(doc)
      return lines(`File: ${AdrDoc.filename(doc)}`, '', a.format === 'nygard' ? AdrDoc.toNygard(doc) : AdrDoc.toMadr(doc), notes('Still missing:', c.missing) || null)
    },
  }),
  tool({
    name: 'check_raci',
    slug: 'raci-matrix-builder',
    title: 'RACI matrix',
    description: 'Builds a RACI matrix as Markdown or CSV and checks it: exactly one accountable role per task, someone responsible, and no overloaded roles.',
    input: {
      title: z.string().default('RACI matrix'), roles: z.array(z.string().min(1)).min(1).max(20),
      tasks: z.array(z.object({ name: z.string().min(1), codes: z.array(z.enum(['', 'R', 'A', 'A/R', 'C', 'I'])).describe('One code per role, in the same order as roles') })).min(1).max(100),
      format: z.enum(['markdown', 'csv']).default('markdown'),
    },
    run: ({ title, roles, tasks, format }) => {
      const bad = tasks.find((t) => t.codes.length !== roles.length)
      if (bad) return fail(`"${bad.name}" has ${bad.codes.length} code(s) for ${roles.length} role(s): give one per role, "" for none`)
      const m: Raci.Matrix = { title, roles, tasks: tasks.map((t) => ({ name: t.name, cells: t.codes })) }
      const issues = Raci.check(m)
      return lines(format === 'csv' ? Raci.toCsv(m) : Raci.toMarkdown(m), issues.length ? notes('Checks:', issues.map((i) => `${i.level === 'error' ? 'ERROR' : 'WARN'}: ${i.msg}`)) : '\nChecks: no problems found.')
    },
  }),
  tool({
    name: 'score_decision',
    slug: 'decision-matrix',
    title: 'Weighted decision matrix',
    description: 'Scores options against weighted criteria, ranks them, and says how close the result is and which criteria would change the winner.',
    input: {
      title: z.string().default('Decision'), criteria: z.array(z.object({ name: z.string().min(1), weight: z.number().min(0).max(10) })).min(1).max(20),
      options: z.array(z.object({ name: z.string().min(1), scores: z.array(z.number().min(0).max(Decision.MAX_SCORE)).describe(`One score from 0 to ${Decision.MAX_SCORE} per criterion, in order; higher is better`) })).min(2).max(12),
    },
    run: ({ title, criteria, options }) => {
      const bad = options.find((o) => o.scores.length !== criteria.length)
      if (bad) return fail(`"${bad.name}" has ${bad.scores.length} score(s) for ${criteria.length} criteria`)
      const m: Decision.Matrix = { title, criteria, options: options.map((o) => o.name), scores: options.map((o) => o.scores) }
      const problems = Decision.check(m)
      if (problems.length) return fail(problems.join(' '))
      const swings = Decision.sensitivity(m).flatMap((x) => [x.ifRemoved && `Without “${x.criterion}”, ${x.ifRemoved} would win.`, x.ifDoubled && `With “${x.criterion}” counting double, ${x.ifDoubled} would win.`]).filter((x): x is string => !!x)
      const gap = Decision.margin(m)
      return lines(Decision.toMarkdown(m), notes('How firm is it?', [gap < 5 ? `A near tie: the gap is ${n(gap, 1)} points.` : `The gap is ${n(gap, 1)} points.`, ...(swings.length ? swings : ['Removing or doubling any one criterion doesn’t change the winner.'])]))
    },
  }),
  tool({
    name: 'build_raid_log',
    slug: 'raid-log-generator',
    title: 'RAID log',
    description: 'Builds a RAID log (risks, assumptions, issues, dependencies) with IDs, scores and ratings, sorted worst first, and flags missing owners, actions and overdue dates.',
    input: {
      project: z.string().default('Project'), today: isoDay.describe('Used to find overdue items (YYYY-MM-DD)'),
      items: z.array(z.object({
        kind: z.enum(['risk', 'assumption', 'issue', 'dependency']), title: z.string().min(1), owner: z.string().default(''),
        likelihood: z.number().int().min(1).max(5).default(3), impact: z.number().int().min(1).max(5).default(3),
        status: z.enum(['open', 'monitoring', 'closed']).default('open'), response: z.enum(['', 'avoid', 'reduce', 'transfer', 'accept']).default(''),
        action: z.string().default(''), due: isoDay,
      })).min(1).max(200),
      format: z.enum(['markdown', 'csv']).default('markdown'),
    },
    run: ({ project, today, items, format }) => {
      const KIND = { risk: 'R', assumption: 'A', issue: 'I', dependency: 'D' } as const
      const log: RaidLog.Log = { project, items: items.map((i) => ({ ...i, kind: KIND[i.kind] })) }
      const day = today || new Date().toISOString().slice(0, 10)
      return lines(format === 'csv' ? RaidLog.toCsv(log) : RaidLog.toMarkdown(log, day), notes('Checks:', RaidLog.checks(log.items, day).map((c) => `${c.level === 'error' ? 'ERROR' : 'WARN'}: ${c.msg}`)) || null)
    },
  }),
  tool({
    name: 'write_incident_update',
    slug: 'incident-comms-builder',
    title: 'Incident updates',
    description: `Writes incident updates for each audience (${Comms.AUDIENCES.map((a) => a.label.toLowerCase()).join(', ')}) at one stage of an incident, and checks them for gaps and over-promising.`,
    input: {
      service: z.string().min(1), organisation: z.string().default(''), severity: z.enum(Object.keys(Comms.CADENCE) as [string, ...string[]]).default('SEV2'),
      stage: z.enum(['investigating', 'identified', 'monitoring', 'resolved']).default('investigating'), reference: z.string().default(''),
      started: isoMinute, resolvedAt: isoMinute, timeZone: z.string().default('UTC').describe('Shown after times: UTC, GMT or a zone such as Europe/London sets the clock for the next update; any other label uses this computer’s clock'),
      impact: z.string().default('').describe('What people see going wrong'), affected: z.string().default(''), workaround: z.string().default(''), cause: z.string().default(''), fix: z.string().default(''),
      eta: z.string().default(''), nextUpdateMinutes: z.number().int().min(0).max(1440).default(30), statusUrl: z.string().default(''), contact: z.string().default(''), owner: z.string().default(''),
      businessImpact: z.string().default('').describe('For the executive update only'), decisions: z.string().default('').describe('Decisions needed, for the executive update only'),
      audiences: z.array(z.enum(Comms.AUDIENCES.map((a) => a.key) as [Comms.Audience, ...Comms.Audience[]])).min(1).default(['status', 'internal', 'exec']),
    },
    run: (a) => {
      const s: Comms.Spec = {
        service: a.service, org: a.organisation, severity: a.severity, stage: a.stage, ref: a.reference, started: a.started, resolvedAt: a.resolvedAt, impact: a.impact, affected: a.affected,
        workaround: a.workaround, cause: a.cause, fix: a.fix, eta: a.eta, nextMins: a.nextUpdateMinutes, statusUrl: a.statusUrl, contact: a.contact, owner: a.owner, business: a.businessImpact, decisions: a.decisions, tz: a.timeZone,
      }
      const now = clockIn(a.timeZone)
      return lines(
        ...a.audiences.map((k) => {
          const m = Comms.message(s, k, s.stage, now)
          return lines(`## ${Comms.AUDIENCES.find((x) => x.key === k)!.label}`, m.subject ? `Subject: ${m.subject}` : null, m.body, '')
        }),
        notes('Checks:', Comms.checks(s, now).map((c) => c.text)) || null,
      )
    },
  }),
  tool({
    name: 'write_postmortem',
    slug: 'postmortem-generator',
    title: 'Blameless postmortem',
    description: 'Writes a blameless postmortem in Markdown from the timeline, contributing factors and actions; works out time to detect, mitigate and resolve, and flags blaming wording and weak actions.',
    input: {
      title: z.string().min(1), date: isoDay, authors: z.string().default(''), status: z.enum(['Draft', 'In review', 'Final']).default('Draft'), severity: z.string().default('SEV2'),
      summary: z.string().default(''), impact: z.string().default(''), usersAffected: z.string().default(''), trigger: z.string().default(''),
      timeline: z.array(z.object({ at: isoMinute, kind: z.enum(['start', 'detect', 'escalate', 'action', 'mitigate', 'resolve', 'note']), text: z.string() })).default([]),
      factors: z.array(z.object({ kind: z.enum(['Technical', 'Process', 'Detection', 'Change', 'Dependency', 'Communication']), text: z.string() })).default([]),
      wentWell: textList('What went well'), wentBadly: textList('What went badly'), lucky: textList('Where we got lucky'),
      actions: z.array(z.object({ text: z.string(), type: z.enum(['Prevent', 'Detect', 'Mitigate', 'Process']), owner: z.string().default(''), due: isoDay, priority: z.enum(['P1', 'P2', 'P3']).default('P2'), ticket: z.string().default('') })).default([]),
      lessons: z.string().default(''),
    },
    run: ({ timeline, wentWell, wentBadly, lucky, ...a }) => {
      const d: Postmortem.Doc = { ...a, events: timeline, wentWell: wentWell.join('\n'), wentBadly: wentBadly.join('\n'), lucky: lucky.join('\n') }
      return lines(Postmortem.markdown(d), notes('Checks:', [...Postmortem.checks(d), ...Postmortem.languageCheck(d).map((x) => `“${x}” sounds like blame: say how the system or process allowed it.`)]) || null)
    },
  }),
  tool({
    name: 'assess_change_risk',
    slug: 'change-risk-assessment',
    title: 'Change risk assessment',
    description: 'Scores an IT change for impact and likelihood, gives its risk level, change type (standard, normal, emergency), approvals and mitigations, and writes the change summary.',
    input: {
      title: z.string().min(1), service: riskAnswer('service'), users: riskAnswer('users'), outage: riskAnswer('outage'), complexity: riskAnswer('complexity'), experience: riskAnswer('experience'),
      testing: riskAnswer('testing'), backout: riskAnswer('backout'), timing: riskAnswer('timing'),
      security: z.boolean().default(false).describe('Affects security controls'), supplier: z.boolean().default(false).describe('Relies on a supplier'), monitoring: z.boolean().default(true).describe('Monitoring will show if it goes wrong'),
      preApproved: z.boolean().default(false).describe('A pre-approved standard change'), emergency: z.boolean().default(false).describe('Needed now to fix or prevent an incident'),
      description: z.string().default(''), reason: z.string().default(''), start: isoMinute, end: isoMinute, implementer: z.string().default(''),
      plan: textList('Steps, in order'), backoutPlan: textList('Backout steps, in order'), verification: z.string().default(''), comms: z.string().default('').describe('Who is told, and when'),
    },
    run: (a) => {
      const answers = {
        ...Object.fromEntries(ChangeRisk.QUESTIONS.map((q) => [q.key, riskIndex(q.key, a[q.key as 'service'])])),
        security: a.security, supplier: a.supplier, monitoring: a.monitoring, preApproved: a.preApproved, emergency: a.emergency,
      } as ChangeRisk.Answers
      const d: ChangeRisk.Details = { title: a.title, description: a.description, reason: a.reason, start: a.start, end: a.end, implementer: a.implementer, plan: steps(a.plan), backoutPlan: steps(a.backoutPlan), verification: a.verification, comms: a.comms }
      const r = ChangeRisk.assess(answers)
      return lines(ChangeRisk.summary(d, answers, r), notes('Checks:', ChangeRisk.checks(d, r)) || null)
    },
  }),
  tool({
    name: 'incident_priority',
    slug: 'incident-priority-matrix',
    title: 'Incident priority',
    description: 'Works out an incident’s priority from its impact and urgency, with the reasons and example response, resolution and update targets.',
    input: {
      usersAffected: z.enum(['organisation', 'site', 'team', 'one']).default('team'), criticalService: z.boolean().default(false), workaround: z.boolean().default(false).describe('A workaround exists'),
      regulated: z.boolean().default(false).describe('Legal, safety or regulatory effect'), vip: z.boolean().default(false), growing: z.boolean().default(false).describe('Getting worse or spreading'),
      deadline: z.boolean().default(false).describe('Blocks a deadline today'), request: z.boolean().default(false).describe('A request, not a fault'), matrixSize: z.enum(['3', '4']).default('4'),
    },
    run: (a) => {
      const cfg: Priority.Config = { ...Priority.DEFAULT_CONFIG, ...Priority.PRESETS[Number(a.matrixSize) as 3 | 4] }
      const r = Priority.classify({ users: a.usersAffected === 'organisation' ? 'org' : a.usersAffected, critical: a.criticalService, regulated: a.regulated, vip: a.vip, workaround: a.workaround, growing: a.growing, deadline: a.deadline, request: a.request }, cfg)
      const t = cfg.targets[r.priority]
      const f = (m: number) => Priority.fmtDuration(m, t.hours)
      return lines(
        `Priority: P${r.priority} (${Priority.P_LABEL[r.priority]})${t.major ? ', treat as a major incident' : ''}`,
        `Impact: ${cfg.impact[r.impact]}`, `Urgency: ${cfg.urgency[r.urgency]}`, notes('Why:', r.reasons) || null,
        `\nExample targets (${t.hours === '24x7' ? '24x7' : 'business hours'}): respond in ${f(t.response)}, resolve in ${f(t.resolution)}, update every ${f(t.update)}. Use your own service levels if they differ.`,
      )
    },
  }),
  tool({
    name: 'plan_migration_waves',
    slug: 'migration-wave-planner',
    title: 'Migration wave planner',
    description: 'Groups applications that depend on each other, orders them into migration waves (a low-risk pilot first), and flags unknown or awkward dependencies.',
    input: {
      title: z.string().default('Migration plan'), perWave: z.number().int().min(1).max(100).default(5).describe('Applications per wave'), pilot: z.boolean().default(true),
      apps: z.array(z.object({
        name: z.string().min(1), strategy: z.enum(Object.keys(Waves.STRATEGIES) as [Waves.Strategy, ...Waves.Strategy[]]).default('rehost'),
        criticality: z.number().int().min(1).max(3).default(2).describe('1 low, 3 business-critical'), complexity: z.number().int().min(1).max(3).default(2).describe('1 simple, 3 hard'),
        dependsOn: textList('Names of other apps in this list'), notes: z.string().default(''),
      })).min(1).max(300),
      format: z.enum(['markdown', 'csv']).default('markdown'),
    },
    run: ({ title, perWave, pilot, apps, format }) => {
      const comma = apps.find((x) => x.name.includes(','))
      if (comma) return fail(`"${comma.name}": application names can't contain commas`)
      const plan: Waves.Plan = { title, perWave, pilot, apps: apps.map((x) => ({ ...x, criticality: x.criticality as Waves.Level, complexity: x.complexity as Waves.Level, dependsOn: x.dependsOn.join(', ') })) }
      return lines(format === 'csv' ? Waves.toCsv(plan) : Waves.toMarkdown(plan), notes('Checks:', Waves.checks(plan.apps)) || null)
    },
  }),
  tool({
    name: 'build_capture_filter',
    slug: 'packet-capture-filter-builder',
    title: 'Packet capture filter',
    description: 'Builds matching packet capture filters: the BPF capture filter, the Wireshark display filter, and tcpdump, tshark and Windows pktmon commands.',
    input: {
      hosts: textList('IP addresses or host names'), hostDirection: z.enum(['either', 'src', 'dst']).default('either'), network: z.string().default('').describe('CIDR, for example 10.0.0.0/24'),
      ports: z.string().default('').describe('For example "443, 8000-8080"'), portDirection: z.enum(['either', 'src', 'dst']).default('either'), protocol: z.enum(['any', 'tcp', 'udp', 'icmp', 'icmp6', 'arp']).default('any'),
      synOnly: z.boolean().default(false), rstOnly: z.boolean().default(false), excludeSsh: z.boolean().default(false).describe('Leave out your own SSH session'), vlan: z.boolean().default(false).describe('Traffic is VLAN-tagged'),
      interface: z.string().default('any'), count: z.number().int().min(0).default(0).describe('Stop after this many packets; 0 for no limit'), snapLength: z.number().int().min(0).max(262_144).default(0), file: z.string().default('').describe('File to write'),
    },
    run: (a) => {
      const i: Capture.Inputs = {
        hosts: a.hosts.join(' '), hostDir: a.hostDirection, net: a.network, ports: a.ports, portDir: a.portDirection, proto: a.protocol, synOnly: a.synOnly, rstOnly: a.rstOnly,
        excludeSsh: a.excludeSsh, vlan: a.vlan, iface: a.interface, count: a.count, snaplen: a.snapLength, file: a.file,
      }
      const issues = Capture.check(i)
      if (issues.length) return fail(issues.map((x) => x.msg).join(' '))
      return lines(`Capture filter (BPF): ${Capture.bpf(i) || '(everything)'}`, `Display filter (Wireshark): ${Capture.display(i) || '(everything)'}`, '', '# tcpdump', Capture.tcpdump(i), '', '# tshark', Capture.tshark(i), '', '# Windows pktmon', Capture.pktmon(i), notes('In words:', Capture.explain(i)) || null)
    },
  }),
  tool({
    name: 'infer_schema',
    slug: 'schema-converter',
    title: 'Schema from sample data',
    description: `Infers a schema from sample JSON, NDJSON or CSV and writes it as CREATE TABLE (${Object.values(SchemaConv.DIALECTS).join(', ')}), JSON Schema, Avro, AWS Glue, Pydantic or TypeScript.`,
    input: {
      sample: z.string().min(1).max(2_000_000), name: z.string().default('my_table').describe('Table or type name'),
      output: z.enum(['postgres', 'sqlserver', 'snowflake', 'bigquery', 'json-schema', 'avro', 'glue', 'pydantic', 'typescript']).default('postgres'),
      snakeCase: z.boolean().default(true), textSlack: z.number().min(1).max(10).default(2).describe('Multiply the longest text seen by this for the column length'),
    },
    run: ({ sample, name, output, snakeCase, textSlack }) => {
      const inf = SchemaConv.infer(sample)
      if (!inf.fields.length) return fail(inf.errors.join(' ') || 'no fields found in the sample')
      const o: SchemaConv.Opts = { table: name, snake: snakeCase, varcharSlack: textSlack }
      const write = { 'json-schema': SchemaConv.jsonSchema, avro: SchemaConv.avro, glue: SchemaConv.glue, pydantic: SchemaConv.pydantic, typescript: SchemaConv.typescript }
      const body = output in write ? write[output as keyof typeof write](inf, o) : SchemaConv.ddl(inf, output as SchemaConv.Dialect, o)
      return lines(body, '', `Inferred from ${n(inf.records)} record(s) of ${inf.format}. A small sample can miss longer values, nulls and rarer fields: check it against real data.`, notes('Problems in the sample:', inf.errors) || null)
    },
  }),
  tool({
    name: 'plan_oncall_rota',
    slug: 'oncall-rota-planner',
    title: 'On-call rota',
    description: 'Builds a fair on-call rota around people’s leave, with primary and secondary cover, weekends and England and Wales bank holidays (known to the end of 2027) shared out; checks load and gaps. Output as Markdown, CSV or an iCalendar file.',
    input: {
      team: z.string().default('On-call'), start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use YYYY-MM-DD'), weeks: z.number().int().min(1).max(52).default(12), shiftDays: z.number().int().min(1).max(14).default(7),
      handover: z.string().regex(/^\d{2}:\d{2}$/, 'use HH:MM').default('09:00'), secondary: z.boolean().default(true),
      people: z.array(z.object({ name: z.string().min(1), away: textList('Dates or ranges: 2027-02-14, or 2027-01-04..2027-01-08') })).min(1).max(40),
      weekdayAllowance: z.number().min(0).default(0).describe('Pounds a day on call; 0 if not known'), weekendAllowance: z.number().min(0).default(0), bankHolidayAllowance: z.number().min(0).default(0),
      format: z.enum(['markdown', 'csv', 'ics']).default('markdown'),
    },
    run: ({ team, start, weeks, shiftDays, handover, secondary, people, format, weekdayAllowance, weekendAllowance, bankHolidayAllowance }) => {
      const p: Rota.Plan = { team, start, weeks, days: shiftDays, handover, secondary, people: people.map((x) => ({ name: x.name, away: x.away.join(', ') })), rateWeekday: weekdayAllowance, rateWeekend: weekendAllowance, rateBank: bankHolidayAllowance }
      const b = Rota.build(p)
      if (b.errors.length) return fail(b.errors.join(' '))
      if (!b.shifts.length) return fail('no shifts: check the start date')
      if (format === 'ics') return Rota.ics(p)
      return lines(format === 'csv' ? Rota.csv(p) : Rota.markdown(p), notes('Checks:', Rota.checks(p).map((c) => c.text)) || null)
    },
  }),
  tool({
    name: 'build_business_case',
    slug: 'business-case-builder',
    title: 'IT business case',
    description: 'Compares options over several years (cost, benefit, NPV, ROI, payback, IRR, optimism bias) and writes the business case in Markdown, with checks for weak spots.',
    input: {
      title: z.string().min(1), sponsor: z.string().default(''), problem: z.string().default(''), objectives: textList('What success looks like'), constraints: textList('Limits to work within'),
      years: z.number().int().min(1).max(15).default(5), discountRatePct: z.number().min(0).max(30).default(3.5), currency: z.string().max(3).default('£'),
      options: z.array(z.object({
        name: z.string().min(1), summary: z.string().default(''), upfront: z.number().min(0).default(0).describe('One-off cost now'), upfrontYear1: z.number().min(0).default(0), runPerYear: z.number().min(0).default(0),
        benefitPerYear: z.number().min(0).default(0).describe('Cash benefit a year once fully running'), rampYears: z.number().min(0).max(10).default(1).describe('Years to reach the full benefit'),
        optimismBiasPct: z.number().min(0).max(200).default(0), risk: z.enum(['low', 'medium', 'high']).default('medium'), otherBenefits: z.string().default(''),
      })).min(2).max(8).describe('Put "do nothing" first: the others are compared with it'),
      preferred: z.string().default('').describe('Name of the preferred option; the second one if empty'), procurement: z.string().default(''), milestones: textList('Dates and steps'), risks: textList('Main risks'),
    },
    run: (a) => {
      const preferred = a.preferred ? a.options.findIndex((o) => o.name.trim().toLowerCase() === a.preferred.trim().toLowerCase()) : 1
      if (preferred < 0) return fail(`preferred "${a.preferred}" isn't one of the options: ${a.options.map((o) => o.name).join(', ')}`)
      const c: BizCase.Case = {
        title: a.title, sponsor: a.sponsor, problem: a.problem, objectives: a.objectives.join('\n'), constraints: a.constraints.join('\n'), years: a.years, rate: a.discountRatePct, currency: a.currency,
        options: a.options.map((o) => ({ name: o.name, summary: o.summary, upfront: o.upfront, upfrontY1: o.upfrontYear1, run: o.runPerYear, benefit: o.benefitPerYear, ramp: o.rampYears, optimism: o.optimismBiasPct, risk: o.risk, nonCash: o.otherBenefits })),
        preferred, procurement: a.procurement, milestones: a.milestones.join('\n'), risks: a.risks.join('\n'),
      }
      return lines(BizCase.markdown(c), notes('Checks:', BizCase.checks(c)) || null)
    },
  }),
  tool({
    name: 'write_log_query',
    slug: 'log-query-translator',
    title: 'Log query translator',
    description: `Writes one log search for several platforms: ${LogQuery.PLATFORMS.map((p) => `${p.label} (${p.sub})`).join(', ')}. Describe it as filters and an optional calculation.`,
    input: {
      source: z.string().min(1).describe('Table, index or log group'), range: z.enum(LogQuery.RANGES as [string, ...string[]]).default('24h'), text: z.string().default('').describe('Words to search for'),
      filters: z.array(z.object({ field: z.string().min(1), op: z.enum(LogQuery.OPS.map((o) => o.op) as [LogQuery.Op, ...LogQuery.Op[]]), value: z.string().default('') })).default([]),
      calculate: z.enum(['none', 'count', 'dcount', 'sum', 'avg', 'min', 'max', 'p95', 'p99']).default('none').describe('none lists matching events'), calculateField: z.string().default(''),
      groupBy: z.string().default(''), timeBucket: z.enum(LogQuery.BINS as [string, ...string[]]).default(''), fields: z.string().default('').describe('Columns to show when listing events'),
      limit: z.number().int().min(1).max(10_000).default(100), newestOrLargestFirst: z.boolean().default(true), json: z.boolean().default(true).describe('Log lines are JSON (used by Loki)'),
      platforms: z.array(z.enum(LogQuery.PLATFORMS.map((p) => p.key) as unknown as ['kql', 'spl', 'logql', 'cw', 'esql'])).min(1).default(['kql', 'spl', 'logql', 'cw', 'esql']),
    },
    run: (a) => {
      const q: LogQuery.Query = {
        source: a.source, range: a.range, text: a.text, filters: a.filters, mode: a.calculate === 'none' ? 'raw' : 'agg', fields: a.fields, agg: a.calculate === 'none' ? 'count' : a.calculate,
        aggField: a.calculateField, by: a.groupBy, bin: a.timeBucket, sortDesc: a.newestOrLargestFirst, limit: a.limit, json: a.json,
      }
      const problems = LogQuery.validate(q)
      return lines(...LogQuery.PLATFORMS.filter((p) => a.platforms.includes(p.key)).map((p) => `# ${p.label} (${p.sub})\n${p.fn(q)}\n`), notes('Check:', problems) || null)
    },
  }),
  tool({
    name: 'estimate_battery_life',
    slug: 'iot-battery-calculator',
    title: 'IoT battery life',
    description: 'Estimates how long a battery-powered sensor lasts from its sleep, active, transmit and receive currents and how often it reports; compares reporting intervals and battery types, and finds the interval needed for a target life.',
    input: {
      battery: z.enum(Battery.CELLS.map((c) => c.key) as [string, ...string[]]).default('er14505').describe(Battery.CELLS.map((c) => `${c.key}: ${c.name}`).join('; ')),
      device: z.enum(Battery.PROFILES.map((p) => p.key) as [string, ...string[]]).default('lorawan').describe(`Typical currents to start from. ${Battery.PROFILES.map((p) => `${p.key}: ${p.label}`).join('; ')}`),
      reportEveryMinutes: z.number().positive().max(525_600).default(15), batteries: z.number().int().min(1).max(100).default(1).describe('In parallel'), deratingPct: z.number().min(0).max(90).default(20).describe('Allowance for temperature, ageing and cut-off voltage'),
      capacityMah: z.number().positive().optional().describe('Overrides the battery’s typical capacity'), sleepMicroamps: z.number().min(0).optional(), activeMilliamps: z.number().min(0).optional(), activeMs: z.number().min(0).optional(),
      transmitMilliamps: z.number().min(0).optional(), transmitMs: z.number().min(0).optional(), receiveMilliamps: z.number().min(0).optional(), receiveMs: z.number().min(0).optional(),
      targetYears: z.number().positive().max(50).optional(),
    },
    run: (a) => {
      const cell = Battery.CELLS.find((c) => c.key === a.battery)!
      const { intervalMin: _own, ...patch } = Battery.PROFILES.find((p) => p.key === a.device)!.patch
      const i = merged<Battery.Inputs>({ ...Battery.DEFAULTS, ...patch, cell: cell.key, mAh: cell.mAh, selfPctYear: cell.selfPctYear, count: a.batteries, derate: a.deratingPct, intervalMin: a.reportEveryMinutes }, {
        mAh: a.capacityMah, sleepUa: a.sleepMicroamps, activeMa: a.activeMilliamps, activeMs: a.activeMs, txMa: a.transmitMilliamps, txMs: a.transmitMs, rxMa: a.receiveMilliamps, rxMs: a.receiveMs,
      })
      if (i.activeMs + i.txMs + i.rxMs > i.intervalMin * 60_000) return fail('the device is awake for longer than the reporting interval')
      const r = Battery.calculate(i)
      const pct = (x: number) => `${Math.round(x * 100)}%`
      const need = a.targetYears ? Battery.intervalFor(i, a.targetYears) : null
      return lines(
        `Estimated life: ${Battery.fmtLife(r.lifeYears)} on ${i.count > 1 ? `${i.count} × ` : ''}${cell.name}, reporting every ${Battery.fmtInterval(i.intervalMin)}`,
        `Average current: ${Battery.fmtCurrent(r.avgUa)}. Usable capacity: ${n(r.usableMah, 0)} mAh.`,
        `Where the charge goes: sleep ${pct(r.share.sleep)}, active ${pct(r.share.active)}, transmit ${pct(r.share.tx)}, receive ${pct(r.share.rx)}. Self-discharge takes ${pct(r.selfShare)} of the battery.`,
        `Currents used: sleep ${n(i.sleepUa)} µA; active ${n(i.activeMa)} mA for ${n(i.activeMs)} ms; transmit ${n(i.txMa)} mA for ${n(i.txMs)} ms; receive ${n(i.rxMa)} mA for ${n(i.rxMs)} ms.`,
        a.targetYears ? (need === null ? `A ${n(a.targetYears)}-year life isn’t possible: sleep current and self-discharge alone use the battery sooner.` : `For ${n(a.targetYears)} years, report no more often than every ${Battery.fmtInterval(need)}.`) : null,
        notes('By reporting interval:', Battery.byInterval(i).filter((x) => i.activeMs + i.txMs + i.rxMs <= x.m * 60_000).map((x) => `${Battery.fmtInterval(x.m)}: ${Battery.fmtLife(x.r.lifeYears)}`)),
        a.capacityMah ? null : notes('By battery:', Battery.byCell(i).map((x) => `${x.c.name}: ${Battery.fmtLife(x.r.lifeYears)}${x.r.pulseWarn ? ' (peak current is too high for it)' : ''}`)),
        notes('Checks:', Battery.advice(i, r)) || null,
      )
    },
  }),
  tool({
    name: 'lorawan_airtime',
    slug: 'lorawan-airtime',
    title: 'LoRaWAN airtime',
    description: 'Works out LoRaWAN time on air for every data rate in a region, and which rates meet the payload, duty-cycle, dwell-time and The Things Network fair-use limits for a given payload and interval.',
    input: {
      region: z.enum(Lora.REGIONS.map((r) => r.key) as [string, ...string[]]).default('eu868').describe(Lora.REGIONS.map((r) => `${r.key}: ${r.label}`).join('; ')),
      payloadBytes: z.number().int().min(0).max(242).describe('Application payload, without the LoRaWAN header'), sendEveryMinutes: z.number().positive().max(525_600).default(15),
      macCommandBytes: z.number().int().min(0).max(15).default(0), confirmed: z.boolean().default(false), thingsNetwork: z.boolean().default(true).describe('Apply The Things Network fair-use limits; false for a private network'),
    },
    run: (a) => {
      const region = Lora.REGIONS.find((r) => r.key === a.region)!
      const plan: Lora.Plan = { payload: a.payloadBytes, fopts: a.macCommandBytes, intervalMin: a.sendEveryMinutes, confirmed: a.confirmed, ttn: a.thingsNetwork }
      const { sf: _sf, bw: _bw, ...radio } = Lora.DEFAULT_RADIO
      const rows = Lora.table(region, plan, radio)
      const best = Lora.bestRate(rows)
      const why = (r: Lora.Row) => [r.tooBig && `payload over ${r.maxPayload} bytes`, !r.dwellOk && 'over the dwell time', !r.dutyOk && 'over the duty cycle', !r.ttnOk && 'over TTN fair use'].filter(Boolean).join(', ')
      return lines(
        `${region.label}: ${a.payloadBytes} bytes every ${n(a.sendEveryMinutes)} minute(s)`,
        best ? `Longest-range rate that meets every limit: DR${best.dr} (SF${best.sf}, ${best.bw} kHz), ${n(best.ms, 1)} ms on air` : 'No data rate meets every limit.', '',
        '| Rate | Airtime | Airtime a day | Shortest gap by duty cycle | Result |', '|---|---|---|---|---|',
        ...rows.map((r) => `| DR${r.dr} SF${r.sf}/${r.bw} | ${n(r.ms, 1)} ms | ${n(r.airPerDayS, 1)} s | ${r.minGapS === null ? 'no duty cycle' : `${n(r.minGapS, 1)} s`} | ${r.ok ? 'OK' : why(r)} |`),
        notes('Checks:', Lora.advice(rows, plan, region)) || null, `\nRegion rules: ${region.note}`,
      )
    },
  }),
  tool({
    name: 'rf_link_budget',
    slug: 'rf-link-budget',
    title: 'Radio link budget',
    description: 'Radio link budget for LoRa, Bluetooth LE, Zigbee/Thread and Wi-Fi: EIRP against the UK/EU limit, received signal, margin at a distance and estimated range, allowing for the environment and walls.',
    input: {
      radio: z.enum(Rf.PRESETS.map((p) => p.key) as [string, ...string[]]).default('lora10').describe(Rf.PRESETS.map((p) => `${p.key}: ${p.label}`).join('; ')),
      environment: z.enum(Rf.ENVIRONMENTS.map((e) => e.key) as [string, ...string[]]).default('suburban').describe(Rf.ENVIRONMENTS.map((e) => `${e.key}: ${e.label}`).join('; ')),
      distanceMetres: z.number().positive().max(1_000_000), marginDb: z.number().min(0).max(60).default(10).describe('Spare signal you want'),
      frequencyMhz: z.number().positive().optional(), transmitDbm: z.number().optional(), sensitivityDbm: z.number().max(0).optional(),
      transmitAntennaDbi: z.number().default(2), transmitCableLossDb: z.number().min(0).default(0.5), receiveAntennaDbi: z.number().default(2), receiveCableLossDb: z.number().min(0).default(0.5),
      walls: z.object({ glass: z.number().int().min(0).default(0), plasterboard: z.number().int().min(0).default(0), brick: z.number().int().min(0).default(0), concrete: z.number().int().min(0).default(0), metalCoatedGlass: z.number().int().min(0).default(0) }).default({ glass: 0, plasterboard: 0, brick: 0, concrete: 0, metalCoatedGlass: 0 }).describe('How many the signal passes through'),
    },
    run: (a) => {
      const p = Rf.PRESETS.find((x) => x.key === a.radio)!
      const s: Rf.Inputs = {
        preset: p.key, freq: a.frequencyMhz ?? p.freq, tx: a.transmitDbm ?? p.tx, sens: a.sensitivityDbm ?? p.sens, txGain: a.transmitAntennaDbi, txLoss: a.transmitCableLossDb, rxGain: a.receiveAntennaDbi, rxLoss: a.receiveCableLossDb,
        margin: a.marginDb, env: a.environment, distance: a.distanceMetres, glass: a.walls.glass, plaster: a.walls.plasterboard, brick: a.walls.brick, concrete: a.walls.concrete, lowe: a.walls.metalCoatedGlass,
      }
      const b = Rf.budget(s)
      return lines(
        `${p.label} at ${Rf.fmtDist(s.distance)}: ${b.linkMargin < 0 ? 'the link won’t work' : b.linkMargin < s.margin ? 'works, with less margin than you asked for' : 'works'} (margin ${n(b.linkMargin, 1)} dB)`,
        `Received signal: ${Rf.dbm(b.rx)}; receiver sensitivity: ${Rf.dbm(s.sens)}`, `Path loss: ${n(b.pl, 1)} dB, including ${n(Rf.wallLoss(s))} dB for walls`,
        `EIRP: ${Rf.dbm(b.eirp)}${b.limit ? ` (UK/EU limit for this band: ${b.limit} dBm)` : ''}`, `Estimated range with ${n(s.margin)} dB of margin: ${Rf.fmtDist(b.range)}`,
        notes('Checks:', Rf.advice(s)) || null, '\nAn estimate from a path-loss model and typical sensitivities: survey the site before you buy.',
      )
    },
  }),
  tool({
    name: 'estimate_iot_data',
    slug: 'iot-data-volume',
    title: 'IoT data volume',
    description: 'Estimates the data a sensor fleet sends (payload, protocol, TLS and reconnects) per message, device and month, compares protocols, and sizes the storage with roll-ups.',
    input: optionsFrom(IotData.DEFAULTS, { format: IotData.FORMATS.map((x) => x.k), proto: IotData.PROTOS.map((x) => x.k), engine: IotData.ENGINES.map((x) => x.k) }, {
      devices: 'Default 500', interval: 'Seconds between readings (default 60)', batch: 'Readings per message', fields: 'Values per reading', custom: 'Bytes per reading, for format custom', proto: 'Protocol', qos: 'MQTT QoS 0 or 1 (for CoAP, 1 means confirmable)',
      topic: 'MQTT topic length in characters', keepalive: 'MQTT keep-alive in seconds', reconnects: 'Reconnections per device per day', mtls: 'Devices use client certificates', engine: 'Where the data is stored',
      rawDays: 'Days to keep raw readings', minDays: 'Days to keep one-minute roll-ups', hourDays: 'Days to keep hourly roll-ups',
    }),
    run: (a) => {
      const s = merged(IotData.DEFAULTS, a)
      if (s.devices < 1 || s.interval <= 0) return fail('devices and interval must be more than 0')
      const r = IotData.calc(s)
      const st = IotData.storage(s)
      const b = IotData.fmtBytes
      return lines(
        `${n(s.devices)} device(s), a reading every ${n(s.interval)} s, ${IotData.PROTOS.find((p) => p.k === s.proto)!.label}`,
        `Per message: ${b(r.m.total)} on the wire for ${b(r.m.payload)} of payload`, `Per device: ${b(r.deviceDay)} a day, ${b(r.deviceMonth)} a month`, `Fleet: ${b(r.fleetMonth)} and ${n(r.msgsMonthFleet, 0)} messages a month, ${IotData.fmtBps(r.fleetBps)} on average`,
        `Sensor data as a share of all bytes sent: ${Math.round(r.efficiency * 100)}%`,
        notes('Same data over each protocol, per device per month:', IotData.byProtocol(s).map((p) => `${p.label}: ${b(p.r.deviceMonth)}`)),
        `\nStorage (${st.engine.label}): ${b(st.total)} once every retention period is full, or ${b(st.withoutRollups)} if raw readings were kept throughout`,
        notes('Checks:', IotData.advice(s)) || null,
      )
    },
  }),
  tool({
    name: 'decode_modbus',
    slug: 'modbus-decoder',
    title: 'Modbus decoder',
    description: 'Decodes Modbus registers in all four byte and word orders (16, 32 and 64-bit integers and floats, text), or a captured RTU or TCP frame, checking the CRC and explaining exceptions.',
    input: {
      registers: z.string().max(20_000).default('').describe('Register values, for example "0x4148 0x0000" or "16712, 0"'), radix: z.enum(['hex', 'dec']).default('hex').describe('How the registers are written'),
      frame: z.string().max(4_000).default('').describe('A whole RTU or TCP frame in hex, instead of registers'), expected: z.number().optional().describe('The value you expect, to find the byte order'),
    },
    run: ({ registers, radix, frame, expected }) => {
      if (frame.trim()) {
        const f = Modbus.decodeFrame(frame)
        if (!('lines' in f)) return fail(f.error ?? 'that isn’t a Modbus frame')
        return lines(`Modbus ${f.kind} frame${f.ok ? '' : ' (CRC doesn’t match: corrupted, incomplete, or not a Modbus frame)'}`, ...f.lines.map(([k, v]) => `${k}: ${v}`))
      }
      const { regs, error } = Modbus.parseRegisters(registers, radix)
      if (error) return fail(error)
      if (!regs.length) return fail('give registers or a frame')
      const d = Modbus.decode(regs)
      const f = (x: number | bigint | null) => (x === null ? '–' : typeof x === 'number' && !Number.isInteger(x) ? String(Number(x.toPrecision(7))) : String(x))
      const near = (x: number | bigint | null) => expected !== undefined && x !== null && Math.abs(Number(x) - expected) <= Math.max(Math.abs(expected) * 0.005, 1e-9)
      const hits = expected === undefined ? [] : [
        ...d.int16.flatMap((x, k) => (near(x) ? [`register ${k + 1} as int16`] : near(d.uint16[k]!) ? [`register ${k + 1} as uint16`] : [])),
        ...d.orders.flatMap((o) => (['float32', 'int32', 'uint32', 'float64', 'int64', 'uint64'] as const).filter((t) => near(o[t])).map((t) => `${t} in ${o.order} order`)),
      ]
      return lines(
        `uint16: ${d.uint16.join(', ')}`, `int16: ${d.int16.join(', ')}`, `Text: ${d.ascii}`,
        regs.length < 2 ? null : lines('', '| Order | float32 | int32 | uint32 |', '|---|---|---|---|', ...d.orders.map((o) => `| ${o.order} | ${f(o.float32)} | ${f(o.int32)} | ${f(o.uint32)} |`)),
        regs.length < 4 ? null : lines('', '| Order | float64 | int64 | uint64 |', '|---|---|---|---|', ...d.orders.map((o) => `| ${o.order} | ${o.float64 === null ? '–' : String(o.float64)} | ${f(o.int64)} | ${f(o.uint64)} |`)),
        expected === undefined ? null : `\n${hits.length ? `Matches ${n(expected)}: ${hits.join('; ')}` : `Nothing matches ${n(expected)}. Check for a scale factor (×10 or ×100) or a different start address.`}`,
        regs.length > 2 ? '\n32 and 64-bit values start at the first register.' : null,
      )
    },
  }),
  tool({
    name: 'build_modbus_request',
    slug: 'modbus-decoder',
    title: 'Modbus request frame',
    description: 'Builds a Modbus read or write request as RTU (with CRC) and TCP frames in hex. Takes a wire address or a 40001-style reference, and encodes numbers into registers in the byte order you choose.',
    input: {
      unit: z.number().int().min(0).max(255).default(1), functionCode: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(15), z.literal(16)]).optional().describe('Worked out from the reference if you give one'),
      address: z.number().int().min(0).max(65_535).optional().describe('Zero-based wire address'), reference: z.number().int().positive().optional().describe('40001-style reference, instead of the address'),
      quantity: z.number().int().min(1).max(2000).default(1).describe('For reads'), values: z.array(z.number()).default([]).describe('For writes: values to write, or 0 and 1 for coils'),
      valueType: z.enum(['int16', 'uint16', 'int32', 'uint32', 'float32', 'float64']).default('uint16'), order: z.enum(Modbus.ORDERS32.map((o) => o.key) as [Modbus.Order, ...Modbus.Order[]]).default('ABCD'),
    },
    run: (a) => {
      const ref = a.reference === undefined ? null : Modbus.fromReference(a.reference)
      if (a.reference !== undefined && !ref) return fail(`${a.reference} isn’t a Modbus reference. Holding registers start at 40001, input registers at 30001.`)
      const address = a.address ?? ref?.address
      if (address === undefined) return fail('give an address or a reference')
      const coils = a.functionCode === 5 || a.functionCode === 15
      const encoded = coils ? a.values.map((v) => [v ? 1 : 0]) : a.values.map((v) => Modbus.encode(v, a.valueType, a.order))
      const bad = encoded.findIndex((x) => x === null)
      if (bad >= 0) return fail(`${a.values[bad]} doesn’t fit in ${a.valueType}`)
      const values = (encoded as number[][]).flat()
      const fn = a.functionCode ?? (values.length ? (ref && ref.fn !== 3 ? null : values.length === 1 ? 6 : 16) : ref?.fn ?? 3)
      if (fn === null) return fail(ref!.fn === 1 ? 'to write a coil, set functionCode to 5 (one) or 15 (several)' : `${ref!.table}s are read-only`)
      if ((fn === 5 || fn === 6) && values.length > 1) return fail(`function ${fn} writes one ${fn === 5 ? 'coil' : 'register'}; use ${fn === 5 ? 15 : 16} for ${values.length}`)
      if (fn === 5 && !values.length) return fail('give the value to write: 1 for on, 0 for off')
      const req: Modbus.Req = { unit: a.unit, fn, address, quantity: a.quantity, values }
      const rtu = Modbus.rtuFrame(req)
      const tcp = Modbus.tcpFrame(req)
      if (typeof rtu === 'string' || typeof tcp === 'string') return fail(String(typeof rtu === 'string' ? rtu : tcp))
      return lines(
        `Function ${fn} (${Modbus.FUNCTIONS[fn]}), unit ${a.unit}, wire address ${address}${ref ? ` (${ref.table} ${a.reference})` : ''}`, `RTU: ${Modbus.toHex(rtu)}`, `TCP: ${Modbus.toHex(tcp)}`,
        values.length && !coils ? `Registers: ${values.map((v) => `0x${v.toString(16).toUpperCase().padStart(4, '0')}`).join(' ')} (${a.valueType}${a.valueType.endsWith('16') ? '' : `, ${a.order}`})` : null,
        fn >= 5 ? '\nThis changes the device. Check the address against its manual, and test somewhere safe first.' : null,
      )
    },
  }),
  tool({
    name: 'fibre_link_budget',
    slug: 'link-budget-calculator',
    title: 'Fibre link budget',
    description: 'Checks a fibre run against an Ethernet optic: cable, connector and splice loss compared with the optic’s limit, and its reach on OM3, OM4, OM5 or OS2.',
    input: {
      optic: z.enum(Fibre.OPTICS.map((o) => o.id) as [string, ...string[]]).describe(Fibre.OPTICS.map((o) => `${o.id}: ${o.name}`).join('; ')), fibre: z.enum(['OM3', 'OM4', 'OM5', 'OS2']), metres: z.number().min(0).max(200_000),
      connectors: z.number().int().min(0).max(100).default(2).describe('Mated pairs, including patch panels'), connectorLossDb: z.number().min(0).max(5).default(0.5), splices: z.number().int().min(0).max(500).default(0), spliceLossDb: z.number().min(0).max(5).default(0.3),
    },
    run: (a) => {
      const i: Fibre.Inputs = { optic: a.optic, fibre: a.fibre, metres: a.metres, connectors: a.connectors, connLoss: a.connectorLossDb, splices: a.splices, spliceLoss: a.spliceLossDb }
      const r = Fibre.calc(i)
      return lines(
        Fibre.verdict(r, i),
        r.compatible ? `Loss: ${n(r.total)} dB (cable ${n(r.cable)}, connectors ${n(r.conn)}, splices ${n(r.splice)}) against a limit of ${n(r.budget)} dB` : null,
        r.compatible ? `Length: ${n(a.metres)} m of ${n(r.reach)} m` : null,
        r.compatible ? notes('Other optics that work on this run:', Fibre.OPTICS.filter((o) => o.id !== a.optic && Fibre.calc({ ...i, optic: o.id }).ok).map((o) => o.name)) || null : null,
        '\nTypical limits: confirm against the transceiver’s datasheet, and test the installed link.',
      )
    },
  }),
  tool({
    name: 'plan_capacity',
    slug: 'capacity-planner',
    title: 'Capacity plan',
    description: 'Turns user numbers into requests per second, concurrency, instances per zone and bandwidth, checks what happens if a zone fails, and gives matching autoscaling settings.',
    input: optionsFrom(Capacity.DEFAULTS, {}, {
      users: 'Total users', activePct: '% active in the busiest hour', actionsPerHour: 'Page views or API calls per active user per hour', requestsPerAction: 'Back-end requests per action', peakFactor: 'Busiest minute compared with the busiest hour’s average',
      latencyMs: 'Average time to serve a request', cpuMsPerRequest: 'CPU time per request, from a load test', targetCpu: '% CPU to run at', azs: 'Availability zones', nPlus: 'Spare instances', kbPerResponse: 'KB per response',
    }),
    run: (a) => {
      const i = merged(Capacity.DEFAULTS, a)
      if (Object.values(i).some((v) => v < 0) || i.cpuMsPerRequest <= 0 || i.vcpuPerInstance <= 0 || i.targetCpu <= 0 || i.targetCpu > 100) return fail('CPU time per request, vCPUs and target CPU must be more than 0, target CPU at most 100, and nothing can be negative')
      i.azs = Math.max(1, Math.round(i.azs))
      i.peakFactor = Math.max(1, i.peakFactor)
      const r = Capacity.calculate(i)
      const left = Object.keys(Capacity.DEFAULTS).filter((k) => a[k] === undefined)
      return lines(
        `Instances: ${r.instances} (${r.perAz} in each of ${i.azs} zone(s)); ${r.instancesForLoad} needed for the peak alone`, `Peak: ${n(r.peakRps, 0)} requests a second (average ${n(r.avgRps, 0)}), about ${n(r.concurrency, 0)} in progress at once`,
        `Each instance handles ${n(r.rpsPerInstance, 0)} requests a second at ${n(i.targetCpu)}% CPU`, `CPU at peak: ${n(r.utilisationAtPeak, 0)}%${Number.isFinite(r.afterLoss) ? `, or ${n(r.afterLoss, 0)}% if a zone fails` : ''}`, `Outbound bandwidth at peak: ${n(r.bandwidthMbps, 0)} Mbit/s`,
        notes('Checks:', r.warnings) || null, '', Capacity.scaling(i, r),
        left.length ? `\nAssumed, because you didn’t say: ${left.map((k) => `${k} ${n(i[k as keyof Capacity.Inputs])}`).join(', ')}. CPU time per request matters most: measure it with a load test.` : null,
      )
    },
  }),
  tool({
    name: 'rank_automation',
    slug: 'toil-roi-calculator',
    title: 'Automation payback',
    description: 'Ranks repetitive tasks by what automating them returns: hours saved, payback, and net saving after 1 and 3 years, counting mistakes, interruptions and upkeep. Also gives the team’s share of time spent on toil.',
    input: {
      hourlyRate: z.number().min(0).default(45).describe('Cost of an hour, in pounds'), teamSize: z.number().positive().max(10_000).default(5), hoursPerWeek: z.number().positive().max(100).default(37.5),
      tasks: z.array(z.object({
        name: z.string().min(1), timesPerMonth: z.number().min(0), minutesEach: z.number().min(0), errorPct: z.number().min(0).max(100).default(0).describe('% of runs that go wrong'), minutesToFixError: z.number().min(0).default(0),
        hoursToAutomate: z.number().min(0), upkeepHoursPerMonth: z.number().min(0).default(0.5), coveragePct: z.number().min(0).max(100).default(100).describe('% of the work automation would do'), interrupts: z.boolean().default(false).describe('Pulls people off other work'),
      })).min(1).max(100),
      format: z.enum(['markdown', 'csv']).default('markdown'),
    },
    run: ({ hourlyRate, teamSize, hoursPerWeek, tasks, format }) => {
      const p: Toil.Plan = { rate: hourlyRate, teamSize, hoursPerWeek, tasks: tasks.map((t) => ({ name: t.name, perMonth: t.timesPerMonth, minutes: t.minutesEach, errorPct: t.errorPct, fixMinutes: t.minutesToFixError, buildHours: t.hoursToAutomate, upkeepHours: t.upkeepHoursPerMonth, coverage: t.coveragePct, interrupt: t.interrupts })) }
      return format === 'csv' ? Toil.csv(p) : lines(Toil.markdown(p), notes('Checks:', Toil.checks(p).map((c) => c.text)) || null)
    },
  }),
  tool({
    name: 'cloud_unit_cost',
    slug: 'unit-economics-calculator',
    title: 'Cloud unit economics',
    description: 'Works out cloud cost per customer, order or other unit, splits it into fixed and variable cost, projects it as volume grows, and finds the volume needed to reach a target.',
    input: {
      unit: z.string().min(1).max(60).default('customer').describe('Singular, for example "order"'), volumePerMonth: z.number().positive(), growthPctPerMonth: z.number().min(-50).max(100).default(0), months: z.number().int().min(1).max(60).default(12), currency: z.string().max(3).default('£'), targetPerUnit: z.number().min(0).default(0),
      costs: z.array(z.object({ service: z.string().min(1), monthly: z.number().min(0), fixedPct: z.number().min(0).max(100).default(50).describe('% that doesn’t change with volume') })).min(1).max(100),
    },
    run: (a) => {
      const i: UnitCost.Inputs = { unit: a.unit, volume: a.volumePerMonth, growthPct: a.growthPctPerMonth, months: a.months, currency: a.currency, target: a.targetPerUnit, lines: a.costs }
      const r = UnitCost.calc(i)
      const m = (v: number) => `${a.currency}${v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      const every = a.months > 12 ? Math.ceil(a.months / 12) : 1
      return lines(
        `${m(r.now)} per ${a.unit} now (${m(r.fixedPerUnit)} fixed, ${m(r.varPerUnit)} variable), from ${m(r.total)} a month`, notes('What it means:', UnitCost.insight(i, r)), '',
        '| Service | A month | Per unit | Share |', '|---|---|---|---|', ...r.perLine.map((l) => `| ${l.service} | ${m(l.monthly)} | ${m(l.perUnit)} | ${n(l.share, 0)}% |`),
        a.growthPctPerMonth ? lines('', '| Month | Volume | Cost | Per unit |', '|---|---|---|---|', ...r.proj.filter((p) => p.month % every === 0 || p.month === a.months).map((p) => `| ${p.month} | ${n(p.volume, 0)} | ${m(p.cost)} | ${m(p.unitCost)} |`)) : null,
      )
    },
  }),
  tool({
    name: 'build_sla',
    slug: 'sla-ola-builder',
    title: 'SLA and OLAs',
    description: 'Writes a service level agreement with availability, priorities and service credits, plus an operational level agreement for each internal team and supplier, and checks that their times fit inside what the SLA promises.',
    input: {
      service: z.string().min(1), provider: z.string().default('IT'), customer: z.string().default(''), hours: z.enum(['24x7', 'business', 'extended']).default('business').describe('business: Monday to Friday; extended: every day'),
      dayStart: z.string().regex(/^\d{2}:\d{2}$/, 'use HH:MM').default('08:00'), dayEnd: z.string().regex(/^\d{2}:\d{2}$/, 'use HH:MM').default('18:00'), availabilityPct: z.number().min(0).max(100).default(99.5), maintenanceHoursPerMonth: z.number().min(0).default(4), maintenanceWindow: z.string().default('by agreement'),
      priorities: slaPriorities(z.object({ responseMinutes: z.number().positive(), resolveHours: z.number().positive(), withinTargetPct: z.number().min(1).max(100).default(95), clock: z.enum(['24x7', 'service']).default('service').describe('service: counts service hours only') })).optional().describe('Leave out for typical targets'),
      teams: z.array(z.object({ name: z.string().min(1), kind: z.enum(['triage', 'resolver', 'supplier']), hours: z.enum(['24x7', 'business', 'extended']).default('business'), priorities: slaPriorities(z.object({ responseMinutes: z.number().min(0), resolveHours: z.number().min(0) })) })).max(20).default([]),
      credits: z.array(z.object({ belowPct: z.number().min(0).max(100), creditPct: z.number().min(0).max(100) })).default([]), exclusions: textList('What doesn’t count'), reviewMonths: z.number().int().min(1).max(60).default(12),
    },
    run: (a) => {
      const byPri = <T,>(f: (p: SlaOla.Pri) => T) => Object.fromEntries(SlaOla.PRIS.map((p) => [p, f(p)])) as Record<SlaOla.Pri, T>
      const s: SlaOla.Spec = {
        service: a.service, provider: a.provider, customer: a.customer, hours: a.hours, dayStart: a.dayStart, dayEnd: a.dayEnd, availability: a.availabilityPct, maintenanceHours: a.maintenanceHoursPerMonth, maintenanceWindow: a.maintenanceWindow,
        targets: a.priorities ? byPri((p) => { const t = a.priorities![p]; return { response: t.responseMinutes, resolve: t.resolveHours, pct: t.withinTargetPct, clock: t.clock } }) : SlaOla.EMPTY.targets,
        teams: a.teams.map((t) => ({ name: t.name, kind: t.kind, hours: t.hours, targets: byPri((p) => ({ response: t.priorities[p].responseMinutes, resolve: t.priorities[p].resolveHours })) })),
        credits: a.credits.map((c) => ({ below: c.belowPct, credit: c.creditPct })), exclusions: a.exclusions.join('\n'), reviewMonths: a.reviewMonths,
      }
      if (s.hours !== '24x7' && SlaOla.hoursPerWeek(s.hours, s.dayStart, s.dayEnd) <= 0) return fail('the service day must end after it starts')
      return lines(SlaOla.sla(s), ...s.teams.map((t) => SlaOla.ola(s, t)), notes('Checks:', SlaOla.checks(s).map((c) => c.text)) || null)
    },
  }),
  tool({
    name: 'build_data_contract',
    slug: 'data-contract-generator',
    title: 'Data contract',
    description: 'Writes a data contract in the Open Data Contract Standard (YAML) from a CREATE TABLE statement or sample data, with ownership, service levels and quality rules. Can also write dbt tests, SQL checks or a readable page, and flags likely personal data.',
    input: {
      name: z.string().min(1), schema: z.string().min(1).max(500_000).describe('A CREATE TABLE statement, or sample CSV, JSON or NDJSON'), table: z.string().default('').describe('Defaults to the name'), location: z.string().default('').describe('Database and schema, or bucket path'),
      server: z.enum(['postgres', 'snowflake', 'bigquery', 'databricks', 's3', 'sqlserver', 'redshift']).default('postgres'), version: z.string().default('1.0.0'), status: z.enum(['draft', 'active', 'deprecated']).default('draft'), domain: z.string().default(''), product: z.string().default(''),
      purpose: z.string().default(''), usage: z.string().default(''), limitations: z.string().default(''), owner: z.string().default(''), ownerEmail: z.string().default(''), steward: z.string().default(''), support: z.string().default(''),
      freshnessHours: z.number().min(0).default(24), schedule: z.string().default(''), retentionDays: z.number().int().min(0).default(0), availabilityPct: z.number().min(0).max(100).default(99.5), consumers: textList('Who uses it'),
      columns: z.array(z.object({ name: z.string().min(1), description: z.string().optional(), classification: z.enum(DataContract.CLASSES).optional(), personalData: z.boolean().optional(), required: z.boolean().optional(), unique: z.boolean().optional(), primaryKey: z.boolean().optional(), allowed: z.array(z.string()).optional() })).default([]).describe('Details to add to columns found in the schema'),
      rules: z.array(z.object({ kind: z.enum(['rowcount', 'nulls', 'unique', 'allowed', 'range', 'fresh', 'sql']), column: z.string().default(''), value: z.string().default('').describe('rowcount: at least; nulls: at most; range: 0..100; fresh: hours; sql: the query'), severity: z.enum(['error', 'warning']).default('error'), description: z.string().default('') })).default([]),
      output: z.enum(['odcs', 'dbt', 'sql', 'markdown']).default('odcs'), standard: z.enum(DataContract.ODCS_VERSIONS).default('v3.2.0'),
    },
    run: (a) => {
      const got = DataContract.importColumns(a.schema)
      if (got.error || !got.columns.length) return fail(got.error ?? 'no columns found in the schema')
      const unknown = a.columns.find((c) => !got.columns.some((g) => g.name.toLowerCase() === c.name.toLowerCase()))
      if (unknown) return fail(`"${unknown.name}" isn’t a column in the schema: ${got.columns.map((c) => c.name).join(', ')}`)
      const columns = got.columns.map((g) => {
        const c = a.columns.find((x) => x.name.toLowerCase() === g.name.toLowerCase())
        if (!c) return g
        const pk = c.primaryKey ?? g.pk
        return merged(g, { description: c.description, classification: c.classification, pii: c.personalData, pk, required: c.required ?? (pk || g.required), unique: c.unique ?? (pk || g.unique), allowed: c.allowed?.join(', ') })
      })
      const slug = (x: string) => x.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const s: DataContract.Spec = {
        name: a.name, id: [a.domain, a.name].filter(Boolean).map(slug).join('-'), version: a.version, status: a.status, domain: a.domain, product: a.product, purpose: a.purpose, usage: a.usage, limitations: a.limitations, owner: a.owner, ownerEmail: a.ownerEmail,
        steward: a.steward, support: a.support, server: a.server, location: a.location, table: a.table || slug(a.name).replace(/-/g, '_'), freshnessHours: a.freshnessHours, schedule: a.schedule, retentionDays: a.retentionDays, availability: String(a.availabilityPct), columns, rules: a.rules, consumers: a.consumers.join('\n'),
      }
      const body = { odcs: () => DataContract.yaml(s, undefined, a.standard), dbt: () => DataContract.dbt(s), sql: () => DataContract.sqlChecks(s), markdown: () => DataContract.markdown(s) }[a.output]()
      const pii = columns.filter((c) => c.pii).map((c) => c.name)
      return lines(body, notes('Checks:', DataContract.checks(s).map((c) => c.text)) || null, pii.length ? `\nMarked as personal data, partly from column names: ${pii.join(', ')}. Confirm each one.` : null, /^\s*create\s/i.test(a.schema) ? null : '\nTypes and required columns were worked out from the sample: check them against the real table, and check that the examples are safe to share.')
    },
  }),
  /* ---------- batch 6: cloud platform, integration and operations tools ---------- */
  tool({
    name: 'name_azure_resources',
    slug: 'cloud-naming-generator',
    title: 'Azure resource names',
    description: 'Builds consistent Azure resource names from an organisation, workload, environment, region and number, using Microsoft’s Cloud Adoption Framework abbreviations, and checks each against its length and character rules.',
    input: {
      workload: z.string().min(1), environment: z.string().min(1).describe('For example prod, test, dev'), organisation: z.string().default('').describe('Short prefix; leave empty for none'), region: z.string().default('uksouth').describe('Azure region name, for example uksouth'),
      number: z.number().int().min(1).max(999).default(1), order: z.enum(['type-first', 'type-last']).default('type-first'),
      resources: z.array(z.enum(Naming.RESOURCES.map((r) => r.key) as [string, ...string[]])).min(1).default(Naming.DEFAULT_RESOURCES).describe(Naming.RESOURCES.map((r) => `${r.key}: ${r.label}`).join('; ')),
    },
    run: (a) => {
      const rows = Naming.generate({ org: a.organisation, workload: a.workload, env: a.environment, region: a.region, instance: a.number, order: a.order, resources: a.resources })
      return lines(
        '| Resource | Name | Length | Notes |', '|---|---|---|---|',
        ...rows.map((r) => `| ${r.rule.label} | \`${r.name}\` | ${r.name.length} of ${r.rule.max} | ${[...r.problems.map((p) => `PROBLEM: ${p}`), r.note, r.rule.global ? 'must be unique across Azure' : null].filter(Boolean).join('; ')} |`),
        rows.some((r) => r.problems.length) ? '\nFix the names marked PROBLEM before using them.' : null, `\nRules last checked ${Naming.LAST_CHECKED}.`,
      )
    },
  }),
  tool({
    name: 'plan_health_checks',
    slug: 'load-balancer-health-check-planner',
    title: 'Load balancer health checks',
    description: 'Works out how long a load balancer takes to drop a failed server and bring it back, checks the settings against the platform’s limits, and writes the configuration for Azure, AWS, HAProxy, Nginx or F5.',
    input: {
      platform: z.enum(Object.keys(Health.PLATFORMS) as [Health.Platform, ...Health.Platform[]]), protocol: z.enum(['http', 'https', 'tcp']).default('http'), port: z.number().int().default(8080), path: z.string().default('/healthz'),
      intervalSeconds: z.number().positive().default(10), timeoutSeconds: z.number().positive().default(5), unhealthyAfter: z.number().int().positive().default(3).describe('Failures in a row'), healthyAfter: z.number().int().positive().default(2).describe('Successes in a row, where the platform has this setting'), drainSeconds: z.number().min(0).default(30),
    },
    run: (a) => {
      const i: Health.Inputs = { platform: a.platform, protocol: a.protocol, port: a.port, path: a.path, interval: a.intervalSeconds, timeout: a.timeoutSeconds, unhealthy: a.unhealthyAfter, healthy: a.healthyAfter, drain: a.drainSeconds }
      const issues = Health.check(i), t = Health.timings(i)
      if (hasErrors(issues)) return lines('These settings won’t work:', ...issueLines(issues))
      // Nginx watches real requests and F5 counts time without an answer, so the probe arithmetic doesn't describe them.
      const timing = a.platform === 'nginx' ? [`Out of use for ${n(i.interval)} s after ${i.unhealthy} failed requests within ${n(i.interval)} s. How soon that happens depends on traffic.`]
        : a.platform === 'f5' ? [`Marked down after ${n(i.timeout)} s without a good answer.`]
          : [`Failed server dropped after ${n(t.detectBest)} to ${n(t.detectWorst)} s`, `Back in use after about ${n(t.recover)} s of good checks`]
      return lines(...timing, Health.PLATFORMS[a.platform].note, ...issueLines(issues), '', Health.config(i), '\nNames, addresses and ARNs are examples: replace them.')
    },
  }),
  tool({
    name: 'estimate_spot_savings',
    slug: 'spot-savings-estimator',
    title: 'Spot VM savings',
    description: 'Rates each workload for spot or preemptible VMs and estimates the monthly saving after work lost to interruptions. Uses the discount and interruption rate you give; it doesn’t look up live prices.',
    input: {
      workloads: z.array(z.object({ name: z.string().min(1), kind: z.enum(Object.keys(Spot.KINDS) as [Spot.Kind, ...Spot.Kind[]]), instances: z.number().int().positive(), hourlyPrice: z.number().min(0).describe('On-demand price per instance'), hoursPerMonth: z.number().min(0).max(744).default(730), checkpoints: z.boolean().default(false).describe('Saves progress, so little is lost') })).min(1).max(100),
      discountPct: z.number().min(0).max(95).default(70), interruptionsPerMonth: z.number().min(0).default(2).describe('Per instance'), hoursLostEach: z.number().min(0).default(1), currency: z.string().max(3).default('$'), commands: z.boolean().default(false).describe('Add example Azure, AWS and Google Cloud commands'),
    },
    run: (a) => {
      const r = Spot.calc({ workloads: a.workloads.map((w) => ({ name: w.name, kind: w.kind, instances: w.instances, hourly: w.hourlyPrice, hours: w.hoursPerMonth, checkpoint: w.checkpoints })), discount: a.discountPct, interruptionsPerMonth: a.interruptionsPerMonth, reworkHours: a.hoursLostEach, currency: a.currency })
      const m = (v: number) => `${a.currency}${num(v)}`
      return lines(
        `Saving on suitable workloads: ${m(r.saving)} a month, from ${m(r.onDemand)} on demand`, '', '| Workload | Spot? | On demand | Net saving | Why |', '|---|---|---|---|---|',
        ...r.rows.map((x) => `| ${x.name} | ${x.rating} | ${m(x.onDemand)} | ${x.rating === 'avoid' ? 'not counted' : m(x.net)} | ${x.why} |`),
        `\nAssumes ${n(a.discountPct)}% off and ${n(a.interruptionsPerMonth)} interruption(s) a month for each instance. Both vary by region, size and time: check current prices.`, a.commands ? `\n${Spot.setup()}` : null,
      )
    },
  }),
  tool({
    name: 'plan_partitions',
    slug: 'partitioning-planner',
    title: 'Data lake partitioning',
    description: 'Chooses how to partition a data lake table from its size, retention and query patterns: hour, day, month, year or none, a second key or clustering, and target file sizes. Writes the table definition for Athena, Iceberg or Delta Lake.',
    input: {
      table: z.string().regex(/^[A-Za-z_]\w*$/, 'letters, digits and underscores').default('events'), format: z.enum(['hive', 'iceberg', 'delta']).default('iceberg').describe('hive: Parquet with Athena partition projection'), location: z.string().default('s3://contoso-datalake/curated'), timestampColumn: z.string().regex(/^[A-Za-z_]\w*$/, 'letters, digits and underscores').default('event_ts'),
      gbPerDay: z.number().positive(), retentionDays: z.number().positive(), loadsPerDay: z.number().positive().default(24), typicalQueryDays: z.number().positive().default(7), queriesFilteredByDatePct: z.number().min(0).max(100).default(90),
      secondKey: z.string().regex(/^(?:[A-Za-z_]\w*)?$/, 'letters, digits and underscores').default('').describe('Another column queries often filter on'), secondKeyValues: z.number().int().positive().default(1).describe('How many different values it has'), queriesFilteredBySecondKeyPct: z.number().min(0).max(100).default(0),
    },
    run: (a) => {
      const s: Partition.Inputs = { table: a.table, bucket: a.location, tsCol: a.timestampColumn, format: a.format, gbPerDay: a.gbPerDay, retentionDays: a.retentionDays, ingestPerDay: a.loadsPerDay, queryDays: a.typicalQueryDays, dateFilterPct: a.queriesFilteredByDatePct, key2: a.secondKey, key2Card: a.secondKeyValues, key2FilterPct: a.queriesFilteredBySecondKeyPct }
      const p = Partition.plan(s)
      return lines(
        p.grain === 'none' ? 'Don’t partition by date' : `Partition by ${p.grain}: about ${Partition.fmtGb(p.perPartGb)} each, ${num(p.partitionsTotal)} partition(s) in all`, `Table size at full retention: ${Partition.fmtGb(p.totalGb)}`, `A typical query reads about ${n(p.typical * 100, 1)}% of the table`,
        `Files: aim for ${p.targetMb} MB, about ${num(p.filesPerPart)} per partition`, p.key2Why ? `Second key: ${p.key2Why}` : null, notes('Advice:', Partition.advice(s)) || null, '', Partition.ddl(s),
      )
    },
  }),
  tool({
    name: 'compare_file_formats',
    slug: 'file-format-comparer',
    title: 'Data file formats',
    description: 'Estimates file size, data scanned and monthly query cost for the same data as CSV, JSON, Avro, Parquet and ORC. Estimates come from typical encoding and compression, so test with real data before deciding.',
    input: {
      rows: z.number().positive(), integers: z.number().int().min(0).default(6).describe('Number of columns'), decimals: z.number().int().min(0).default(4), text: z.number().int().min(0).default(8), timestamps: z.number().int().min(0).default(2), booleans: z.number().int().min(0).default(0),
      textLength: z.number().positive().default(12), distinctTextPct: z.number().min(0).max(100).default(2).describe('How varied the text is'), emptyPct: z.number().min(0).max(100).default(5), columnNameLength: z.number().positive().default(12),
      columnsRead: z.number().int().positive().default(4), partitionReadPct: z.number().positive().max(100).default(100).describe('% of the data a query needs after partition filters'), queriesPerMonth: z.number().min(0).default(3000), dollarsPerTb: z.number().min(0).default(5),
    },
    run: (a) => {
      const i: FileFormat.Inputs = { rows: a.rows, ints: a.integers, floats: a.decimals, strings: a.text, timestamps: a.timestamps, bools: a.booleans, strLen: a.textLength, distinctPct: a.distinctTextPct, nullPct: a.emptyPct, keyLen: a.columnNameLength, colsRead: a.columnsRead, partitionPct: a.partitionReadPct, queries: a.queriesPerMonth, pricePerTb: a.dollarsPerTb }
      if (a.integers + a.decimals + a.text + a.timestamps + a.booleans < 1) return fail('give at least one column')
      const rows = FileFormat.compare(i)
      return lines('| Format | Size | Read per query | Query cost a month | One file read in parallel |', '|---|---|---|---|---|', ...rows.map((r) => `| ${r.label} | ${FileFormat.bytes(r.bytes)} | ${FileFormat.bytes(r.scannedPerQuery)} | ${FileFormat.money(r.monthly)} | ${r.splittable ? 'yes' : 'no'} |`), notes('Advice:', FileFormat.advice(i, rows)), `\nEstimates, not measurements. Example price: $${n(a.dollarsPerTb)} per TB scanned.`)
    },
  }),
  tool({
    name: 'design_mqtt_topics',
    slug: 'mqtt-topic-designer',
    title: 'MQTT topics and access rules',
    description: 'Checks an MQTT topic design for naming mistakes, reserved topics and devices that could impersonate each other, then writes least-privilege access rules for Mosquitto or AWS IoT Core. Can also say who would receive a message.',
    input: {
      topics: z.array(z.object({ pattern: z.string().min(1).describe('Use {placeholders}, for example contoso/{site}/{device}/telemetry'), publishers: z.array(z.string()).default([]), subscribers: z.array(z.string()).default([]), qos: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(1), retain: z.boolean().default(false), description: z.string().default('') })).min(1).max(100),
      deviceRole: z.string().default('device').describe('The role limited to its own topics; it needs a level of the same name, such as {device}'), output: z.enum(['mosquitto', 'aws', 'commands', 'checks-only']).default('mosquitto'), testTopic: z.string().default('').describe('A real topic, to list who would receive it'),
    },
    run: (a) => {
      const d: Mqtt.Design = { identity: a.deviceRole, roles: [...new Set([a.deviceRole, ...a.topics.flatMap((t) => [...t.publishers, ...t.subscribers])])], topics: a.topics.map((t) => ({ pattern: t.pattern, desc: t.description, qos: t.qos, retain: t.retain, pub: t.publishers, sub: t.subscribers })) }
      const bad = d.roles.find((r) => !/^[\w-]+$/.test(r))
      if (bad) return fail(`"${bad}" can’t be a role name: use letters, digits, hyphens and underscores`)
      const issues = Mqtt.check(d)
      const found = issues.length ? notes('Checks:', issues.map((x) => `${x.level === 'error' ? 'ERROR' : 'WARN'}: ${d.topics[x.topic].pattern}: ${x.msg}`)) : '\nNo problems found.'
      const who = a.testTopic ? Mqtt.whoCanSee(d, a.testTopic) : []
      const body = hasErrors(issues) || a.output === 'checks-only' ? null : a.output === 'aws' ? Mqtt.awsPolicy(d) : a.output === 'commands' ? Mqtt.examples(d) : Mqtt.mosquittoAcl(d)
      return lines(body, found.trimStart(), a.testTopic ? `\n${a.testTopic} would reach: ${who.length ? [...new Set(who.map((w) => w.role))].join(', ') : 'nobody'}` : null, hasErrors(issues) && a.output !== 'checks-only' ? '\nNo rules were written: fix the errors first.' : null, body && a.output === 'aws' ? '\nThe region and account number are examples. The policy covers the device role only.' : null)
    },
  }),
  tool({
    name: 'allocate_kubernetes_cost',
    slug: 'k8s-cost-estimator',
    title: 'Kubernetes cost by namespace',
    description: 'Splits a Kubernetes cluster’s monthly cost across namespaces by the CPU and memory they request, with shared services and idle capacity shown separately or shared out. Needs your own node prices.',
    input: {
      nodePools: z.array(z.object({ name: z.string().default('nodes'), nodes: z.number().positive(), vcpu: z.number().positive(), memoryGiB: z.number().positive(), hourlyPrice: z.number().min(0) })).min(1).max(50),
      namespaces: z.string().min(1).max(200_000).describe('One per line: name, CPU, memory. For example "payments, 1500m, 4Gi"'), sharedNamespaces: z.array(z.string()).optional().describe('Defaults to system, monitoring and ingress namespaces, found by name'),
      cpuSharePct: z.number().min(0).max(100).default(65).describe('% of node cost put down to CPU; the rest is memory'), shareOutSharedServices: z.boolean().default(true), shareOutIdle: z.boolean().default(false), controlPlaneMonthly: z.number().min(0).default(0), currency: z.string().max(3).default('£'), format: z.enum(['table', 'csv']).default('table'),
    },
    run: (a) => {
      const ns = K8sCost.parseNamespaces(a.namespaces).map((x) => (a.sharedNamespaces ? { ...x, shared: a.sharedNamespaces.includes(x.name) } : x))
      if (!ns.length) return fail('no namespaces found. Give one per line: name, CPU, memory')
      const s: K8sCost.Spec = { currency: a.currency, pools: a.nodePools.map((p) => ({ name: p.name, nodes: p.nodes, vcpu: p.vcpu, memGiB: p.memoryGiB, hourly: p.hourlyPrice })), namespaces: ns, cpuShare: a.cpuSharePct, idle: a.shareOutIdle ? 'spread' : 'separate', spreadShared: a.shareOutSharedServices, controlPlane: a.controlPlaneMonthly }
      if (a.format === 'csv') return K8sCost.toCsv(s)
      const r = K8sCost.allocate(s), m = (v: number) => `${a.currency}${num(v, 2)}`
      return lines(
        `Cluster: ${m(r.monthly)} a month (${m(r.perCore)} per core, ${m(r.perGiB)} per GiB)`, `Requested: ${n(r.requested.cpu)} of ${n(r.capacity.cpu)} cores, ${n(r.requested.memGiB)} of ${n(r.capacity.memGiB)} GiB`,
        r.overcommitted ? 'WARNING: namespaces request more than the nodes have, so check the figures.' : null, '', '| Namespace | Total a month | Share | Shared services | Idle |', '|---|---|---|---|---|',
        ...r.rows.filter((x) => !(x.shared && a.shareOutSharedServices && x.total === 0)).map((x) => `| ${x.name}${x.shared ? ' (shared)' : ''} | ${m(x.total)} | ${n(x.pct, 1)}% | ${m(x.sharedCost)} | ${m(x.idleCost)} |`), r.idle > 0 ? `| Idle capacity | ${m(r.idle)} | ${n((r.idle / r.monthly) * 100, 1)}% | | |` : null,
        `\nShared services: ${ns.filter((x) => x.shared).map((x) => x.name).join(', ') || 'none'}. Based on requests, not what was used.`,
      )
    },
  }),
  tool({
    name: 'build_alert_rule',
    slug: 'alert-rule-builder',
    title: 'Monitoring alert rule',
    description: 'Writes one alert as a Prometheus rule, an AWS CloudWatch alarm or an Azure Monitor alert, and warns about settings that cause noise or pages nobody needs. Covers error rate, latency, target down, CPU, disk and memory.',
    input: {
      alert: z.enum(Alert.PRESETS.map((p) => p.key) as [string, ...string[]]).describe(Alert.PRESETS.map((p) => `${p.key}: ${p.label}`).join('; ')), platform: z.enum(['prometheus', 'cloudwatch', 'azure', 'all']).default('prometheus'), name: z.string().regex(/^[A-Za-z][\w-]*$/, 'letters, digits, hyphens and underscores').optional(), service: z.string().regex(/^[\w.-]+$/, 'letters, digits, dots and hyphens').describe('Job or service name'),
      threshold: z.number().optional().describe('Defaults to a usual value for this alert'), forMinutes: z.number().int().min(1).max(1440).optional(), checkEveryMinutes: z.number().int().min(1).max(60).default(1), severity: z.enum(['critical', 'warning', 'info']).optional(), team: z.string().regex(/^[\w .-]*$/).default(''), runbookUrl: z.string().regex(/^(https?:\/\/[^\s"\\]+)?$/, 'a web address').default(''),
      azureResourceId: z.string().regex(/^[\w/.()-]*$/).default(''), azureActionGroup: z.string().regex(/^[\w/.()-]*$/).default(''), snsTopicArn: z.string().regex(/^[\w:.-]*$/).default(''), missingData: z.enum(['notBreaching', 'breaching', 'missing', 'ignore']).default('notBreaching').describe('CloudWatch only'),
    },
    run: (a) => {
      const p = Alert.PRESETS.find((x) => x.key === a.alert)!, d = Alert.DEFAULT_RULE
      const r: Alert.Rule = {
        preset: p.key, name: a.name ?? `${a.service}-${p.key}`.replace(/\./g, '-'), job: a.service, op: p.op, threshold: a.threshold ?? p.threshold, forMin: a.forMinutes ?? p.forMin, evalMin: a.checkEveryMinutes, severity: a.severity ?? p.severity, team: a.team, runbook: a.runbookUrl, summary: p.summary,
        resource: a.azureResourceId || d.resource, actionGroup: a.azureActionGroup || 'ag-oncall', snsTopic: a.snsTopicArn || 'arn:aws:sns:eu-west-2:123456789012:oncall', missing: a.missingData,
      }
      const want = a.platform === 'all' ? (['prometheus', 'cloudwatch', 'azure'] as const) : [a.platform]
      const seen = Alert.checks(r).filter((c) => !(/^CloudWatch:/.test(c.msg) && !want.includes('cloudwatch' as never)) && !(/^Azure Monitor:/.test(c.msg) && !want.includes('azure' as never)))
      return lines(...want.map((w) => `## ${{ prometheus: 'Prometheus', cloudwatch: 'CloudWatch', azure: 'Azure Monitor' }[w]}\n${{ prometheus: Alert.prometheus, cloudwatch: Alert.cloudwatch, azure: Alert.azure }[w](r)}`), ...issueLines(seen), want.some((w) => w !== 'prometheus') ? '\nResource names, IDs and ARNs you didn’t give are examples: replace them.' : null)
    },
  }),
  tool({
    name: 'build_tag_strategy',
    slug: 'tag-strategy-builder',
    title: 'Cloud tagging standard',
    description: 'Writes a cloud tagging standard for Azure, AWS and Google Cloud, checked against each cloud’s naming rules, or the policy that enforces it: an Azure Policy script, an AWS tag policy or an AWS service control policy.',
    input: {
      organisation: z.string().default(''), preset: z.enum(['minimum', 'standard', 'full']).default('standard').describe('Used when no tags are given: 4, 7 or 10 tags'), tags: z.array(z.object({ name: z.string().min(1).regex(/^[\w .:-]+$/, 'letters, digits, spaces, dots, colons, hyphens and underscores'), required: z.boolean().default(false), allowedValues: z.array(z.string().regex(/^[^,]*$/, 'no commas')).default([]), example: z.string().default(''), purpose: z.string().default('') })).max(50).optional(),
      style: z.enum(['pascal', 'lower', 'kebab', 'snake']).default('kebab'), clouds: z.array(z.enum(['azure', 'aws', 'gcp'])).min(1).default(['azure']), enforcement: z.enum(['audit', 'deny']).default('audit').describe('deny blocks deployments: start with audit'), output: z.enum(['standard', 'azure-policy', 'aws-tag-policy', 'aws-scp']).default('standard'),
    },
    run: (a) => {
      const s: Tags.Spec = { org: a.organisation, convention: a.style, enforce: a.enforcement, azure: a.clouds.includes('azure'), aws: a.clouds.includes('aws'), gcp: a.clouds.includes('gcp'), tags: a.tags?.length ? a.tags.map((t) => ({ name: t.name, required: t.required, values: t.allowedValues.join(', '), example: t.example, purpose: t.purpose })) : Tags.PRESETS[a.preset].tags }
      const v = Tags.validate(s)
      if (v.errors.length) return lines('Fix these first:', ...v.errors.map((e) => `- ${e}`))
      const body = { standard: () => Tags.toMarkdown(s), 'azure-policy': () => Tags.toAzureCli(s), 'aws-tag-policy': () => JSON.stringify(Tags.awsTagPolicy(s), null, 2), 'aws-scp': () => JSON.stringify(Tags.awsScp(s), null, 2) }[a.output]()
      return lines(body, notes('Checks:', v.warnings) || null, a.output === 'aws-scp' || (a.enforcement === 'deny' && a.output !== 'standard') ? '\nThis blocks deployments without the right tags. Try it on a test subscription or account first.' : null)
    },
  }),
  tool({
    name: 'build_cloud_budget',
    slug: 'budget-alert-generator',
    title: 'Cloud budget and alerts',
    description: 'Writes a cloud budget with spending alerts for Azure, AWS or Google Cloud, as a script, Terraform or (Azure) Bicep, and shows what each alert means in money. Budgets warn; they don’t stop spending.',
    input: {
      cloud: z.enum(['azure', 'aws', 'gcp']), name: z.string().min(1).max(63), amount: z.number().positive(), currency: z.string().length(3).default('GBP').describe('Must match the billing currency'), period: z.enum(['monthly', 'quarterly', 'annual']).default('monthly'), startMonth: z.string().regex(/^\d{4}-\d{2}$/, 'use YYYY-MM').describe('For Azure, this month or later'),
      emails: z.array(z.string()).default([]), alerts: z.array(z.object({ pct: z.number().positive(), forecast: z.boolean().default(false).describe('Warn when spending is on course to reach it') })).min(1).default(Budget.DEFAULT_THRESHOLDS), format: z.enum(['cli', 'terraform', 'bicep']).default('cli'),
      azureResourceGroup: z.string().default('').describe('Leave empty for the whole subscription'), gcpBillingAccount: z.string().default(''), gcpProject: z.string().default('').describe('Leave empty for the whole billing account'),
    },
    run: (a) => {
      const s: Budget.Spec = { cloud: a.cloud, format: a.format, name: a.name, amount: a.amount, currency: a.currency.toUpperCase(), period: a.period, start: a.startMonth, thresholds: a.alerts, emails: a.emails.join(', '), resourceGroup: a.azureResourceGroup, billingAccount: a.gcpBillingAccount, project: a.gcpProject }
      const e = Budget.validate(s)
      if (a.format === 'bicep' && a.cloud === 'gcp') e.push('Bicep is Azure only.')
      if (e.length) return lines('Fix these first:', ...e.map((x) => `- ${x}`))
      return lines(Budget.generate(s), 'Alerts:', ...Budget.alertAmounts(s).map((t) => `- ${n(t.pct)}% ${t.forecast ? 'forecast' : 'spent'}: ${s.currency} ${num(t.value, 2)}`), a.cloud === 'gcp' && !a.gcpBillingAccount ? '\nThe billing account ID is an example: replace it.' : null, '\nCost data arrives hours late, and a budget doesn’t stop spending.')
    },
  }),
  tool({
    name: 'build_vpn_tunnel',
    slug: 'vpn-tunnel-builder',
    title: 'Site-to-site VPN settings',
    description: 'Writes matching IPsec settings for both ends of a site-to-site VPN (Azure, AWS, FortiGate, Palo Alto, Cisco IOS-XE, strongSwan, pfSense), and checks that both platforms support them and the networks don’t overlap. Never asks for or returns the pre-shared key.',
    input: {
      ...Object.fromEntries((['siteA', 'siteB'] as const).map((k) => [k, vpnSide])) as Record<'siteA' | 'siteB', typeof vpnSide>,
      ikeVersion: z.union([z.literal(1), z.literal(2)]).default(2), phase1Encryption: z.enum(['aes256gcm', 'aes128gcm', 'aes256', 'aes128']).default('aes256gcm'), phase1Hash: z.enum(['sha512', 'sha384', 'sha256', 'sha1']).default('sha384'), dhGroup: vpnDh.default(20), phase1Seconds: z.number().int().positive().default(28800),
      phase2Encryption: z.enum(['aes256gcm', 'aes128gcm', 'aes256', 'aes128']).default('aes256gcm'), phase2Hash: z.enum(['sha512', 'sha384', 'sha256', 'sha1']).default('sha256').describe('Ignored with GCM, which checks integrity itself'), pfsGroup: z.union([z.literal(0), vpnDh]).default(20).describe('0 turns it off'), phase2Seconds: z.number().int().positive().default(3600),
    },
    run: (a) => {
      const side = (s: typeof a.siteA): Vpn.Side => ({ platform: s.platform, name: s.name, publicIp: s.publicIp, subnets: s.networks.join(', ') })
      const i: Vpn.Inputs = { a: side(a.siteA), b: side(a.siteB), ike: a.ikeVersion, p1Enc: a.phase1Encryption, p1Integ: a.phase1Hash, dh: a.dhGroup, p1Life: a.phase1Seconds, p2Enc: a.phase2Encryption, p2Integ: a.phase2Hash, pfs: a.pfsGroup, p2Life: a.phase2Seconds }
      if (i.a.name === i.b.name) return fail('give each site a different name')
      const issues = Vpn.check(i)
      if (hasErrors(issues)) return lines('These settings won’t work:', ...issueLines(issues))
      return lines(Vpn.summary(i), ...issueLines(issues), `\n## ${i.a.name}\n${Vpn.config(i, 'a')}`, `\n## ${i.b.name}\n${Vpn.config(i, 'b')}`, '\nReplace <pre-shared key> yourself with the same long random value at both ends, and don’t paste it into a chat. Interface names, resource groups and IDs are examples. Vendors change what they support: check the current documentation.')
    },
  }),
  tool({
    name: 'estimate_query_cost',
    slug: 'query-cost-estimator',
    title: 'Data lake query cost',
    description: 'Estimates the data scanned and monthly cost of a set of queries on Amazon Athena, BigQuery on-demand and Redshift Spectrum, then ranks what would save most: Parquet, date partitions, fewer columns or caching.',
    input: {
      tables: z.array(z.object({ name: z.string().min(1), gb: z.number().positive().describe('Stored size'), format: z.enum(QueryCost.FORMATS.map((f) => f.key) as [QueryCost.FormatKey, ...QueryCost.FormatKey[]]), columns: z.number().int().positive(), partitionedByDate: z.boolean().default(false), daysOfData: z.number().positive() })).min(1).max(100),
      queries: z.array(z.object({ name: z.string().min(1), table: z.string().min(1), columnsRead: z.number().int().positive().optional().describe('Leave out for SELECT *'), daysRead: z.number().positive(), runsPerDay: z.number().positive() })).min(1).max(200),
      prices: z.object({ athena: z.number().min(0).default(5), bigquery: z.number().min(0).default(6.25), spectrum: z.number().min(0).default(5) }).optional().describe('Dollars per TB (BigQuery: per TiB)'), suggestFor: z.enum(['athena', 'bigquery', 'spectrum']).default('athena'),
    },
    run: (a) => {
      const missing = a.queries.find((q) => !a.tables.some((t) => t.name === q.table))
      if (missing) return fail(`"${missing.name}" reads "${missing.table}", which isn’t in the tables: ${a.tables.map((t) => t.name).join(', ')}`)
      const w: QueryCost.Workload = {
        tables: a.tables.map((t) => ({ name: t.name, gb: t.gb, format: t.format, columns: t.columns, partitioned: t.partitionedByDate, days: t.daysOfData })), prices: a.prices ?? QueryCost.DEFAULT_PRICES, free: true,
        queries: a.queries.map((q) => { const table = a.tables.findIndex((t) => t.name === q.table); return { name: q.name, table, cols: q.columnsRead ?? a.tables[table].columns, star: q.columnsRead === undefined, days: q.daysRead, perDay: q.runsPerDay } }),
      }
      const c = QueryCost.cost(w), save = QueryCost.savings(w, a.suggestFor)
      const label = QueryCost.ENGINES.find((e) => e.key === a.suggestFor)!.label
      return lines(
        ...QueryCost.ENGINES.map((e) => `${e.label}: ${QueryCost.money(c.totals[e.key])} a month, ${QueryCost.bytes(c.bytes[e.key])} scanned`), '', '| Query | Athena | BigQuery | Spectrum |', '|---|---|---|---|', ...c.rows.map((r) => `| ${r.q.name} | ${QueryCost.money(r.monthly.athena)} | ${QueryCost.money(r.monthly.bigquery)} | ${QueryCost.money(r.monthly.spectrum)} |`),
        save.length ? notes(`Savings on ${label}, each on its own:`, save.map((s) => `${s.title}: ${QueryCost.money(s.before)} to ${QueryCost.money(s.after)} a month. ${s.detail}`)) : null, save.length > 1 ? `\nAll together: ${QueryCost.money(QueryCost.cost(QueryCost.allApplied(w, a.suggestFor)).totals[a.suggestFor])} a month.` : null,
        `\nEstimates of data scanned only. ${a.prices ? 'Your prices.' : `Example US list prices, last checked ${QueryCost.LAST_CHECKED}.`} BigQuery’s total takes off its free 1 TiB.`,
      )
    },
  }),
  tool({
    name: 'plan_synthetic_checks',
    slug: 'synthetic-check-planner',
    title: 'Synthetic monitoring checks',
    description: 'Plans uptime checks from outside: monthly runs, worst-case time to notice an outage, and rough cost on Datadog, Grafana, New Relic, CloudWatch and Azure. Can write blackbox_exporter, k6 or Datadog Terraform configuration.',
    input: {
      checks: z.array(z.object({ name: z.string().min(1), target: z.string().min(1).describe('URL, or host:port'), kind: z.enum(['http', 'browser', 'ssl', 'dns', 'tcp']).default('http'), everyMinutes: z.number().positive().max(1440).default(5), locations: z.number().int().min(1).max(50).default(2), critical: z.boolean().default(false), expect: z.string().default('').describe('Status code, or text on the page') })).min(1).max(200),
      failuresBeforeAlert: z.number().int().min(1).max(20).default(2), certificateWarningDays: z.number().int().min(1).max(90).default(21), output: z.enum(['plan', 'blackbox', 'k6', 'datadog', 'csv']).default('plan'),
    },
    run: (a) => {
      const p: Synthetic.Plan = { checks: a.checks.map((c) => ({ name: c.name, target: c.target, kind: c.kind, every: c.everyMinutes, locations: c.locations, critical: c.critical, expect: c.expect })), failures: a.failuresBeforeAlert, certDays: a.certificateWarningDays }
      const advice = notes('Checks:', Synthetic.checks(p).map((x) => x.text)) || null
      if (a.output !== 'plan') return lines({ blackbox: Synthetic.blackbox, k6: Synthetic.k6, datadog: Synthetic.datadog, csv: Synthetic.csv }[a.output](p), advice)
      const t = Synthetic.totals(p)
      return lines(
        `Runs a month: ${num(t.all)} (${num(t.api)} simple, ${num(t.browser)} browser)`, '', '| Check | Runs a month | Longest before an alert |', '|---|---|---|', ...p.checks.map((c) => `| ${c.name} | ${num(Synthetic.runs(c))} | ${n(Synthetic.detect(c, p.failures))} min |`), advice,
        '\nRough monthly cost:', ...Synthetic.quotes(p).map((q) => `- ${q.name}: ${Synthetic.usd(q.total)}${q.plus ? ` plus ${q.plus}` : ''}${!q.browser && t.browser ? ' (browser checks not covered)' : ''}. ${q.detail}. ${q.note}`), `\nList prices last checked ${Synthetic.LAST_CHECKED}: confirm before buying.`,
      )
    },
  }),
  tool({
    name: 'build_retry_policy',
    slug: 'integration-retry-builder',
    title: 'Retry policy',
    description: 'Works out a retry policy with backoff and jitter: when each attempt happens, the longest a caller waits, and risks such as duplicate payments or retry storms. Writes it for Step Functions, Azure Functions, Logic Apps, Python, .NET, TypeScript or queues.',
    input: {
      name: z.string().regex(/^[A-Za-z][\w-]*$/, 'letters, digits, hyphens and underscores').default('call-api'), attempts: z.number().int().min(1).max(20).default(5).describe('In all, counting the first'), firstWaitSeconds: z.number().positive().default(1), multiplier: z.number().min(1).max(10).default(2), longestWaitSeconds: z.number().positive().default(30), jitter: z.enum(['none', 'full', 'equal', 'decorrelated']).default('full'),
      timeoutSeconds: z.number().min(0).default(10).describe('For each attempt; 0 for none'), callerWaitsSeconds: z.number().min(0).default(0).describe('Longest the caller will wait in all; 0 for no limit'), safeToRepeat: z.boolean().describe('Whether doing it twice does no harm'), idempotencyKey: z.boolean().default(false), honourRetryAfter: z.boolean().default(true), retryOn500: z.boolean().default(false),
      layersRetrying: z.number().int().min(1).max(10).default(1), callers: z.number().int().min(1).default(50).describe('How many would fail at once in an outage'), deadLetterQueue: z.boolean().default(true), circuitBreaker: z.boolean().default(false), output: z.enum(['plan', 'step-functions', 'azure-functions', 'logic-apps', 'python', 'dotnet', 'typescript', 'queues']).default('plan'),
    },
    run: (a) => {
      const p: Retry.Policy = { name: a.name, attempts: a.attempts, initial: a.firstWaitSeconds, multiplier: a.multiplier, maxDelay: a.longestWaitSeconds, jitter: a.jitter, timeout: a.timeoutSeconds, budget: a.callerWaitsSeconds, retryAfter: a.honourRetryAfter, idempotent: a.safeToRepeat, idemKey: a.idempotencyKey, codes: { ...Retry.DEFAULTS.codes, s500: a.retryOn500 }, layers: a.layersRetrying, clients: a.callers, dlq: a.deadLetterQueue, breaker: a.circuitBreaker }
      const advice = issueLines(Retry.advice(p).filter((x) => x.level !== 'ok'))
      const code = { 'step-functions': Retry.stepFunctions, 'azure-functions': Retry.azureFunctions, 'logic-apps': Retry.logicApps, python: Retry.python, dotnet: Retry.polly, typescript: Retry.typescript, queues: Retry.queues } as const
      if (a.output !== 'plan') return lines(code[a.output](p), ...advice)
      const span = (x: number, y: number) => (x === y ? Retry.fmtS(x) : `${Retry.fmtS(x)} to ${Retry.fmtS(y)}`)
      return lines('| Attempt | Wait before it | Starts at |', '|---|---|---|', ...Retry.timeline(p).map((s) => `| ${s.attempt} | ${s.attempt === 1 ? 'none' : span(s.waitMin, s.waitMax)} | ${s.attempt === 1 ? '0 s' : span(s.startMin, s.startMax)} |`), `\nRetries on: ${[p.codes.timeout ? 'timeouts' : '', p.codes.network ? 'network errors' : '', ...Retry.retriedCodes(p).map(String)].filter(Boolean).join(', ')}`, ...advice)
    },
  }),
  tool({
    name: 'build_ai_tool_schema',
    slug: 'tool-schema-builder',
    title: 'AI tool definition',
    description: 'Writes a tool (function calling) definition for Claude, OpenAI, Gemini or MCP from one list of parameters, with a TypeScript type or JSON Schema, checks the names and descriptions, and can test a sample call against it.',
    input: {
      name: z.string().min(1), description: z.string().min(1).describe('What it does, when to use it and when not to'), strict: z.boolean().default(true).describe('OpenAI strict mode'),
      parameters: z.array(aiParam.extend({ type: z.enum(['string', 'integer', 'number', 'boolean', 'array', 'object']).default('string'), itemType: z.enum(['string', 'integer', 'number', 'boolean']).default('string').describe('For arrays'), fields: z.array(aiParam).default([]).describe('For objects') })).max(50).default([]),
      target: z.enum(['claude', 'openai-responses', 'openai-chat', 'gemini', 'mcp', 'json-schema', 'typescript']).default('claude'), sampleCall: z.string().default('').describe('JSON arguments to test'),
    },
    run: (a) => {
      const one = (x: z.infer<typeof aiParam>, more: Partial<ToolSchema.Param> = {}) => ToolSchema.p(x.name, x.type as ToolSchema.PType, x.description, { required: x.required, enumValues: x.allowed.join(', '), min: x.min === undefined ? '' : String(x.min), max: x.max === undefined ? '' : String(x.max), pattern: x.pattern, format: x.format ?? '', ...more })
      if ([...a.parameters, ...a.parameters.flatMap((x) => x.fields)].some((x) => x.allowed.some((v) => v.includes(',')))) return fail('allowed values can’t contain commas')
      const t: ToolSchema.Tool = { name: a.name, description: a.description, strict: a.strict, params: a.parameters.map((x) => one(x as never, { type: x.type, items: x.itemType, children: x.fields.map((f) => one(f)) })) }
      const make = { claude: ToolSchema.anthropic, 'openai-responses': ToolSchema.openaiResponses, 'openai-chat': ToolSchema.openaiChat, gemini: ToolSchema.gemini, mcp: ToolSchema.mcp, 'json-schema': ToolSchema.jsonSchema }
      const v = a.sampleCall ? ToolSchema.validate(t, a.sampleCall) : null
      return lines(a.target === 'typescript' ? ToolSchema.typescript(t) : JSON.stringify(make[a.target](t), null, 2), ...issueLines(ToolSchema.checks(t).filter((c) => c.level !== 'ok' && (a.target.startsWith('openai') || !/strict mode/.test(c.text)))), v ? `\nSample call: ${v.parseError ? `not valid JSON (${v.parseError})` : v.ok ? 'fits' : `doesn’t fit\n${v.issues.map((x) => `- ${x.path} ${x.message}`).join('\n')}`}` : `\nExample call:\n${ToolSchema.example(t)}`)
    },
  }),
  tool({
    name: 'check_ot_segmentation',
    slug: 'ot-segmentation-planner',
    title: 'OT network segmentation',
    description: 'Checks planned traffic between zones of an industrial network against Purdue levels and IEC 62443 zoning: direct IT to OT links, unprotected industrial protocols, remote access and safety systems. Writes a zones and conduits document or a firewall rule outline.',
    input: {
      site: z.string().default(''), zones: z.array(z.object({ name: z.string().min(1), level: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(3.5), z.literal(4), z.literal(5)]).describe('Purdue level; 3.5 is the industrial DMZ, 5 is the internet or cloud'), securityLevel: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(2).describe('IEC 62443 target, SL 1 to 4'), safety: z.boolean().default(false).describe('A safety instrumented system'), assets: z.array(z.string()).default([]) })).min(1).max(50),
      flows: z.array(z.object({ from: z.string().min(1), to: z.string().min(1), protocol: z.enum(OtSeg.PROTOCOLS.map((p) => p.key) as [OtSeg.Proto, ...OtSeg.Proto[]]), purpose: z.string().default('') })).max(200).default([]), output: z.enum(['document', 'firewall', 'findings']).default('document'),
    },
    run: (a) => {
      const names = a.zones.map((z) => z.name)
      if (new Set(names).size !== names.length) return fail('two zones have the same name')
      const lost = a.flows.flatMap((f) => [f.from, f.to]).find((x) => !names.includes(x))
      if (lost) return fail(`"${lost}" isn’t one of the zones: ${names.join(', ')}`)
      const p: OtSeg.Plan = { site: a.site, zones: a.zones.map((z) => ({ id: z.name, name: z.name, level: z.level, sl: z.securityLevel, safety: z.safety })), assets: a.zones.flatMap((z) => z.assets.map((x) => ({ name: x, zone: z.name, kind: '' }))), flows: a.flows.map((f) => ({ from: f.from, to: f.to, proto: f.protocol, purpose: f.purpose })) }
      const found = OtSeg.analyse(p).map((f) => `${{ bad: 'FIX', warn: 'REVIEW', info: 'NOTE' }[f.level]}: ${f.text}`)
      return lines(a.output === 'findings' ? (found.length ? found.map((x) => `- ${x}`).join('\n') : 'No problems found in these flows.') : a.output === 'firewall' ? `${OtSeg.firewall(p)}${notes('Findings:', found)}` : OtSeg.document(p), '\nA planning aid, not a certified assessment. Have an OT engineer and the safety team review it, and test changes outside production.')
    },
  }),
  tool({
    name: 'choose_mailbox_type',
    slug: 'mailbox-type-chooser',
    title: 'Mailbox or group type',
    description: 'Recommends a shared mailbox, Microsoft 365 group, distribution list, mail-enabled security group, dynamic distribution group or Team for a shared address, with the reasons and the PowerShell to create it.',
    input: {
      replyAsSharedAddress: z.boolean().default(false), sharedInbox: z.boolean().default(false).describe('Everyone works from one inbox'), calendar: z.boolean().default(false), files: z.boolean().default(false), chat: z.boolean().default(false),
      externalSenders: z.boolean().default(false), grantsPermissions: z.boolean().default(false).describe('Also used to give access to resources'), automaticMembership: z.boolean().default(false).describe('Membership follows attributes such as department'), selfManaged: z.boolean().default(false), members: z.number().int().min(1).default(10),
    },
    run: (a) => {
      const r = Mailbox.recommend({ replyAs: a.replyAsSharedAddress, sharedInbox: a.sharedInbox, calendar: a.calendar, files: a.files, chat: a.chat, external: a.externalSenders, permissions: a.grantsPermissions, autoMembership: a.automaticMembership, selfManaged: a.selfManaged, members: a.members })
      const o = Mailbox.OPTIONS[r.best], next = r.ranked[1]
      return lines(`Best fit: ${o.name}`, r.why[r.best].length > 0 && `Because ${r.why[r.best].join('; ')}.`, `Cost: ${o.cost}`, notes('Good:', o.pros), notes('Watch for:', o.cons), `\nNext best: ${Mailbox.OPTIONS[next].name} (score ${r.score[next]} against ${r.score[r.best]})`, `\nCreate it (example names; change them):\n${o.create}`)
    },
  }),
  tool({
    name: 'check_windows11_readiness',
    slug: 'windows11-readiness',
    title: 'Windows 11 readiness',
    description: 'Checks devices against the Windows 11 hardware requirements (processor, TPM 2.0, Secure Boot, memory, storage) from their details or a CSV export, with the reason for each failure. Can also give the PowerShell that collects the details.',
    input: {
      devices: z.array(z.object({ name: z.string().default(''), processor: z.string(), tpm: z.string().default('').describe('For example 2.0, 1.2 or none'), secureBoot: z.string().default('').describe('yes, no, or empty if not known'), ramGB: z.number().min(0).default(0).describe('0 if not known'), diskGB: z.number().min(0).default(0).describe('0 if not known') })).max(500).default([]),
      csv: z.string().max(200_000).default('').describe('Or a CSV with a header row: Name, Processor, TPM, SecureBoot, RAMGB, DiskGB'), collectScript: z.boolean().default(false).describe('Return the PowerShell to run on a device'),
    },
    run: (a) => {
      if (a.collectScript && !a.devices.length && !a.csv) return Win11.POWERSHELL
      const list: Win11.Device[] = a.devices.map((d) => ({ name: d.name, cpu: d.processor, tpm: d.tpm, secureBoot: d.secureBoot, ramGB: d.ramGB, diskGB: d.diskGB }))
      if (a.csv) {
        const p = Win11.parseFleet(a.csv, 5000)
        if (p.error) return fail(p.error)
        list.push(...p.devices)
      }
      if (!list.length) return fail('give devices or a CSV')
      const res = list.map(Win11.checkDevice)
      const n = (v: Win11.Verdict) => res.filter((r) => r.verdict === v).length
      const word = { ready: 'READY', 'not-ready': 'NOT READY', check: 'CHECK' }
      const shown = [...res].sort((x, y) => Number(x.verdict === 'ready') - Number(y.verdict === 'ready')).slice(0, 200)
      const blank = list.filter((d) => !d.ramGB || !d.diskGB).length
      return lines(`${res.length} device(s): ${n('ready')} ready, ${n('not-ready')} not ready, ${n('check')} to check`, ...shown.map((r, i) => `- ${r.device.name || `Device ${i + 1}`}: ${word[r.verdict]}${r.reasons.length ? `. ${r.reasons.join('. ')}` : ''}`), res.length > shown.length && `…and ${res.length - shown.length} more`, blank > 0 && `\nMemory or storage wasn’t given for ${blank} device(s), so it wasn’t checked there.`, '\nProcessors are matched by family. Confirm any doubt on Microsoft’s supported processor lists.', a.collectScript && `\n${Win11.POWERSHELL}`)
    },
  }),
  tool({
    name: 'estimate_hybrid_benefit',
    slug: 'hybrid-benefit-calculator',
    title: 'Azure Hybrid Benefit',
    description: 'Works out the Windows Server and SQL Server core licences needed for Azure Hybrid Benefit on a set of VMs, how far the licences already owned stretch, and the monthly saving, with the Azure CLI commands to turn it on.',
    input: {
      vms: z.array(z.object({ name: z.string().min(1), vcpu: z.number().int().min(1).max(1000), count: z.number().int().min(1).default(1), hoursPerMonth: z.number().min(0).max(744).default(730), windows: z.boolean().default(true), sql: z.enum(['none', 'standard', 'enterprise']).default('none') })).min(1).max(200),
      ownedWindowsCores: z.number().min(0).default(0).describe('Core licences with Software Assurance or a subscription'), ownedSqlStandardCores: z.number().min(0).default(0), ownedSqlEnterpriseCores: z.number().min(0).default(0),
      windowsRate: z.number().min(0).default(Hybrid.DEFAULTS.winRate).describe('Licence cost per vCPU-hour in your region; the default is an example'), sqlStandardRate: z.number().min(0).default(Hybrid.DEFAULTS.sqlStdRate), sqlEnterpriseRate: z.number().min(0).default(Hybrid.DEFAULTS.sqlEntRate),
    },
    run: (a) => {
      const r = Hybrid.calc({ vms: a.vms.map((v) => ({ name: v.name, vcpu: v.vcpu, count: v.count, hours: v.hoursPerMonth, os: v.windows ? 'windows' : 'linux', sql: v.sql })), winRate: a.windowsRate, sqlStdRate: a.sqlStandardRate, sqlEntRate: a.sqlEnterpriseRate, ownedWin: a.ownedWindowsCores, ownedSqlStd: a.ownedSqlStandardCores, ownedSqlEnt: a.ownedSqlEnterpriseCores, currency: '$' })
      const need = (what: string, cores: number, short: number) => (cores ? `- ${what}: ${num(cores)} core licences needed, ${short ? `${num(short)} short` : 'covered'}` : null)
      return lines('Licences', need('Windows Server', r.winNeeded, r.winShort), need('SQL Server Standard', r.stdNeeded, r.stdShort), need('SQL Server Enterprise', r.entNeeded, r.entShort), `\nSaving with the licences you own: ${usd(r.achievableMonthly)} a month, ${usd(r.achievableAnnual)} a year`, `Saving if every VM were covered: ${usd(r.maxMonthly)} a month`, '\n| VM | Windows cores | SQL cores | Most it could save a month |', '|---|---|---|---|', ...r.rows.map((v) => `| ${v.name} (${v.count} × ${v.vcpu} vCPU) | ${v.winCores} | ${v.sqlCores} | ${usd(v.winSave + v.sqlSave)} |`), '\nLicences have minimums per VM: 8 cores for Windows Server, 4 for SQL Server. Rates are examples in US dollars unless you gave your own.', `\n${Hybrid.commands()}`)
    },
  }),
  tool({
    name: 'plan_rag_system',
    slug: 'rag-planner',
    title: 'RAG size and cost',
    description: 'Sizes a retrieval-augmented generation (RAG) system: number of chunks, embedding cost, vector storage and memory, tokens per question and monthly cost, with advice on chunk size, overlap and retrieval.',
    input: {
      documents: z.number().int().min(1).default(Rag.DEFAULTS.docs), pagesPerDocument: z.number().positive().default(Rag.DEFAULTS.pagesPerDoc), tokensPerPage: z.number().positive().default(Rag.DEFAULTS.tokensPerPage), chunkTokens: z.number().int().min(16).default(Rag.DEFAULTS.chunk), overlapTokens: z.number().int().min(0).default(Rag.DEFAULTS.overlap),
      embedder: z.enum(Rag.EMBEDDERS.map((x) => x.key) as [string, ...string[]]).default(Rag.DEFAULTS.embedder).describe(Rag.EMBEDDERS.map((x) => `${x.key} = ${x.label}`).join('; ')), store: z.enum(Rag.STORES.map((x) => x.key) as [string, ...string[]]).default(Rag.DEFAULTS.store).describe(Rag.STORES.map((x) => `${x.key} = ${x.label}`).join('; ')),
      model: z.enum(Rag.LLMS.map((x) => x.key) as [string, ...string[]]).default(Rag.DEFAULTS.llm).describe('Size of the answering model'), inputPricePerMillion: z.number().min(0).optional().describe('US dollars; overrides the example price'), outputPricePerMillion: z.number().min(0).optional(),
      queriesPerMonth: z.number().min(0).default(Rag.DEFAULTS.queries), chunksRetrieved: z.number().int().min(1).max(200).default(Rag.DEFAULTS.topK), reranker: z.boolean().default(false), answerTokens: z.number().min(0).default(Rag.DEFAULTS.answerTokens), monthlyChangePercent: z.number().min(0).max(1000).default(Rag.DEFAULTS.churnPct),
    },
    run: (a) => {
      if (a.overlapTokens >= a.chunkTokens) return fail('overlapTokens must be smaller than chunkTokens')
      const e = Rag.EMBEDDERS.find((x) => x.key === a.embedder)!, st = Rag.STORES.find((x) => x.key === a.store)!, m = Rag.LLMS.find((x) => x.key === a.model)!
      const i: Rag.Inputs = { ...Rag.DEFAULTS, docs: a.documents, pagesPerDoc: a.pagesPerDocument, tokensPerPage: a.tokensPerPage, chunk: a.chunkTokens, overlap: a.overlapTokens, embedder: e.key, embedPrice: e.pricePerM, dims: e.dims, store: st.key, storePrice: st.perGbMonth, churnPct: a.monthlyChangePercent, queries: a.queriesPerMonth, topK: a.chunksRetrieved, rerank: a.reranker, llm: m.key, inPrice: a.inputPricePerMillion ?? m.inPerM, outPrice: a.outputPricePerMillion ?? m.outPerM, context: m.context, answerTokens: a.answerTokens }
      const p = Rag.plan(i)
      return lines(`Chunks: ${num(p.chunks)} (${num(p.chunksPerDoc)} a document)`, `Vector store: ${num(p.storageGb, 2)} GB on disk, about ${num(p.ramGb, 2)} GB of memory for a fast index (${st.label})`, `Each question sends ${num(p.inputPerQuery)} tokens to the model, ${(p.contextShare * 100).toFixed(1)}% of its context`, `\nEmbedding everything once: ${Rag.usd(p.embedOnce)}`, `Each month: ${Rag.usd(p.monthly)}`, `- Answers: ${Rag.usd(p.llmMonthly)}`, `- Storage: ${Rag.usd(p.storageMonthly)}`, `- Embedding changes and questions: ${Rag.usd(p.embedMonthly + p.embedQuery)}`, p.perQuery > 0 && `A question costs about ${Rag.usd(p.perQuery)}`, notes('Advice:', Rag.advice(i, p)), `\n${st.note} Model prices are typical tiers, not quotes; checked ${Rag.LAST_CHECKED}.`)
    },
  }),
  tool({
    name: 'estimate_ai_roi',
    slug: 'ai-roi-calculator',
    title: 'AI assistant return on investment',
    description: 'Estimates cost, value, payback and break-even time saved for an AI assistant rollout such as Microsoft 365 Copilot or Claude Team, allowing for slow adoption and for time saved that never turns into value, and shows which assumptions matter most.',
    input: {
      product: z.enum(AiRoi.PRESETS.map((x) => x.key) as [string, ...string[]]).optional().describe(`Fills in the list price: ${AiRoi.PRESETS.map((x) => `${x.key} = ${x.label}`).join('; ')}`), pricePerUserMonth: z.number().min(0).optional().describe('Needed if there is no product'), currency: z.enum(['£', '$', '€']).default('£').describe('For every figure'),
      users: z.number().int().min(1), adoptionPercent: z.number().min(0).max(100).default(60).describe('Weekly active users once settled'), rampMonths: z.number().min(0).max(60).default(6), hoursSavedPerWeek: z.number().min(0).max(40).default(1.5).describe('Per active user'), valuePercent: z.number().min(0).max(100).default(50).describe('Share of time saved that becomes useful work'),
      hourlyCost: z.number().min(0).describe('Salary plus on-costs, per hour'), weeksPerYear: z.number().min(1).max(52).default(46), oneOffCosts: z.number().min(0).default(0), runningCostsPerYear: z.number().min(0).default(0), months: z.number().int().min(1).max(120).default(36),
    },
    run: (a) => {
      const preset = AiRoi.PRESETS.find((x) => x.key === a.product)
      if (!preset && a.pricePerUserMonth === undefined) return fail('give a product or a pricePerUserMonth')
      if (preset && preset.currency !== a.currency && a.pricePerUserMonth === undefined) return fail(`${preset.label} is listed in ${preset.currency}. Set currency to ${preset.currency}, or give pricePerUserMonth in ${a.currency}`)
      const own = a.pricePerUserMonth !== undefined
      const s: AiRoi.Inputs = { preset: own ? '' : preset!.key, currency: a.currency, price: a.pricePerUserMonth ?? preset!.price, users: a.users, adoption: a.adoptionPercent, ramp: a.rampMonths, hours: a.hoursSavedPerWeek, realise: a.valuePercent, rate: a.hourlyCost, weeks: a.weeksPerYear, oneOff: a.oneOffCosts, ongoing: a.runningCostsPerYear, horizon: a.months }
      const r = AiRoi.summary(s), m = (v: number) => AiRoi.fmtMoney(v, a.currency)
      return lines(`Over ${a.months} months: costs ${m(r.totalCost)}, value ${m(r.totalValue)}, net ${m(r.net)} (${Math.round(r.roi * 100)}% return)`, r.payback ? `Pays back in month ${r.payback}` : `Doesn’t pay back within ${a.months} months`, Number.isFinite(r.breakEvenHours) ? `Break-even: each active user must save ${num(r.breakEvenHours, 2)} hours a week (${num(r.breakEvenMinsPerDay)} minutes a day)` : 'Break-even can’t be worked out: nobody is active, or time saved has no value', Number.isFinite(r.costPerActive) && `Cost for each active user: ${a.currency}${r.costPerActive.toFixed(2)} a month`, notes('What moves the result most (each changed by 25%):', AiRoi.tornado(s).slice(0, 4).map((t) => `${t.label}: ${m(Math.min(t.lo, t.hi))} to +${m(Math.max(t.lo, t.hi))}`)), ...issueLines(AiRoi.checks(s)), preset && !own && `\nPrice: ${preset.note} Checked ${AiRoi.LAST_CHECKED}.`)
    },
  }),
  tool({
    name: 'compare_iot_platform_cost',
    slug: 'iot-platform-cost',
    title: 'IoT platform cost',
    description: 'Compares the monthly cost of AWS IoT Core and Azure IoT Hub for a fleet of devices, from message count and size, twins or shadows and rules, with the right IoT Hub tier and ways to pay less.',
    input: {
      devices: z.number().int().min(1), messagesPerDeviceDay: z.number().min(0).describe('Sent by each device'), messageKB: z.number().positive().default(0.5), commandsPerDeviceDay: z.number().min(0).default(0).describe('Sent to each device'), twinUpdatesPerDeviceDay: z.number().min(0).default(0).describe('Device twin or shadow operations'), twinKB: z.number().positive().default(1),
      connectedMinutesPerDay: z.number().min(0).max(1440).default(1440), percentThroughRules: z.number().min(0).max(100).default(100), actionsPerRule: z.number().min(0).max(100).default(1), awsBasicIngest: z.boolean().default(false),
    },
    run: (a) => {
      const s: IotCost.Inputs = { ...IotCost.DEFAULTS, devices: a.devices, d2c: a.messagesPerDeviceDay, sizeKb: a.messageKB, c2d: a.commandsPerDeviceDay, twin: a.twinUpdatesPerDeviceDay, twinKb: a.twinKB, minutes: a.connectedMinutesPerDay, rules: a.percentThroughRules, actions: a.actionsPerRule, basicIngest: a.awsBasicIngest }
      const c = IotCost.compare(s), b = c.a.best, u = IotCost.usd
      return lines(`AWS IoT Core: ${u(c.w.total)} a month (${u(c.perDeviceAws)} a device)`, `- Connections ${u(c.w.conn)}, messages ${u(c.w.messaging)}, shadows ${u(c.w.shadow)}, rules ${u(c.w.rules)}`, b ? `Azure IoT Hub: ${u(b.monthly)} a month (${u(c.perDeviceAzure)} a device) on ${b.units} × ${b.label}` : 'Azure IoT Hub: no single hub is big enough; split the fleet across hubs', '\n| IoT Hub tier | Units | A month | |', '|---|---|---|---|', ...c.a.rows.map((r) => `| ${r.label} | ${r.units} | ${u(r.monthly)} | ${r.ok ? (r === b ? 'cheapest that fits' : 'fits') : r.why} |`), notes('Advice:', IotCost.advice(s)), `\nUS list prices, checked ${IotCost.LAST_CHECKED}. Storage and processing after the platform are extra.`)
    },
  }),
  tool({
    name: 'choose_iot_protocol',
    slug: 'iot-protocol-selector',
    title: 'IoT radio and network choice',
    description: 'Ranks Wi-Fi, HaLow, Bluetooth LE, Zigbee, Thread, Z-Wave, LoRaWAN, NB-IoT, LTE-M, LTE Cat 1 and Ethernet for a device, from range, power, data and other needs, with the reasons and what to watch for.',
    input: advisorInput(IotProtocol.QUESTIONS),
    run: (a) => { const r = advise(IotProtocol.QUESTIONS, IotProtocol.CANDIDATES, a); return r.startsWith('Error:') ? r : `${r}\n\nChecked ${IotProtocol.LAST_CHECKED}.` },
  }),
  tool({
    name: 'choose_data_integration_pattern',
    slug: 'data-pattern-advisor',
    title: 'Data integration pattern',
    description: 'Ranks ways to move data (scheduled batch, incremental loads, change data capture, streaming, APIs, webhooks, file transfer, federation, data sharing, reverse ETL) for one source, from freshness, change, volume and team needs.',
    input: advisorInput(DataPattern.QUESTIONS),
    run: (a) => advise(DataPattern.QUESTIONS, DataPattern.CANDIDATES, a),
  }),
  tool({
    name: 'build_retention_schedule',
    slug: 'data-retention-planner',
    title: 'Data retention schedule',
    description: 'Builds a UK data retention schedule from a list of datasets, with the legal or usual period and its source, checks periods against legal minimums, and writes the deletion or anonymisation SQL and S3 or Azure lifecycle rules.',
    input: {
      organisation: z.string().default(''), owner: z.string().default(''), database: z.enum(['postgres', 'snowflake', 'sqlserver', 'bigquery']).default('postgres'), graceDays: z.number().int().min(0).max(365).default(30), scotland: z.boolean().default(false),
      datasets: z.array(z.object({ name: z.string().min(1).regex(/^[^\r\n]*$/, 'one line'), category: z.enum(Retention.CATEGORIES.map((c) => c.id) as [string, ...string[]]).describe(Retention.CATEGORIES.map((c) => `${c.id} = ${c.label}`).join('; ')), location: z.string().default('').describe('schema.table, s3://bucket/prefix/ or an Azure blob URL'), dateColumn: z.string().regex(/^\w*$/, 'a column name').default(''), months: z.number().int().min(0).max(1200).default(0).describe('0 uses the usual period'), action: z.enum(['delete', 'anonymise', 'archive', 'review']).default('delete'), personalColumns: z.array(z.string().regex(/^\w+$/, 'a column name')).default([]), reason: z.string().default('') })).min(1).max(100),
      output: z.enum(['schedule', 'sql', 'lifecycle', 'csv', 'checks']).default('schedule'),
    },
    run: (a) => {
      const p: Retention.Plan = { org: a.organisation, owner: a.owner, dialect: a.database, graceDays: a.graceDays, scotland: a.scotland, datasets: a.datasets.map((d) => ({ ...d, personalColumns: d.personalColumns.join(', ') })) }
      const s3 = Retention.s3Lifecycle(p), az = Retention.azureLifecycle(p)
      const body = a.output === 'schedule' ? Retention.markdown(p) : a.output === 'csv' ? Retention.csv(p) : a.output === 'sql' ? Retention.sql(p) : a.output === 'lifecycle' ? ([...s3.map((x) => `S3 bucket ${x.bucket}:\n${x.json}`), ...az.map((x) => `Azure storage account ${x.account}:\n${x.json}`)].join('\n\n') || 'No S3 or Azure blob locations that are deleted or archived automatically.') : null
      return lines(body, ...issueLines(Retention.checks(p)), '\nA starting point for your data protection lead, not legal advice. Check legal holds and test on a copy before anything is deleted.')
    },
  }),
  tool({
    name: 'build_data_quality_rules',
    slug: 'data-quality-rules',
    title: 'Data quality rules',
    description: 'Turns short rules, one line per column, into dbt tests, Great Expectations, Soda checks or SQL, says which important checks are missing, and can test the rules on a small CSV or JSON sample or suggest rules from it.',
    input: {
      table: z.string().regex(/^[A-Za-z_][\w.]*$/, 'a table name, such as sales.orders'), rules: z.string().max(20_000).default('').describe(`One line per column, "column: check, check [warn]". Checks: ${DataQuality.HELP.map(([k, v]) => `${k} = ${v}`).join('; ')}`),
      sample: z.string().max(200_000).default('').describe('Optional CSV or JSON rows; leave out personal data'), database: z.enum(['postgres', 'snowflake', 'bigquery', 'sqlserver']).default('postgres'), output: z.enum(['dbt', 'great-expectations', 'soda', 'sql', 'test-sample', 'suggest']).default('dbt'),
    },
    run: (a) => {
      if (a.output === 'suggest') return a.sample.trim() ? DataQuality.suggest(a.sample) || 'No rules could be suggested from this sample.' : fail('give a sample to suggest rules from')
      const p = DataQuality.parse(a.rules)
      if (p.errors.length) return fail(p.errors.join('; '))
      if (!p.rules.length) return fail('give at least one rule, such as "order_id: not_null, unique"')
      if (a.output === 'test-sample') {
        if (!a.sample.trim()) return fail('give a sample to test')
        const r = DataQuality.run(a.sample, p.rules)
        if (r.errors.length) return fail(r.errors.join('; '))
        return lines(`${r.rows} row(s): ${r.results.filter((x) => x.status === 'pass').length} passed, ${r.results.filter((x) => x.status === 'fail').length} failed, ${r.results.filter((x) => x.status === 'skip').length} skipped`, ...r.results.map((x) => `- ${x.status.toUpperCase()}${x.status === 'fail' && x.severity === 'warn' ? ' (warn only)' : ''}: ${x.column}, ${x.check}${x.failures ? `: ${x.failures} row(s), such as ${x.examples.join(', ')}` : ''}${x.note ? ` (${x.note})` : ''}`), ...issueLines(DataQuality.advice(p, a.database, r.columns)))
      }
      const body = a.output === 'dbt' ? DataQuality.dbt(a.table, p.rules) : a.output === 'great-expectations' ? DataQuality.gx(a.table, p.rules, a.database) : a.output === 'soda' ? DataQuality.soda(a.table, p.rules) : DataQuality.sqlScript(a.table, p.rules, a.database)
      return lines(body, ...issueLines(DataQuality.advice(p, a.database)))
    },
  }),
  tool({
    name: 'estimate_observability_cost',
    slug: 'observability-cost',
    title: 'Observability cost',
    description: 'Estimates the monthly cost of logs, metrics and traces on Datadog, New Relic, Grafana Cloud, Amazon CloudWatch and Azure Monitor from the same volumes, line by line, with ways to send less.',
    input: {
      hosts: z.number().int().min(0), apmHosts: z.number().int().min(0).default(0).describe('Hosts with application tracing'), logsGBPerDay: z.number().min(0), logsIndexedPercent: z.number().min(0).max(100).default(30), averageLogBytes: z.number().min(50).default(600), logRetentionDays: z.number().int().min(1).max(3650).default(30),
      metricSeries: z.number().int().min(0).default(0), tracesPerDay: z.number().min(0).default(0), averageTraceKB: z.number().min(0).default(8), tracesKeptPercent: z.number().min(0).max(100).default(20), fullUsers: z.number().int().min(0).default(1), breakdown: z.boolean().default(false),
    },
    run: (a) => {
      const u: ObsCost.Usage = { hosts: a.hosts, apmHosts: a.apmHosts, logsGbDay: a.logsGBPerDay, indexedPct: a.logsIndexedPercent, avgLogBytes: a.averageLogBytes, logRetentionDays: a.logRetentionDays, series: a.metricSeries, tracesPerDay: a.tracesPerDay, avgTraceKb: a.averageTraceKB, sampledPct: a.tracesKeptPercent, fullUsers: a.fullUsers }
      const q = [...ObsCost.quotes(u)].sort((x, y) => x.total - y.total)
      return lines('| Platform | A month |', '|---|---|', ...q.map((x) => `| ${x.name} | ${ObsCost.usd(x.total)} |`), ...(a.breakdown ? q.map((x) => `\n${x.name}\n${x.lines.map((l) => `- ${l.item}: ${ObsCost.usd(l.cost)} (${l.detail})`).join('\n')}`) : []), notes('What each price assumes:', q.map((x) => `${x.name}: ${x.note}`)), ...issueLines(ObsCost.tips(u)), `\nUS list prices, checked ${ObsCost.LAST_CHECKED}. The platforms differ in what they include, so the cheapest isn’t always the best value.`)
    },
  }),
  tool({
    name: 'compare_day_rate_salary',
    slug: 'day-rate-salary-converter',
    title: 'Day rate and salary',
    description: `Compares a UK contractor day rate through a limited company, an umbrella company and as a sole trader with a permanent salary: take-home pay, tax and the matching salary, for the ${DayRate.TAX_YEAR} tax year. Can also find the day rate that matches a salary.`,
    input: {
      dayRate: z.number().positive().optional(), matchSalary: z.number().positive().optional().describe('Find the day rate worth the same as this permanent salary'), billedDays: z.number().min(1).max(366).default(DayRate.DEFAULTS.days), directorSalary: z.number().min(0).default(DayRate.DEFAULTS.salary), expenses: z.number().min(0).default(DayRate.DEFAULTS.expenses).describe('A year'), companyPension: z.number().min(0).default(0).describe('Paid by the limited company, a year'), profitDrawnPercent: z.number().min(0).max(100).default(100),
      umbrellaFeePerWeek: z.number().min(0).default(DayRate.DEFAULTS.margin), umbrellaPensionPercent: z.number().min(0).max(50).default(0), permanentPensionPercent: z.number().min(0).max(50).default(DayRate.DEFAULTS.permPension).describe('Paid by a permanent employer'), permanentBenefits: z.number().min(0).default(0).describe('Yearly value of other benefits'),
    },
    run: (a) => {
      if (a.dayRate === undefined && a.matchSalary === undefined) return fail('give a dayRate, a matchSalary or both')
      const s: DayRate.Inputs = { rate: a.dayRate ?? 0, days: a.billedDays, salary: a.directorSalary, expenses: a.expenses, erPension: a.companyPension, draw: a.profitDrawnPercent, margin: a.umbrellaFeePerWeek, eePension: a.umbrellaPensionPercent, permPension: a.permanentPensionPercent, benefits: a.permanentBenefits, target: a.matchSalary ?? 0 }
      const g = DayRate.gbp
      return lines(a.dayRate !== undefined && lines(`£${num(a.dayRate, 2)} a day for ${a.billedDays} days: ${g(a.dayRate * a.billedDays)} a year\n`, '| Way of working | Take-home | Pension | Left in company | Tax and NI | Matching salary |', '|---|---|---|---|---|---|', ...DayRate.compare(s).map(({ r, equiv, totalTax }) => `| ${r.label} | ${g(r.takeHome)} | ${g(r.pension)} | ${g(r.retained)} | ${g(totalTax)} | ${g(equiv)} |`), notes('Notes:', DayRate.notes(s))),
        a.matchSalary !== undefined && `\nTo match a ${g(a.matchSalary)} salary: ${g(DayRate.rateFor(a.matchSalary, s, 'limited'))} a day through a limited company, ${g(DayRate.rateFor(a.matchSalary, s, 'umbrella'))} through an umbrella, ${g(DayRate.rateFor(a.matchSalary, s, 'sole'))} as a sole trader`,
        `\nEngland, Wales and Northern Ireland rates for ${DayRate.TAX_YEAR}, checked ${DayRate.LAST_CHECKED}. An estimate, not tax advice; IR35 status depends on the contract and how the work is done.`)
    },
  }),
  tool({
    name: 'classify_ai_act_risk',
    slug: 'eu-ai-act-classifier',
    title: 'EU AI Act classification',
    description: 'Classifies an AI system under the EU AI Act (outside, prohibited, high-risk, transparency duties or minimal risk) from answers about its use, with the reasons, obligations, article numbers and dates, including the 2026 Omnibus changes.',
    input: {
      name: z.string().default(''), purpose: z.string().default(''), role: z.enum(['provider', 'deployer', 'importer', 'distributor']).default('deployer').describe(AiAct.ROLES.map((r) => `${r.key} = ${r.hint}`).join('; ')),
      isAiSystem: z.boolean().default(true), linkToEU: z.boolean().default(true).describe('On the EU market, used in the EU, or its output is'), exclusion: z.enum(['none', 'military', 'research', 'personal']).default('none').describe('Only if used solely for that purpose'),
      prohibited: keyList(AiAct.PROHIBITED, 'Practices it matches'), safetyComponent: z.boolean().default(false).describe('A product, or safety part of one, that needs third-party assessment under the EU laws in Annex I'), highRiskAreas: keyList(AiAct.ANNEX_III, 'Annex III areas it is used in'),
      exceptions: keyList(AiAct.DEROGATION, 'Article 6(3) conditions it meets'), profilesPeople: z.boolean().default(false), transparency: keyList(AiAct.TRANSPARENCY, 'What it does'), generalPurposeModel: z.enum(['no', 'gpai', 'systemic']).default('no').describe('You provide a general-purpose AI model, or one with systemic risk'),
    },
    run: (a) => lines(AiAct.record({ name: a.name, purpose: a.purpose, role: a.role, isAi: a.isAiSystem, eu: a.linkToEU, excluded: a.exclusion, prohibited: a.prohibited, annexI: a.safetyComponent, annexIII: a.highRiskAreas, derogation: a.exceptions, profiling: a.profilesPeople, transparency: a.transparency, gpai: a.generalPurposeModel }).trimEnd(), `\nChecked ${AiAct.LAST_CHECKED}. A first assessment, not legal advice.`),
  }),
  tool({
    name: 'decode_email_bounce',
    slug: 'mail-flow-troubleshooter',
    title: 'Email bounce decoder',
    description: 'Explains an email bounce message (non-delivery report) or a status code such as 5.7.509: what it means, whether it is permanent, who has to fix it and how. Covers Exchange Online, Gmail and the standard codes.',
    input: { bounce: z.string().min(3).max(50_000).describe('The code, or the diagnostic part of the message. Leave out names and addresses') },
    run: (a) => {
      const bare = /^\s*#?([245]\.\d{1,3}\.\d{1,3})\s*$/.exec(a.bounce)
      const codes = bare ? [Ndr.decodeCode(bare[1])] : Ndr.parseNdr(a.bounce).codes
      if (!codes.length) return 'No status code found. Paste the part headed "Diagnostic information for administrators", or a code such as 5.7.1.'
      return codes.slice(0, 5).map((d) => lines(`${d.smtp && d.smtp !== d.status ? `${d.smtp} ` : ''}${d.status}: ${d.specific?.title ?? d.generic}`, `${d.permanent ? 'Permanent: it won’t be retried.' : 'Temporary: the server normally keeps trying.'}`, d.specific ? `Meaning: ${d.specific.meaning}` : `Area: ${d.subject}`, d.specific && `Fix: ${d.specific.fix}`, d.specific && Ndr.WHO_LABEL[d.specific.who])).join('\n\n')
    },
  }),
  tool({
    name: 'build_mcp_config',
    slug: 'mcp-config-builder',
    title: 'MCP client configuration',
    description: 'Writes the configuration that connects MCP servers to Claude Desktop, Claude Code, VS Code or Grok Build (formerly Cursor), with secrets as environment variable references, and says what each server can reach and how risky the mix is. Never put a real token in the input.',
    input: {
      client: z.enum(['claude-desktop', 'claude-code', 'vscode', 'cursor']).describe('cursor = Grok Build'),
      servers: z.array(z.object({ type: z.enum(McpConfig.SERVERS.map((s) => s.key) as [string, ...string[]]), name: z.string().regex(/^[\w -]*$/, 'letters, numbers, spaces and hyphens').default(''), folders: z.string().default('').describe('filesystem: allowed folders, space-separated'), repository: z.string().default('').describe('git: path'), command: z.string().default('').describe('custom-stdio'), args: z.string().default('').describe('custom-stdio, space-separated'), secretVariable: z.string().regex(/^([A-Za-z_]\w*)?$/, 'the variable’s name, not its value').default('').describe('custom-stdio: name of the environment variable'), url: z.string().regex(/^(https?:\/\/[^\s"'`$\\;|&<>]+)?$/, 'a web address').default('').describe('custom-http') })).min(1).max(20),
    },
    run: (a) => {
      const need = a.servers.map((s) => (s.type === 'filesystem' && !s.folders ? 'filesystem needs folders' : s.type === 'git' && !s.repository ? 'git needs a repository' : s.type === 'custom-stdio' && !s.command ? 'custom-stdio needs a command' : s.type === 'custom-http' && !s.url ? 'custom-http needs a url' : '')).filter(Boolean)
      if (need.length) return fail(need.join('; '))
      const picks: McpConfig.Pick[] = a.servers.map((s) => ({ key: s.type, name: s.name, values: { paths: s.folders, repo: s.repository, command: s.command, args: s.args, envName: s.secretVariable, url: s.url } }))
      const c = McpConfig.CLIENTS[a.client], defs = [...new Set(a.servers.map((s) => s.type))].map((k) => McpConfig.SERVERS.find((x) => x.key === k)!)
      const env = [...new Set([...defs.flatMap((d) => d.fields.filter((f) => f.secret && f.env).map((f) => f.env!)), ...a.servers.map((s) => s.secretVariable).filter(Boolean)])]
      return lines(`${c.label}: ${c.file}`, c.note, '', McpConfig.config(picks, a.client).trimEnd(), a.client === 'claude-code' && `\nOr:\n${McpConfig.claudeCommands(picks).trimEnd()}`, env.length > 0 && `\n${a.client === 'claude-desktop' ? 'Replace these placeholders in the file yourself' : 'Set these environment variables yourself'}: ${env.join(', ')}. Don’t give their values to an assistant.`, notes('What each can reach:', defs.map((d) => `${d.label} (${d.risk} risk): ${d.access} ${d.advice}`)), notes('Warnings:', McpConfig.warnings(picks)), `\nChecked ${McpConfig.LAST_CHECKED}.`)
    },
  }),
  // ── Batch 8: planning, policy and document builders ──
  tool({
    name: 'plan_disaster_recovery',
    slug: 'ha-dr-planner',
    title: 'HA and DR planner',
    description: 'Picks the cheapest disaster recovery strategy (backup and restore, pilot light, warm standby or active/active) that meets each workload’s recovery time and data loss targets, with AWS and Azure building blocks and how to test it. Can also work out the availability of a chain of components.',
    input: {
      workloads: z.array(z.object({ name: z.string().min(1), rto: z.string().describe('Longest acceptable outage, for example 15m, 4h or 2d'), rpo: z.string().describe('Most data you can lose, for example 0, 15m or 1d') })).max(50).default([]),
      components: z.array(z.object({ name: z.string().min(1), sla: z.number().min(0).max(100).describe('Availability in %'), instances: z.number().int().min(1).max(20).default(1).describe('Independent copies in parallel') })).max(30).default([]).describe('Everything a request passes through, in series'),
    },
    run: (a) => {
      if (!a.workloads.length && !a.components.length) return fail('give workloads, components or both')
      const ws = a.workloads.map((w) => ({ name: w.name, rto: HaDr.parseDuration(w.rto), rpo: HaDr.parseDuration(w.rpo) }))
      const bad = ws.find((w) => w.rto === null || w.rpo === null)
      if (bad) return fail(`"${bad.name}": write times like 15m, 4h or 2d`)
      const total = HaDr.composite(a.components), d = HaDr.downtime(total)
      return lines(...(ws as HaDr.Workload[]).map((w) => { const s = HaDr.pickStrategy(w), why = HaDr.whyNotCheaper(w); return lines(`${w.name} (RTO ${HaDr.fmtMinutes(w.rto)}, RPO ${HaDr.fmtMinutes(w.rpo)}): ${s.name}, relative cost ${s.cost} of 4`, `  ${s.what}`, why && `  ${why}`, `  AWS: ${s.aws}`, `  Azure: ${s.azure}`, `  Test: ${s.test}`, '') }),
        a.components.length > 0 && lines(`Chain of ${a.components.length}: ${n(total * 100, 4)}% available (${HaDr.nines(total)} nines), about ${HaDr.fmtMinutes(d.year)} down a year, ${HaDr.fmtMinutes(d.month)} a month.`, 'This assumes failures are independent, which shared regions, networks and deployments often break.'))
    },
  }),
  tool({
    name: 'plan_wifi',
    slug: 'wifi-planner',
    title: 'Wi-Fi planner',
    description: 'Estimates how many Wi-Fi access points a building needs (from coverage, capacity and client numbers) and gives each a 2.4, 5 and 6 GHz channel for the UK, EU or US. A planning estimate, not a survey.',
    input: {
      region: z.enum(['uk', 'eu', 'us']).default('uk'), gen: z.enum(['wifi6', 'wifi6e', 'wifi7']).default('wifi6e'),
      env: z.enum(Object.keys(Wifi.ENV) as [Wifi.Env, ...Wifi.Env[]]).default('open').describe(Object.entries(Wifi.ENV).map(([k, v]) => `${k} = ${v.label}`).join('; ')),
      floors: z.number().int().min(1).max(50), areaPerFloor: z.number().min(1).max(100_000).describe('m²'), users: z.number().int().min(1).max(100_000),
      devicesPerUser: z.number().min(0.1).max(10).default(2), concurrency: z.number().min(1).max(100).default(60).describe('% of devices active at once'), mbpsPerDevice: z.number().min(0.1).max(1000).default(4), clientsPerRadio: z.number().int().min(1).max(200).default(40),
      coverageM2: z.number().min(0).default(0).describe('m² per access point; 0 uses the building type’s figure'),
      band24: z.boolean().default(true), band5: z.boolean().default(true), band6: z.boolean().optional().describe('On by default, except for Wi-Fi 6'), width5: z.union([z.literal(20), z.literal(40), z.literal(80), z.literal(160)]).default(40), width6: z.union([z.literal(20), z.literal(40), z.literal(80), z.literal(160), z.literal(320)]).default(80), dfs: z.boolean().default(true), share6: z.number().min(0).max(100).default(40).describe('% of clients that support 6 GHz'),
    },
    run: (a) => {
      const s: Wifi.Spec = { ...a, band6: a.band6 ?? a.gen !== 'wifi6' }
      const z1 = Wifi.sizing(s)
      if (z1.total > 500) return fail(`this needs about ${n(z1.total)} access points; plan one building, or part of it, at a time (500 at most)`)
      const p = Wifi.channelPlan(s, z1.perFloor), found = Wifi.checks(s, p, z1)
      const blocked = found.filter((f) => f.level === 'error')
      if (blocked.length) return fail(blocked.map((f) => f.msg).join(' '))
      return lines(Wifi.toMarkdown(s, z1, p), ...issueLines(found))
    },
  }),
  tool({
    name: 'compare_teams_policies',
    slug: 'teams-policy-comparer',
    title: 'Teams policy comparison',
    description: 'Compares Microsoft Teams meeting, messaging or calling policies from the output of Get-CsTeamsMeetingPolicy (and its messaging and calling equivalents), flags risky settings, and can write the PowerShell that makes one policy match another.',
    input: {
      policies: z.string().min(1).max(200_000).describe('Output of Get-CsTeams…Policy | Format-List, or piped to ConvertTo-Json'),
      type: z.enum(['auto', 'meeting', 'messaging', 'calling']).default('auto'), differencesOnly: z.boolean().default(true),
      reference: z.string().default('').describe('Name of the policy to copy from'), target: z.string().default('').describe('Name of the policy to change to match it'),
    },
    run: (a) => {
      const ps = TeamsPol.parse(a.policies)
      if (!ps.length) return fail('no policies found; paste the output of Get-CsTeamsMeetingPolicy | Format-List')
      const type = a.type === 'auto' ? TeamsPol.detectType(ps) : a.type
      const known = new Set(TEAMS_SETTINGS[type].map((x) => x.name))
      if (!ps.some((p) => Object.keys(p.values).some((k) => known.has(k)))) return fail(`none of these settings belong to a Teams ${a.type === 'auto' ? 'meeting, messaging or calling' : type} policy`)
      const at = (name: string) => ps.findIndex((p) => TeamsPol.shortName(p.identity).toLowerCase() === TeamsPol.shortName(name.trim()).toLowerCase())
      const names = ps.map((p) => TeamsPol.shortName(p.identity)).join(', ')
      if (Boolean(a.reference) !== Boolean(a.target)) return fail('give both reference and target for a script')
      if (a.reference && (at(a.reference) < 0 || at(a.target) < 0)) return fail(`policy not found; the policies here are: ${names}`)
      if (a.reference && at(a.reference) === at(a.target)) return fail('reference and target are the same policy')
      return lines(TeamsPol.toMarkdown(ps, type, a.differencesOnly).trimEnd(), a.reference ? `\n${TeamsPol.alignScript(ps, type, at(a.reference), at(a.target)).trimEnd()}` : null)
    },
  }),
  tool({
    name: 'build_intune_compliance',
    slug: 'intune-compliance-baseline',
    title: 'Intune compliance policies',
    description: 'Writes Microsoft Intune device compliance policies for Windows, macOS, iOS and Android at a basic, standard or strict level, as PowerShell for Microsoft Graph, JSON or a readable summary. Nothing is sent to your tenant.',
    input: {
      level: z.enum(['basic', 'standard', 'strict']).default('standard').describe(Object.entries(IntuneComp.LEVELS).map(([k, v]) => `${k}: ${v.help}`).join(' ')),
      platforms: z.array(z.enum(['windows', 'macos', 'ios', 'android'])).min(1).default(['windows', 'macos', 'ios', 'android']),
      minimumWindows: z.string().default(IntuneComp.DEFAULTS.winOs), minimumMacos: z.string().default(IntuneComp.DEFAULTS.macOs), minimumIos: z.string().default(IntuneComp.DEFAULTS.iosOs), minimumAndroid: z.string().default(IntuneComp.DEFAULTS.androidOs),
      graceHours: z.number().int().min(0).max(8760).default(24), defenderForEndpoint: z.boolean().default(false).describe('Use the Defender risk score; needs the Intune connection (standard and strict)'), prefix: z.string().max(40).default('CP'), format: z.enum(['powershell', 'json', 'summary']).default('powershell'),
    },
    run: (a) => {
      const on = (p: IntuneComp.Platform) => a.platforms.includes(p)
      const s: IntuneComp.Spec = { level: a.level, windows: on('windows'), macos: on('macos'), ios: on('ios'), android: on('android'), winOs: a.minimumWindows, macOs: a.minimumMacos, iosOs: a.minimumIos, androidOs: a.minimumAndroid, graceHours: a.graceHours, mde: a.defenderForEndpoint, prefix: a.prefix }
      const e = IntuneComp.validate(s)
      if (e.length) return fail(e.join(' '))
      return lines((a.format === 'json' ? IntuneComp.toJson(s) : a.format === 'summary' ? IntuneComp.toMarkdown(s) : IntuneComp.toPowerShell(s)).trimEnd(), a.format === 'json' ? '\nPost each one to /beta/deviceManagement/deviceCompliancePolicies: v1.0 refuses some of the Windows and macOS settings.' : null, '\nAssign to a pilot group first. Devices that fail are only blocked if a Conditional Access policy requires a compliant device.')
    },
  }),
  tool({
    name: 'build_m365_governance',
    slug: 'm365-governance-generator',
    title: 'Microsoft 365 governance',
    description: 'Writes a governance policy for Teams, Microsoft 365 groups and SharePoint (who can create them, naming, guests, sharing, expiry) and the PowerShell that applies it.',
    input: {
      org: z.string().min(1), tenant: z.string().min(1).describe('The part before .onmicrosoft.com'),
      prefix: z.string().default('').describe(`Group name prefix; can use ${M365Gov.ATTRIBUTES.map((x) => `[${x}]`).join(', ')}`), suffix: z.string().default(''), blockedWords: z.string().default('').describe('Comma separated'),
      creation: z.enum(['everyone', 'group']).default('group'), creatorsGroup: z.string().default('').describe('Security group allowed to create groups, when creation is group'),
      guests: z.enum(['allow', 'existing', 'none']).default('allow'), guestOwners: z.boolean().default(false), expiryDays: z.number().int().min(0).default(365).describe('0 = never'), expiryContact: z.string().default('').describe('Email for groups with no owner; needed when groups expire'), minOwners: z.number().int().min(1).default(2), labels: z.boolean().default(true).describe('Use sensitivity labels on groups'), guidelinesUrl: z.string().default(''),
      sharing: z.enum(Object.keys(M365Gov.SHARING_LABELS) as [M365Gov.Sharing, ...M365Gov.Sharing[]]).default('ExternalUserSharingOnly').describe(Object.entries(M365Gov.SHARING_LABELS).map(([k, v]) => `${k} = ${v}`).join('; ')), defaultLink: z.enum(['Direct', 'Internal']).default('Direct'), guestExpiryDays: z.number().int().min(0).default(90),
      output: z.enum(['both', 'policy', 'powershell']).default('both'),
    },
    run: ({ output, ...s }) => {
      const e = M365Gov.validate(s)
      if (s.expiryDays > 0 && !s.expiryContact.trim()) e.push('Give an expiryContact, or set expiryDays to 0.')
      if (e.length) return fail(e.join(' '))
      return lines(output !== 'powershell' && M365Gov.toMarkdown(s).trimEnd(), output === 'both' && '\n---\n', output !== 'policy' && M365Gov.toPowerShell(s).trimEnd())
    },
  }),
  tool({
    name: 'build_nfrs',
    slug: 'nfr-builder',
    title: 'Non-functional requirements',
    description: 'Writes measurable non-functional requirements with IDs, how each is measured and its acceptance test. Or checks requirements you already have for words that can’t be tested, such as "fast" or "user-friendly".',
    input: {
      system: z.string().default('').describe('Name of the system'),
      attributes: z.array(z.enum(Nfr.ATTRS.map((x) => x.id) as [string, ...string[]])).default(['availability', 'performance', 'recoverability', 'security', 'observability']),
      values: z.record(z.string(), z.record(z.string(), z.string())).default({}).describe(`Your figures, by attribute, for example {"availability":{"pct":"99.95"}}. Fields and defaults: ${Nfr.ATTRS.map((x) => `${x.id}: ${x.fields.map((f) => `${f.key} (${f.def})`).join(', ')}`).join('; ')}`),
      check: z.array(z.string()).max(200).default([]).describe('Existing requirements to check instead'),
      format: z.enum(['markdown', 'csv']).default('markdown'),
    },
    run: (a) => {
      if (a.check.length) return a.check.map((r) => { const m = Nfr.VAGUE.exec(r); return m ? `VAGUE ("${m[0]}"): ${r}\n  Say how much, under what conditions, and how you will measure it.` : /\d/.test(r) ? `OK: ${r}` : `NO NUMBER: ${r}\n  Add a target that can be measured.` }).join('\n')
      for (const [id, v] of Object.entries(a.values)) {
        const at = Nfr.ATTRS.find((x) => x.id === id)
        if (!at) return fail(`no attribute "${id}"; use ${Nfr.ATTRS.map((x) => x.id).join(', ')}`)
        const odd = Object.keys(v).find((k) => !at.fields.some((f) => f.key === k))
        if (odd) return fail(`${id} has no field "${odd}"; use ${at.fields.map((f) => f.key).join(', ')}`)
      }
      const ids = new Set([...a.attributes, ...Object.keys(a.values)])
      const s: Nfr.State = { system: a.system, sel: Object.fromEntries(Nfr.ATTRS.map((x) => [x.id, { on: ids.has(x.id), values: a.values[x.id] ?? {} }])) }
      return lines(a.format === 'csv' ? Nfr.toCsv(s) : Nfr.markdown(s), a.format === 'markdown' ? '\nFigures you didn’t give are examples: agree each one with the business owner.' : null)
    },
  }),
  tool({
    name: 'build_high_level_design',
    slug: 'hld-generator',
    title: 'High-level design document',
    description: 'Writes a high-level design document in Markdown from what you know, with a TODO wherever something is missing, and says how complete it is.',
    input: {
      name: z.string().min(1).describe('Solution name'), owner: z.string().default(''), version: z.string().default('0.1'), status: z.enum(['Draft', 'For review', 'Approved']).default('Draft'),
      ...Object.fromEntries(Hld.FIELDS.map((f) => [f.key, z.string().max(10_000).default('').describe(`${f.label}. ${f.hint}`)])) as Record<Exclude<keyof Hld.Hld, 'name' | 'owner' | 'version' | 'status'>, z.ZodDefault<z.ZodString>>,
    },
    run: (a) => Hld.markdown(a as Hld.Hld),
  }),
  tool({
    name: 'screen_dpia',
    slug: 'dpia-screening',
    title: 'DPIA screening',
    description: 'Says whether a project needs a data protection impact assessment under UK GDPR, from the Article 35 cases, the ICO’s list and the EDPB criteria, and writes the screening record. Not legal advice.',
    input: {
      project: z.string().min(1), screenedBy: z.string().default(''),
      applies: z.array(z.enum(Dpia.CRITERIA.map((c) => c.id) as [string, ...string[]])).describe(`Every criterion that applies; empty if none do. ${Dpia.CRITERIA.map((c) => `${c.id} = ${c.q}`).join('; ')}`),
    },
    run: (a) => Dpia.record(a.project, a.screenedBy, a.applies),
  }),
  tool({
    name: 'joiner_mover_leaver_checklist',
    slug: 'jml-access-checklist',
    title: 'Joiner, mover, leaver checklist',
    description: 'Writes an access checklist for someone joining, moving or leaving, with an owner and timing for each step, and optionally the Microsoft Graph and Exchange Online PowerShell. Use a placeholder address if you’d rather not share a real one.',
    input: {
      stage: z.enum(['joiner', 'mover', 'leaver']), user: z.string().default('user@contoso.com').describe('Sign-in address'), manager: z.string().default('manager@contoso.com'),
      role: z.enum(['standard', 'manager', 'admin', 'contractor']).default('standard'), immediate: z.boolean().default(false).describe('Leaver: urgent, so access stops straight away'),
      systems: keyList(Jml.SYSTEMS, 'Systems they use').default(['m365']), laptop: z.boolean().default(true), phone: z.boolean().default(false),
      licenceSku: z.string().regex(/^[\w-]*$/).default('').describe('Joiner: for example SPE_E3'), groups: textList('Groups to add (joiner and mover)'), oldGroups: textList('Groups to remove (mover)'), powershell: z.boolean().default(false),
    },
    run: (a) => {
      const i: Jml.Inputs = { stage: a.stage, upn: a.user, manager: a.manager, role: a.role, immediate: a.immediate, systems: a.systems, laptop: a.laptop, phone: a.phone, licenceSku: a.licenceSku, groups: a.groups.join('\n'), oldGroups: a.oldGroups.join('\n') }
      return lines(Jml.markdown(i), a.powershell ? `\nRead it before you run it: it changes the account.\n\n${Jml.powershell(i)}` : null)
    },
  }),
  tool({
    name: 'plan_purview_labels',
    slug: 'purview-label-planner',
    title: 'Purview label plan',
    description: 'Checks a plan for Microsoft Purview sensitivity and retention labels, and writes it up as tables and as Security & Compliance PowerShell.',
    input: {
      org: z.string().min(1),
      sensitivity: z.array(z.object({ name: z.string(), group: z.string().default('').describe('Name of the label this one sits under'), tooltip: z.string().default(''), encrypt: z.boolean().default(false), openableBy: z.string().default('').describe('Who can open it, when encrypted; "User-defined" lets the author choose'), footer: z.string().default(''), watermark: z.string().default('') })).max(50).default([]),
      retention: z.array(z.object({ name: z.string(), years: z.number(), then: z.enum(['delete', 'review', 'keep']).default('review'), from: z.enum(['created', 'modified', 'labelled']).default('created'), record: z.boolean().default(false) })).max(100).default([]),
      powershell: z.boolean().default(true),
    },
    run: (a) => {
      if (!a.sensitivity.length && !a.retention.length) return fail('give at least one sensitivity or retention label')
      const p: Purview.Plan = { org: a.org, sens: a.sensitivity.map((s) => ({ name: s.name, parent: s.group, tooltip: s.tooltip, encrypt: s.encrypt, footer: s.footer, watermark: s.watermark, audience: s.openableBy })), ret: a.retention.map((r) => ({ name: r.name, years: r.years, action: r.then, trigger: r.from, record: r.record })) }
      const found = Purview.check(p), stop = found.some((f) => f.level === 'error')
      return lines(Purview.table(p), ...issueLines(found), a.powershell ? (stop ? '\nNo PowerShell was written: fix the errors first.' : `\n${Purview.powershell(p)}`) : null)
    },
  }),
  tool({
    name: 'build_agent_instructions',
    slug: 'agent-instructions-builder',
    title: 'AI coding agent instructions',
    description: 'Writes an instruction file for AI coding agents from facts about a repository: CLAUDE.md, AGENTS.md, GitHub Copilot instructions or a Grok Build (formerly Cursor) rule. Warns about secrets, vague rules and missing test commands. Returns the text and doesn’t write any file.',
    input: {
      target: z.enum(Object.keys(AgentDocs.TARGETS) as [AgentDocs.Target, ...AgentDocs.Target[]]).default('agents').describe(Object.entries(AgentDocs.TARGETS).map(([k, v]) => `${k} = ${v.label}`).join('; ')),
      ...optionsFrom(AgentDocs.BLANK, {}, { structure: '"path: purpose", one per line', install: 'Command', dev: 'Command', build: 'Command', test: 'Command', lint: 'Command', typecheck: 'Command', format: 'Command', conventions: 'One per line', dos: 'One per line', donts: 'One per line', docs: '"path: what it covers", one per line' }),
    },
    run: ({ target, ...a }) => {
      const s = merged(AgentDocs.BLANK, a), t = AgentDocs.TARGETS[target]
      if (!Object.values(s).some((v) => v.trim())) return fail('give at least a name, summary or some commands')
      return lines(`File: ${t.path}`, t.note, '', AgentDocs.render(s, target).trimEnd(), '', ...issueLines(AgentDocs.checks(s)))
    },
  }),
  tool({
    name: 'build_ai_use_policy',
    slug: 'ai-acceptable-use-policy',
    title: 'AI acceptable use policy',
    description: 'Writes an AI acceptable use policy for staff, with approved tools, the data each may hold, human review, disclosure and banned uses, plus a one-page summary. UK wording. A draft for HR and legal to review.',
    input: {
      org: z.string().min(1), owner: z.string().default(''), contact: z.string().default('').describe('Where to report problems'), effective: isoDay, reviewMonths: z.number().int().min(1).max(60).default(12),
      tools: z.array(z.object({ name: z.string().min(1), status: z.enum(['approved', 'limited', 'prohibited']).default('approved'), maxData: z.enum(AiUse.CLASSES.map((c) => c.key) as [AiUse.Cls, ...AiUse.Cls[]]).default('internal').describe('Most sensitive data allowed'), personal: z.boolean().default(false).describe('Personal data allowed'), notes: z.string().default('') })).max(50).default([]),
      review: keyList(AiUse.REVIEW, 'Needs human review').default(AiUse.EMPTY.review), disclose: keyList(AiUse.DISCLOSE, 'Must be disclosed').default(AiUse.EMPTY.disclose), prohibited: keyList(AiUse.PROHIBITED, 'Banned uses').default(AiUse.EMPTY.prohibited),
      agents: z.enum(['none', 'approved', 'review']).default('approved').describe('AI agents that act on systems: none = banned, approved = only ones IT approves, review = staff may build them'), training: z.enum(['none', 'once', 'annual']).default('annual'), exceptions: z.string().default(''), extra: z.string().default(''),
      output: z.enum(['policy', 'summary', 'register']).default('policy'),
    },
    run: ({ output, ...s }) => lines((output === 'summary' ? AiUse.summary(s) : output === 'register' ? AiUse.register(s) : AiUse.policy(s)).trimEnd(), ...(output === 'register' ? [] : ['', ...issueLines(AiUse.checks(s)), `Checked ${AiUse.LAST_CHECKED}.`])),
  }),
  tool({
    name: 'build_data_product_canvas',
    slug: 'data-product-canvas',
    title: 'Data product canvas',
    description: `Writes a data product canvas (purpose, consumers, inputs, outputs, quality, access, cost) in Markdown or as an Open Data Product Standard ${DataProduct.ODPS_VERSION} YAML file, and lists what is missing.`,
    input: {
      name: z.string().min(1),
      ...optionsFrom(Object.fromEntries(Object.entries(DataProduct.EMPTY).filter(([k]) => k !== 'name')), { status: DataProduct.STATUSES, kind: Object.keys(DataProduct.KINDS), classification: DataProduct.CLASSES }, { inputs: '"name: where it comes from", one per line', outputs: `"name: type: location", one per line. Types: ${DataProduct.PORT_TYPES.join(', ')}`, consumers: 'One per line', useCases: 'One per line', entities: 'One per line', quality: 'One rule per line', metrics: 'One per line', costMonthly: '£ a month', review: 'YYYY-MM-DD', availability: '%' }),
      format: z.enum(['canvas', 'odps']).default('canvas'),
    },
    run: ({ format, ...a }) => {
      const s = merged(DataProduct.EMPTY, a), c = DataProduct.completeness(s)
      return lines((format === 'odps' ? DataProduct.odps(s) : DataProduct.markdown(s)).trimEnd(), '', `${c.pct}% complete.${c.missing.length ? ` Missing: ${c.missing.join(', ')}.` : ''}`, format === 'odps' ? 'Replace the placeholder id with your own UUID.' : null, ...issueLines(DataProduct.checks(s)))
    },
  }),
  tool({
    name: 'build_kb_article',
    slug: 'kb-article-builder',
    title: 'Knowledge base article',
    description: 'Writes a support knowledge base article (symptoms, cause, steps, workaround, how to check it worked) in Markdown, HTML or plain text, and checks its reading level and jargon.',
    input: {
      title: z.string().min(1), audience: z.enum(['user', 'it']).default('user'), service: z.string().default(''), steps: textList('Fix steps, in order'), symptoms: textList('What the person sees'), errors: textList('Exact error messages'), environment: textList('Where it happens'), cause: z.string().default(''), workaround: z.string().default(''), verify: z.string().default('').describe('How to check it worked'), keywords: z.string().default('').describe('Words people search for, comma separated'), related: textList('"Title: link"'), owner: z.string().default(''), reviewMonths: z.number().int().min(1).max(60).default(12), format: z.enum(['markdown', 'html', 'plain']).default('markdown'),
    },
    run: ({ format, ...a }) => {
      const k: Kb.Article = { ...a, steps: a.steps.join('\n'), symptoms: a.symptoms.join('\n'), errors: a.errors.join('\n'), environment: a.environment.join('\n'), related: a.related.join('\n') }
      return lines((format === 'html' ? Kb.html(k) : format === 'plain' ? Kb.plain(k) : Kb.markdown(k)).trimEnd(), '', ...issueLines(Kb.checks(k)))
    },
  }),
  tool({
    name: 'check_psti_readiness',
    slug: 'psti-readiness',
    title: 'UK PSTI readiness',
    description: 'Checks a consumer connected product against the UK’s PSTI security requirements (passwords, reporting security issues, update period, statement of compliance) and lists the gaps. Can also draft the statement of compliance, the disclosure policy or a security.txt. Not legal advice.',
    input: {
      product: z.string().min(1), type: z.enum(Psti.PRODUCT_TYPES.map((x) => x.key) as [string, ...string[]]).default('smart').describe(Psti.PRODUCT_TYPES.map((x) => `${x.key} = ${x.label}`).join('; ')), role: z.enum(['manufacturer', 'importer', 'distributor']).default('manufacturer'),
      answers: z.record(z.string(), z.enum(['yes', 'partly', 'no', 'na'])).default({}).describe(`Answers by id. ${Psti.PSTI.flatMap((g) => g.items).map((x) => `${x.id} = ${x.text}`).join('; ')}`),
      brand: z.string().default(''), model: z.string().default(''), batch: z.string().default(''), manufacturer: z.string().default(''), address: z.string().default(''), representative: z.string().default(''), contact: z.string().default('').describe('Where to report security issues'), acknowledgeDays: z.number().int().min(1).default(5), updateDays: z.number().int().min(1).default(30), supportEnd: isoDay.describe('Security updates until'), signatory: z.string().default(''), signatoryRole: z.string().default(''), place: z.string().default(''), standard: z.enum(['none', 'etsi', 'iso29147']).default('none').describe('Standard you rely on'), soldInEu: z.boolean().default(false),
      output: z.enum(['gaps', 'statement', 'disclosure', 'securityTxt']).default('gaps'),
    },
    run: (a) => {
      const ids = new Set([...Psti.PSTI, ...Psti.ETSI].flatMap((g) => g.items.map((x) => x.id)))
      const odd = Object.keys(a.answers).find((k) => !ids.has(k))
      if (odd) return fail(`no question "${odd}"`)
      const s: Psti.Spec = { ...Psti.EMPTY, product: a.product, type: a.type, role: a.role, answers: a.answers, brand: a.brand, model: a.model, batch: a.batch, manufacturer: a.manufacturer, address: a.address, rep: a.representative, contact: a.contact, ackDays: a.acknowledgeDays, updateDays: a.updateDays, supportEnd: a.supportEnd, signatory: a.signatory, role2: a.signatoryRole, place: a.place, std: a.standard, euToo: a.soldInEu }
      const type = Psti.PRODUCT_TYPES.find((x) => x.key === a.type)!
      if (a.output === 'securityTxt' && !a.contact) return fail('a security.txt needs a contact')
      return lines(type.scope === 'out' && `Out of scope: ${type.label}. ${type.why}\n`, (a.output === 'statement' ? Psti.statement(s) : a.output === 'disclosure' ? Psti.disclosure(s) : a.output === 'securityTxt' ? Psti.securityTxt(s) : Psti.gapReport(s)).trimEnd(), a.output === 'securityTxt' ? null : notes('Warnings:', Psti.warnings(s)), a.output === 'securityTxt' ? null : `\nNot legal advice. Checked ${Psti.LAST_CHECKED}.`)
    },
  }),
  tool({
    name: 'build_golden_signals',
    slug: 'golden-signals-dashboard',
    title: 'Golden signals monitoring',
    description: 'Writes PromQL, Prometheus alert rules (with error budget burn rates) or a Grafana dashboard for the four golden signals: latency, traffic, errors and saturation.',
    input: {
      service: z.string().min(1), source: z.enum(['otel', 'classic', 'nginx']).default('otel').describe(Object.entries(Golden.SOURCES).map(([k, v]) => `${k} = ${v.name}`).join('; ')),
      label: z.string().regex(/^[A-Za-z_]\w*$/, 'a Prometheus label name').optional().describe('Label that picks the service; defaults to service_name, job or ingress'), value: z.string().default('').describe('Its value; defaults to the service name'),
      namespace: z.string().regex(/^[a-z0-9-]*$/).default('default'), window: z.string().regex(/^\d+[smh]$/, 'for example 5m').default('5m'), scrape: z.number().int().min(1).max(3600).default(30).describe('Scrape interval, seconds'), saturation: z.enum(['k8s', 'node', 'none']).default('k8s'), latencyMs: z.number().min(1).default(500), errorPct: z.number().min(0.01).max(100).default(1), slo: z.number().min(50).max(99.999).default(99.9), output: z.enum(['promql', 'alerts', 'dashboard']).default('alerts'),
    },
    run: (a) => {
      const s: Golden.Spec = { service: a.service, source: a.source, label: a.label ?? { otel: 'service_name', classic: 'job', nginx: 'ingress' }[a.source], value: a.value || a.service, namespace: a.namespace, window: a.window, scrape: a.scrape, sat: a.saturation, latencyMs: a.latencyMs, errorPct: a.errorPct, slo: a.slo }
      if (a.output === 'dashboard') return Golden.dashboard(s).trimEnd()
      return lines((a.output === 'promql' ? Golden.promql(s) : Golden.alerts(s)).trimEnd(), '', ...issueLines(Golden.checks(s)).map((l) => `# ${l}`))
    },
  }),
  tool({
    name: 'build_ai_vendor_questionnaire',
    slug: 'ai-vendor-questionnaire',
    title: 'AI supplier questionnaire',
    description: 'Writes the questions to ask an AI supplier, chosen by risk tier from the data it sees, what its output is used for and whether it can act, with what a good answer and a red flag look like.',
    input: { vendor: z.string().min(1), product: z.string().default(''), kind: z.enum(AiVendor.KINDS.map((k) => k.key) as [AiVendor.Profile['kind'], ...AiVendor.Profile['kind'][]]).default('feature').describe(AiVendor.KINDS.map((k) => `${k.key} = ${k.label}`).join('; ')), data: z.enum(['none', 'internal', 'confidential', 'personal', 'special']).default('internal'), output: z.enum(['internal', 'customer', 'decisions']).default('internal').describe('Used internally, shown to customers, or for decisions about people'), actions: z.boolean().default(false).describe('It can act in your systems'), euUsers: z.boolean().default(false), format: z.enum(['markdown', 'csv']).default('markdown') },
    run: ({ format, ...p }) => { return format === 'csv' ? AiVendor.toCsv(p) : lines(AiVendor.toMarkdown(p).trimEnd(), '\n---\n\n## For your eyes: how to judge the answers', ...AiVendor.build(p).map((q, i) => `\n${i + 1}. Good: ${q.good}\n   Red flag: ${q.red}`)) },
  }),
  tool({
    name: 'build_supplier_security_questionnaire',
    slug: 'vendor-security-questionnaire',
    title: 'Supplier security questionnaire',
    description: 'Writes a security questionnaire sized to a supplier’s risk (data, access, criticality), with each question mapped to ISO 27001:2022 and, where it applies, Cyber Essentials (mapping in the CSV).',
    input: { supplier: z.string().min(1), service: z.enum(['saas', 'managed', 'software', 'hardware', 'professional']).default('saas'), data: z.enum(['none', 'internal', 'personal', 'special', 'payment']).default('internal'), access: z.enum(['none', 'remote', 'admin', 'onsite']).default('none').describe('Access to your network or sites'), critical: z.enum(['low', 'medium', 'high']).default('medium'), volume: z.enum(['small', 'large']).default('small').describe('Number of records or people'), format: z.enum(['markdown', 'csv']).default('markdown') },
    run: ({ format, ...p }) => format === 'csv' ? VendorSaq.toCsv(p) : lines(VendorSaq.toMarkdown(p).trimEnd(), `\nFor your records: ${VendorSaq.TIER_TEXT[VendorSaq.tier(p).tier]}`),
  }),
]

/** A tool's page on the site (README links). */
export const pageUrl = (slug: string) => `${SITE}/apps/${slug}`

/**
 * The link that ends every MCP result, so the agent (and the person) can open the full tool. Tagged so analytics
 * can count visits that came from an AI assistant: fixed values and the tool's slug only, never the input or
 * anything about the user. The site's canonical tags ignore the query, so search engines see one URL.
 */
export const resultUrl = (slug: string) => `${pageUrl(slug)}?utm_source=mcp&utm_medium=ai-assistant&utm_campaign=${encodeURIComponent(slug)}`

/** Tool slugs on the site that have at least one MCP tool. */
export const MCP_SLUGS = new Set(MCP_TOOLS.map((t) => t.slug))
