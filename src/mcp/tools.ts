/**
 * Techies Help tools for AI agents (competitive improvements §5). One registry, used by:
 * - packages/mcp: the local MCP server (`npx @techieshelp/mcp`), which runs on the user's machine over stdio;
 * - the site: the /mcp page, and the "Use this from your AI assistant" line on each tool page.
 *
 * Every tool calls the same pure logic as the web tool (src/apps/*.logic.ts), so results match the site.
 * Rules: deterministic, no network calls, no storage, text in and text out. Each result ends with a link
 * to the tool page. New tools: add an entry here, or list the tool in ./coverage.ts with a reason.
 */
import { z } from 'zod'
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

export const SITE = 'https://techieshelp.com'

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

function tool<S extends z.ZodRawShape>(t: { name: string; slug: string; title: string; description: string; input: S; run: (a: z.infer<z.ZodObject<S>>) => string | Promise<string> }): McpTool {
  return t as unknown as McpTool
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
      return lines(`Usable: ${n(r.usableTB)} TB (${n(r.usableTiB)} TiB), ${n(r.efficiency * 100, 0)}% efficient`, `Survives: ${r.tolerance}`, `Relative read ${n(r.read, 1)}×, write ${n(r.write, 1)}× one drive`)
    },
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
      return lines(`Expression: ${s.expr}`, `Meaning: ${Cron.describe(s)}`, 'Next runs (UTC):', ...Cron.nextRuns(s, new Date(), count).map((d) => `- ${d.toISOString().replace('T', ' ').slice(0, 16)}`), `systemd: OnCalendar=${sd.onCalendar}${sd.caveat ? ` (${sd.caveat})` : ''}`)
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
]

/** The link that ends every result, so the agent (and the person) can open the full tool. */
export const pageUrl = (slug: string) => `${SITE}/apps/${slug}`

/** Tool slugs on the site that have at least one MCP tool. */
export const MCP_SLUGS = new Set(MCP_TOOLS.map((t) => t.slug))
