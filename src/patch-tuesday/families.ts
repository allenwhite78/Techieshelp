import type { FamilyId } from './types'

/**
 * Curated product → family table. Product names come from the CVRF ProductTree. First match wins.
 * A product that matches nothing lands in "Other" and the pipeline opens a GitHub issue so this table
 * gets updated. Keep the regexes anchored and specific: a wrong family means a wrong install playbook.
 */

export const FAMILY_LABELS: Record<FamilyId, string> = {
  'windows-11': 'Windows 11',
  'windows-server': 'Windows Server',
  'windows-10': 'Windows 10',
  office: 'Microsoft 365 Apps and Office',
  exchange: 'Exchange Server',
  sharepoint: 'SharePoint Server',
  'sql-server': 'SQL Server',
  'dotnet-dev': '.NET, Visual Studio and developer tools',
  'store-apps': 'Windows apps from the Microsoft Store',
  defender: 'Microsoft Defender',
  cloud: 'Azure and cloud services',
  edge: 'Microsoft Edge (Chromium-based)',
  other: 'Other',
}

/** Display order on the page. */
export const FAMILY_ORDER: FamilyId[] = ['windows-11', 'windows-server', 'windows-10', 'exchange', 'sharepoint', 'sql-server', 'office', 'dotnet-dev', 'defender', 'store-apps', 'edge', 'cloud', 'other']

type Rule = { family: FamilyId; re: RegExp; version?: (name: string, m: RegExpMatchArray) => string }

const clean = (s: string) =>
  s
    .replace(/\s*\((Server Core installation|x64|x86|ARM64)[^)]*\)/gi, '')
    .replace(/\s+for (x64|32-bit|64-bit|ARM64|x86|Itanium)([- ]based)? (Systems|editions?)/gi, '')
    .replace(/\s+(32|64)-bit editions?/gi, '')
    .trim()

export const RULES: Rule[] = [
  { family: 'edge', re: /^Microsoft Edge\b/i, version: () => 'Microsoft Edge (Chromium-based)' },
  { family: 'windows-11', re: /^Windows 11 [Vv]ersion (\w+)/, version: (_, m) => `Windows 11, version ${m[1]!.toUpperCase()}` },
  { family: 'windows-server', re: /^Windows Server,? (?:version )?(2012 R2|2012|2016|2019|2022, 23H2 Edition|2022|2025|\d{2}H\d|\d{4})\b/, version: (_, m) => (/^\d{2}H\d$|^20\d\d$/.test(m[1]!) && !/^20(12|16|19|22|25)$/.test(m[1]!) ? `Windows Server, version ${m[1]}` : `Windows Server ${m[1]}`) },
  { family: 'windows-10', re: /^Windows 10 [Vv]ersion (\w+)/, version: (_, m) => `Windows 10, version ${m[1]!.toUpperCase()}` },
  { family: 'windows-10', re: /^Windows 10 for /, version: () => 'Windows 10 (RTM, LTSB 2015)' },
  { family: 'exchange', re: /^Microsoft Exchange Server (\d{4}|Subscription Edition)/i, version: (n) => clean(n).replace(/^Microsoft /, '') },
  { family: 'sharepoint', re: /SharePoint (Server|Enterprise Server|Foundation)/i, version: (n) => clean(n).replace(/^Microsoft /, '') },
  { family: 'sql-server', re: /^Microsoft SQL Server|^SQL Server|^Microsoft (ODBC|OLE DB|JDBC) Driver/i, version: (n) => clean(n).replace(/^Microsoft /, '') },
  {
    family: 'office',
    re: /^Microsoft (365 Apps|Office|Excel|Word|Outlook|PowerPoint|Access|Visio|Project|OneNote|Publisher|Teams)\b|^Office Online Server|^Microsoft Office Online Server/i,
    version: (n) => clean(n),
  },
  {
    family: 'dotnet-dev',
    re: /^\.NET\b|^ASP\.NET|^Microsoft Visual Studio|^Visual Studio|^Microsoft\.TestPlatform|^PowerShell|^NuGet|^Microsoft Authentication Library|^@azure\/msal|^Microsoft Agent Framework|^Azure DevOps Server|^Team Foundation Server|^Microsoft \.NET Framework|^Git for Windows|^Python extension|^Microsoft Agents SDK|^Microsoft\.AspNet(Core)?\.|^Microsoft\.(Data|Extensions|IdentityModel|DotNet|Diagnostics|Native)\.|^Aspire\b|^SkiaSharp|^Microsoft Identity Client|^Spring Cloud Azure|^Microsoft Azure CLI|^Azure CLI|^Microsoft Kiota|^TypeScript|^Microsoft\.VisualStudio\.|^System\.[A-Z][\w.]+ on \.NET|^Microsoft Live Share|^Microsoft\.dotnet-|^azure_[a-z_]+ \(Rust\)|^System\.[A-Z]\w*\.[A-Z]|^microsoft-identity-web|^dotnet-(debug|debugger-extensions|dump|sos|trace|counters|gcdump)\b|^Microsoft\.PowerShell\.|^msquic\b/i,
    version: (n) => clean(n).replace(/ installed on (Windows|Linux|Mac OS)$/i, '').replace(/^Microsoft\.TestPlatform\.CLI version .*/i, 'Microsoft.TestPlatform.CLI'),
  },
  { family: 'store-apps', re: /^(HEIF|HEVC|Raw|VP9|AV1|MPEG-2|Web Media|Webp) (Image |Video )?Extensions?\b|^Windows App\b|^Microsoft Store\b|^Paint 3D|^Microsoft Paint\b|^Snipping Tool|^Windows Notepad|^App Installer|^Remote Desktop client for Windows|^Windows Remote Help|^Windows Terminal|^Windows Subsystem for Linux|^Windows Security App/i, version: (n) => clean(n).replace(/ on Windows (10|11) version \w+$/i, '') },
  { family: 'defender', re: /Defender|Malware Protection Engine|System Center Endpoint Protection/i, version: (n) => clean(n) },
  {
    family: 'cloud',
    re: /^Azure\b|^Microsoft Entra|^Entra\b|^Microsoft Clarity|^Profile Data Roaming|^Microsoft Dynamics 365 \(online\)|^Dynamics 365 (Business Central )?Online|Copilot|^Microsoft Power (Apps|Automate|BI|Pages)|^Microsoft Purview|^Microsoft Intune|^Microsoft Teams (Admin|service)|^mcp-gateway|^Microsoft 365 \(online\)|^Microsoft Fabric|^Microsoft Sentinel|^Microsoft Graph$|^aznfs$|Online$|^Outlook\.com|^Microsoft Bookings|^Microsoft Dataverse|^Microsoft Partner Center|^Microsoft Power Platform|^Power Automate|^Microsoft Azure Active Directory|^Microsoft Planetary Computer|^Microsoft Discovery|^Microsoft 365 Admin Center|^Application Insights|^Arc Enabled Servers|^Fabric\b|^Microsoft Account$|^Microsoft Tunnel\b|^Microsoft Cost Management|^Remote Desktop Web Client|^VM Inspector/i,
    version: (n) => clean(n),
  },
  // Known products with no install playbook of their own. Listed so they don't raise "unknown product" issues.
  // winhttp.dll: MSRC listed December 2026's WinHTTP fix under a product named after the DLL, with no Windows version.
  { family: 'other', re: /^Microsoft Configuration Manager|^System Center|^(Microsoft )?Surface\b|^Microsoft PC Manager|Definitive Edition|^Xbox|^Minecraft|^Microsoft Malware Protection|^Microsoft GDK|^Microsoft HPC Pack|^Microsoft Dynamics|^Dynamics 365|^Skype for Business|^Power BI Report Server|^Microsoft PowerToys|^Microsoft Authenticator|^OneDrive|^Linux 3P|^Windows App for Mac|^Sysinternals|^Windows Admin Center|^Microsoft Bing|^Nuance|^PowerScribe|^Linux kernel|^azl\d |^Windows Sandbox|^Windows Narrator|^Windows Sysinternals|^Linux$|^RD Core Linux SDK|^Microsoft Identity Manager|^Microsoft AutoUpdate\b|^kernel-mshv|^winhttp\.dll\b/i },
]

