/**
 * IT deadline calendar (content plan section 7, "Tool"): the 2027 dates, each checked against the vendor's or
 * regulator's own page. The same dates as C2's hub article /articles/it-end-of-support-dates, which was checked
 * the same day; when a date moves, change it here and there. The freshness bot re-checks SOURCES (via
 * /data/tool-sources.json) and flags this tool for review 90 days after LAST_CHECKED.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
/** The day the dates were last checked (YYYY-MM-DD), for the IT Calendar studio's accuracy gate. */
export const CHECKED_ON = '2026-12-12'

export type DeadlineKind = 'end-of-support' | 'end-of-servicing' | 'esu-end' | 'retirement' | 'change' | 'regulation'
export const KIND_LABEL: Record<DeadlineKind, string> = {
  'end-of-support': 'End of support',
  'end-of-servicing': 'End of servicing',
  'esu-end': 'Extended Security Updates end',
  retirement: 'Retirement',
  change: 'Change',
  regulation: 'Regulation',
}
export const KIND_HELP: Record<DeadlineKind, string> = {
  'end-of-support': 'No more security updates, fixes or vendor help. The software keeps running.',
  'end-of-servicing': 'This version stops getting updates; moving to a newer version keeps you supported.',
  'esu-end': 'The last paid security updates stop. There is nothing after this.',
  retirement: 'A cloud service or feature is switched off. It really does stop working.',
  change: 'Something you rely on behaves differently from this date.',
  regulation: 'A legal obligation starts to apply.',
}

export type Deadline = {
  id: string
  /** YYYY-MM-DD. With precision 'month', the date is the last day of that month and the page shows the month only. */
  date: string
  precision?: 'month'
  vendor: string
  product: string
  kind: DeadlineKind
  /** One or two sentences: what it means and what to do first. */
  note: string
  /** Paid or other extension, if any. */
  extension?: string
  source: { label: string; url: string }
  /** Our own pages that help: guides, articles or tools. */
  help?: { label: string; href: string }[]
}


/** Every source the dates come from (shown under the tool, and re-checked by the freshness bot). */
export const SOURCES: Source[] = [
  { label: 'Microsoft Learn: Ending Support in 2027', url: 'https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2027' },
  { label: 'Microsoft Learn: Windows Server 2016 lifecycle', url: 'https://learn.microsoft.com/en-us/lifecycle/products/windows-server-2016' },
  { label: 'Microsoft: Extended Security Updates', url: 'https://www.microsoft.com/windows-server/extended-security-updates' },
  { label: 'Broadcom: End of General Support for vSphere 8.0', url: 'https://broadcomcms-software.wolkenservicedesk.com/wolken-support/kbsearch/article?articleId=459135' },
  { label: 'GOV.UK: Telecommunications modernisation connectivity timeline', url: 'https://www.gov.uk/guidance/telecommunications-modernisation-connectivity-timeline' },
  { label: 'CA/Browser Forum: Ballot SC081v3', url: 'https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/' },
  { label: 'Let’s Encrypt: From 90 to 45 days', url: 'https://letsencrypt.org/2025/12/02/from-90-to-45.html' },
  { label: 'European Commission: Safer and more secure digital products', url: 'https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en' },
  { label: 'Microsoft Exchange Team: SMTP AUTH Basic authentication timeline', url: 'https://techcommunity.microsoft.com/blog/exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835' },
  { label: 'Microsoft Learn: Hardening update to Microsoft Entra Connect Sync', url: 'https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/harden-update-ad-fs-pingfederate' },
]
const [MS_2027, WS2016, MS_ESU, VSPHERE, PSTN, CABF, LE, CRA, SMTP, ENTRA_CONNECT] = SOURCES as [Source, Source, Source, Source, Source, Source, Source, Source, Source, Source]

const WS_GUIDES = [
  { label: 'Upgrade Windows Server 2016 to 2025', href: '/guides/windows-server-2016-upgrade-2025' },
  { label: 'Buy Windows Server 2016 ESUs through Azure Arc', href: '/guides/windows-server-2016-esu-azure-arc' },
]
const TLS_HELP = [
  { label: 'Automate certificate renewal', href: '/guides/automate-certificate-renewal' },
  { label: 'TLS certificates: the 100-day limit', href: '/articles/tls-certificates-100-day-limit' },
]