export type Classified = { family: FamilyId; version: string; known: boolean }

export function classify(productName: string): Classified {
  for (const r of RULES) {
    const m = productName.match(r.re)
    if (m) return { family: r.family, version: r.version ? r.version(productName, m) : clean(productName), known: true }
  }
  return { family: 'other', version: clean(productName), known: false }
}

/**
 * Lifecycle labels that don't depend on parsing a page. Each one is a fixed fact with its Microsoft source.
 * Windows 11 support windows come from the lifecycle page itself (see scripts/patch-tuesday/scrape/lifecycle.ts).
 */
export const FIXED_LIFECYCLE: { re: RegExp; label: string; url: string }[] = [
  {
    re: /^Windows 10, version 22H2$/,
    label: 'Only available to devices enrolled in Extended Security Updates (ESU)',
    url: 'https://learn.microsoft.com/windows/whats-new/extended-security-updates',
  },
  {
    re: /^Windows 10, version (21H2|1809|1607)$/,
    label: 'Long-Term Servicing Channel (LTSC/LTSB) and IoT editions',
    url: 'https://learn.microsoft.com/windows/release-health/release-information',
  },
  {
    re: /^Windows Server 2012( R2)?$/,
    label: 'Only available to servers enrolled in Extended Security Updates (ESU)',
    url: 'https://learn.microsoft.com/lifecycle/products/windows-server-2012-r2',
  },
]

/**
 * Exposure ranking used inside each priority tier: services that are often internet-facing or that hold
 * a server role worth an attacker's time. Matched against the CVE title and MSRC tag. Order = rank.
 */
export const EXPOSURE: { label: string; re: RegExp }[] = [
  { label: 'Exchange Server', re: /Exchange Server/i },
  { label: 'SharePoint Server', re: /SharePoint/i },
  { label: 'Remote Desktop', re: /Remote Desktop|\bRDP\b|Remote Desktop Gateway/i },
  { label: 'IIS / HTTP.sys', re: /HTTP\.sys|HTTP Protocol Stack|Internet Information Services|\bIIS\b/i },
  { label: 'DNS Server', re: /DNS Server/i },
  { label: 'Netlogon', re: /Netlogon/i },
  { label: 'AD Certificate Services', re: /Certificate Services|AD CS/i },
  { label: 'Kerberos / KDC', re: /Kerberos|KDC/i },
  { label: 'LDAP', re: /\bLDAP\b|Lightweight Directory Access Protocol/i },
  { label: 'Hyper-V', re: /Hyper-V/i },
  { label: 'SMB', re: /\bSMB\b|Server Message Block/i },
  { label: 'Routing and Remote Access', re: /Routing and Remote Access|\bRRAS\b/i },
  { label: 'Message Queuing', re: /Message Queuing|MSMQ/i },
  { label: 'WSUS', re: /Server Update Service/i },
  { label: 'DHCP Server', re: /DHCP Server/i },
  { label: 'SQL Server', re: /SQL Server/i },
]

export function exposureOf(text: string): { rank: number; label: string } | null {
  const i = EXPOSURE.findIndex((e) => e.re.test(text))
  return i < 0 ? null : { rank: i, label: EXPOSURE[i]!.label }
}