export const DEADLINES: Deadline[] = [
  { id: 'exo-smtp-auth-basic', date: '2026-12-31', precision: 'month', vendor: 'Microsoft', product: 'Exchange Online SMTP AUTH Basic authentication', kind: 'change', note: 'Turned off by default for existing tenants at the end of December 2026; admins can still turn it back on for now, and Microsoft plans to announce a final removal date in the second half of 2027. Move scanners and apps that send mail with a stored password first.', source: SMTP, help: [{ label: 'Move printers and apps off SMTP AUTH Basic', href: '/guides/exchange-online-smtp-auth-basic' }] },

  { id: 'system-center-2016', date: '2027-01-11', vendor: 'Microsoft', product: 'System Center 2016 (DPM, Operations Manager, Orchestrator, Service Manager, VMM)', kind: 'end-of-support', note: 'The whole System Center 2016 suite. Plan the move to System Center 2025 or a cloud replacement.', source: MS_2027 },
  { id: 'biztalk-2016', date: '2027-01-11', vendor: 'Microsoft', product: 'BizTalk Server 2016', kind: 'end-of-support', note: 'Integration workloads often run unnoticed for years; find the servers first.', source: MS_2027 },
  { id: 'his-2016', date: '2027-01-11', vendor: 'Microsoft', product: 'Host Integration Server 2016', kind: 'end-of-support', note: 'Mainframe and IBM i connectivity built on it needs a supported version.', source: MS_2027 },
  { id: 'dynamics-nav-2017', date: '2027-01-11', vendor: 'Microsoft', product: 'Dynamics NAV 2017', kind: 'end-of-support', note: 'The usual path is Business Central, on-premises or online.', source: MS_2027 },
  { id: 'tfs-2017', date: '2027-01-11', vendor: 'Microsoft', product: 'Visual Studio Team Foundation Server 2017', kind: 'end-of-support', note: 'Upgrade to Azure DevOps Server or migrate to Azure DevOps Services.', source: MS_2027 },

  { id: 'windows-server-2016', date: '2027-01-12', vendor: 'Microsoft', product: 'Windows Server 2016 (with Hyper-V Server 2016, IIS 10, WSUS and Windows Defender on 2016)', kind: 'end-of-support', note: 'The biggest date of the year for most IT teams. Upgrade, rebuild or move the workload; buy ESUs only for the servers you can’t finish in time.', extension: 'Paid Extended Security Updates to January 2030, through Azure Arc or Volume Licensing.', source: WS2016, help: WS_GUIDES },
  { id: 'windows-storage-server-2016', date: '2027-01-12', vendor: 'Microsoft', product: 'Windows Storage Server 2016', kind: 'end-of-support', note: 'Usually a NAS appliance: check with the hardware vendor what they support.', source: MS_2027 },
  { id: 'windows-10-ltsc-2021', date: '2027-01-12', vendor: 'Microsoft', product: 'Windows 10 Enterprise LTSC 2021', kind: 'end-of-support', note: 'Windows 10 IoT Enterprise LTSC 2021 is different: it only moves to extended support on this date.', source: MS_2027 },
  { id: 'dotnet-462', date: '2027-01-12', vendor: 'Microsoft', product: '.NET Framework 4.6.2', kind: 'end-of-support', note: 'Apps built for 4.6.2 run on .NET Framework 4.8 or 4.8.1, which stay supported with the OS.', source: MS_2027 },
  { id: 'hpc-pack-2016', date: '2027-01-12', vendor: 'Microsoft', product: 'HPC Pack 2016', kind: 'end-of-support', note: 'Also retired on Azure the same day.', source: MS_2027 },
  { id: 'azure-pack', date: '2027-01-12', vendor: 'Microsoft', product: 'Windows Azure Pack (on Windows Server 2016)', kind: 'end-of-support', note: 'There is no direct successor: decide where the workloads it hosts will run.', source: MS_2027 },
  { id: 'sccm-ltsb-1606', date: '2027-01-12', vendor: 'Microsoft', product: 'System Center Configuration Manager LTSB 1606', kind: 'end-of-support', note: 'Move to the current branch of Configuration Manager or to Intune.', source: MS_2027 },

  { id: 'uk-pstn', date: '2027-01-31', vendor: 'BT (UK)', product: 'UK PSTN copper phone network', kind: 'retirement', note: 'Alarms, lift lines, card terminals, door entry and franking machines are the devices that get missed. Test each one on a digital line.', source: PSTN, help: [{ label: 'UK PSTN switch-off 2027', href: '/articles/uk-pstn-switch-off' }] },

  { id: 'le-64-days', date: '2027-02-10', vendor: 'Let’s Encrypt', product: 'Default certificate lifetime: 90 → 64 days', kind: 'change', note: 'Renewal every 60 days stops being safe. Let ACME clients renew on their own schedule (ARI) rather than a fixed day count.', source: LE, help: TLS_HELP },
  { id: 'tls-100-days', date: '2027-03-15', vendor: 'CA/Browser Forum', product: 'Public TLS certificates: 100-day maximum', kind: 'change', note: 'Certificates issued from this date last at most 100 days (and 47 days from 15 March 2029). Manual renewal becomes a monthly job: automate it.', source: CABF, help: TLS_HELP },

  { id: 'aks-ws2022', date: '2027-03-15', vendor: 'Microsoft Azure', product: 'Windows Server 2022 on AKS', kind: 'retirement', note: 'Move Windows node pools to a supported Windows Server version before then.', source: MS_2027 },
  { id: 'content-moderator', date: '2027-03-31', vendor: 'Microsoft Azure', product: 'Azure AI Content Moderator', kind: 'retirement', note: 'Azure AI Content Safety is the replacement.', source: MS_2027 },
  { id: 'afd-classic', date: '2027-03-31', vendor: 'Microsoft Azure', product: 'Azure Front Door (classic)', kind: 'retirement', note: 'Migrate profiles to Azure Front Door Standard or Premium.', source: MS_2027 },
  { id: 'adf-memory-optimized', date: '2027-03-31', vendor: 'Microsoft Azure', product: 'Azure Data Factory Memory Optimized Data Flows', kind: 'retirement', note: 'Switch data flows to another compute type before then.', source: MS_2027 },
  { id: 'apim-built-in-analytics', date: '2027-03-31', vendor: 'Microsoft Azure', product: 'Azure API Management built-in analytics', kind: 'retirement', note: 'Move API analytics to the Azure Monitor-based dashboards before then.', source: MS_2027 },

  { id: 'entra-connect-sync-aba', date: '2027-04-07', vendor: 'Microsoft', product: 'Microsoft Entra Connect Sync below 2.6.84.0 or without application-based authentication', kind: 'retirement', note: 'Every sync service fails from this date until the server is upgraded. Upgrade each Connect Sync server to 2.6.84.0 or later and switch it to application-based authentication, or move to Entra Cloud Sync where it fits.', source: ENTRA_CONNECT, help: [{ label: 'Set up Microsoft Entra Cloud Sync', href: '/guides/entra-connect-cloud-sync' }] },

  { id: 'vs-2017', date: '2027-04-13', vendor: 'Microsoft', product: 'Visual Studio 2017', kind: 'end-of-support', note: 'Build servers are easy to forget. Visual Studio 2022 is supported.', source: MS_2027 },

  { id: 'sql-2014-esu', date: '2027-07-12', vendor: 'Microsoft', product: 'SQL Server 2014 Extended Security Updates (year 3, the last)', kind: 'esu-end', note: 'No further paid extension: any SQL Server 2014 instance after this date gets no security updates at all.', source: MS_2027 },

  { id: 'teams-displays', date: '2027-09-03', vendor: 'Microsoft', product: 'Microsoft Teams Displays', kind: 'retirement', note: 'Plan replacements for desk devices that run the Teams Displays experience.', source: MS_2027 },
  { id: 'automanage', date: '2027-09-30', vendor: 'Microsoft Azure', product: 'Automanage for Virtual Machines', kind: 'retirement', note: 'Recreate what it configured with the individual services, such as Azure Update Manager and Azure Policy.', source: MS_2027 },

  { id: 'vsphere-8', date: '2027-10-11', vendor: 'Broadcom (VMware)', product: 'vSphere 8: ESXi 8, vCenter 8 and vSAN 8 (end of general support)', kind: 'end-of-support', note: 'No more patches or security fixes from Broadcom. If you might leave VMware rather than upgrade, start the assessment now: migrations take months.', source: VSPHERE, help: [{ label: 'VMware exit cost calculator', href: '/apps/vmware-exit-calculator' }] },
  { id: 'sql-2017', date: '2027-10-12', vendor: 'Microsoft', product: 'SQL Server 2017', kind: 'end-of-support', note: 'Upgrade to SQL Server 2022 or later, or move to Azure SQL.', extension: 'None announced: Microsoft’s ESU page listed SQL Server 2014 and 2016 only, as of December 2026.', source: MS_ESU, help: [{ label: 'Upgrade SQL Server 2017', href: '/guides/sql-server-2017-upgrade' }] },
  { id: 'win11-24h2-enterprise', date: '2027-10-12', vendor: 'Microsoft', product: 'Windows 11 Enterprise and Education, version 24H2 (and IoT Enterprise 24H2)', kind: 'end-of-servicing', note: 'Devices need a later Windows 11 version by then. Set a feature update policy in Intune well before.', source: MS_2027, help: [{ label: 'Move devices on from Windows 11 24H2 with Intune', href: '/guides/windows-11-24h2-feature-update-intune' }, { label: 'Windows 11 & Autopilot Readiness Checker', href: '/apps/windows11-readiness' }] },

  { id: 'eu-cra', date: '2027-12-11', vendor: 'European Union', product: 'Cyber Resilience Act: main obligations apply', kind: 'regulation', note: 'Applies to products with digital elements sold in the EU. Reporting duties already apply from 11 September 2026. Matters most if you make or sell software or connected devices.', source: CRA },
]

