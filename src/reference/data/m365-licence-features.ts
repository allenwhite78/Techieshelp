import type { CatalogueItem, CatalogueRef, RefCell } from '../engine/types'

/**
 * Reference R7b: Microsoft 365 licence features (claude/build-handoff-reference-guides.md §R7). Written by build chat 2.
 * Security, identity, compliance and device-management features across six common plans. Every cell comes from a
 * Microsoft page that lists the plans for that feature (Purview and Defender service descriptions, Entra licensing,
 * the July 2026 packaging update). A blank cell means the pages we checked don't say, not that it's missing.
 * "Not included" means the plan isn't in Microsoft's list for that feature. Checked 16 Dec 2026.
 */

const CHECKED = '2026-12-16'

const SOURCES = {
  purview: { title: 'Microsoft Purview service description (Microsoft Learn, updated 18 Nov 2026)', url: 'https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-purview-service-description' },
  defender: { title: 'Microsoft Defender service description (Microsoft Learn, updated 29 Oct 2026)', url: 'https://learn.microsoft.com/en-us/office365/servicedescriptions/microsoft-365-service-descriptions/microsoft-365-tenantlevel-services-licensing-guidance/microsoft-defender-service-description' },
  mdo: { title: 'Microsoft Defender for Office 365 service description (Microsoft Learn, updated 17 Jul 2026)', url: 'https://learn.microsoft.com/en-us/office365/servicedescriptions/office-365-advanced-threat-protection-service-description' },
  entra: { title: 'Microsoft Entra licensing (Microsoft Learn, updated 17 Nov 2026)', url: 'https://learn.microsoft.com/entra/fundamentals/licensing' },
  packaging: { title: 'Microsoft 365 pricing and packaging updates, effective July 2026 (Microsoft Licensing News)', url: 'https://www.microsoft.com/en-us/licensing/news/2026-m365-packaging-pricing-updates' },
  mdeReq: { title: 'Minimum requirements for Microsoft Defender for Endpoint (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/defender-endpoint/minimum-requirements' },
  blog: { title: 'Advancing Microsoft 365: new capabilities and pricing update (Microsoft 365 blog, 4 Dec 2025)', url: 'https://www.microsoft.com/en-us/microsoft-365/blog/2025/12/04/advancing-microsoft-365-new-capabilities-and-pricing-update/' },
}
type Src = keyof typeof SOURCES
type Plan = 'bp' | 'm3' | 'm5' | 'f3' | 'o3' | 'o5'
const PLANS: Plan[] = ['bp', 'm3', 'm5', 'f3', 'o3', 'o5']

const YES = 'Included'
const NO = 'Not included'

/** One feature row. `cells` maps a plan to its value; plans left out are blank (not stated on the pages checked). */
function f(id: string, name: string, category: string, summary: string, src: Src[], cells: Partial<Record<Plan, string>>, o: { note?: string; tools?: string[]; guides?: string[] } = {}): CatalogueItem {
  const equivalents: Record<string, RefCell | null> = {}
  for (const p of PLANS) equivalents[p] = cells[p] ? { name: cells[p]!, src } : null
  return {
    id,
    name,
    category,
    summary,
    src,
    equivalents,
    ...(o.note ? { note: o.note, noteSrc: src } : {}),
    links: { tools: ['m365-license-matrix', ...(o.tools ?? [])], ...(o.guides ? { guides: o.guides } : {}) },
  }
}
const all = (v: string): Record<Plan, string> => ({ bp: v, m3: v, m5: v, f3: v, o3: v, o5: v })
const only = (yes: Plan[], no: Plan[] = PLANS.filter((p) => !yes.includes(p))): Partial<Record<Plan, string>> =>
  Object.fromEntries([...yes.map((p) => [p, YES]), ...no.map((p) => [p, NO])])

const ITEMS: CatalogueItem[] = [
  // Identity
  f('entra-id', 'Microsoft Entra ID plan', 'identity', 'Which Entra ID tier comes with the plan. P1 adds Conditional Access; P2 adds ID Protection and PIM.', ['entra'],
    { bp: 'P1', m3: 'P1', m5: 'P2', f3: 'P1' }, { note: 'Office 365 plans aren’t in Microsoft’s P1 or P2 lists; they get the features Entra lists for Office 365 apps.', tools: ['conditional-access-planner'] }),
  f('conditional-access', 'Conditional Access', 'identity', 'Policies that require MFA or a compliant device depending on user, app and location. Needs Entra ID P1.', ['entra'],
    { bp: YES, m3: YES, m5: YES, f3: YES }, { tools: ['conditional-access-planner'], guides: ['entra-access-reviews'] }),
  f('id-protection-pim', 'ID Protection and Privileged Identity Management', 'identity', 'Risk-based sign-in policies and just-in-time admin roles. Need Entra ID P2.', ['entra'],
    { bp: NO, m3: NO, m5: YES, f3: NO }, { tools: ['entra-role-finder'] }),
  // Defender
  f('defender-office', 'Microsoft Defender for Office 365', 'defender', 'Email and collaboration protection: Safe Links, Safe Attachments and anti-phishing in Plan 1; threat investigation and attack simulation in Plan 2.', ['defender', 'mdo'],
    { bp: 'Plan 1', m3: 'Plan 1', m5: 'Plan 2', f3: NO, o3: 'Plan 1', o5: 'Plan 2' }, { note: 'Plan 1 was added to Microsoft 365 E3 and Office 365 E3 from 1 July 2026.', guides: ['defender-office-365-preset-policies'] }),
  f('defender-endpoint', 'Endpoint protection (Defender for Endpoint or Defender for Business)', 'defender', 'Next-generation antivirus, attack surface reduction and, from Plan 2 and Defender for Business, endpoint detection and response.', ['defender', 'mdeReq'],
    { bp: 'Defender for Business', m3: 'Defender for Endpoint Plan 1', m5: 'Defender for Endpoint Plan 2', f3: NO, o3: NO, o5: NO }, { note: 'Defender for Endpoint Plans 1 and 2 don’t cover servers; servers need a separate server licence.', guides: ['defender-endpoint-onboarding-intune', 'defender-antivirus-asr-baseline'] }),
  f('defender-identity', 'Microsoft Defender for Identity', 'defender', 'Detects attacks on on-premises Active Directory and Entra Connect from domain controller sensors.', ['defender'], only(['m5'])),
  f('defender-cloud-apps', 'Microsoft Defender for Cloud Apps', 'defender', 'Cloud app discovery, SaaS security posture and session controls.', ['defender'], only(['m5'])),
  f('dvm-premium', 'Defender Vulnerability Management Premium', 'defender', 'Premium vulnerability management on top of the core features that come with Defender for Endpoint Plan 2.', ['defender'], only(['m5'])),
  // Intune
  f('intune-plan-2', 'Intune Plan 2, Remote Help and Advanced Analytics', 'intune', 'Specialised device management, remote help sessions for the service desk, and device analytics.', ['packaging', 'blog'],
    { m3: YES, m5: YES, o3: NO, o5: NO }, { note: 'Added to Microsoft 365 E3 and E5 from 1 July 2026 (rolling out from the third quarter of 2026). Intune Plan 1, the base product, is a prerequisite.', tools: ['intune-compliance-baseline'] }),
  f('intune-epm', 'Intune Endpoint Privilege Management, Enterprise App Management and Cloud PKI', 'intune', 'Run-as-admin approvals without local admin rights, a catalogue of patched Win32 apps, and a cloud certificate authority.', ['packaging', 'blog'],
    { m3: NO, m5: YES, o3: NO, o5: NO }, { note: 'Added to Microsoft 365 E5 from 1 July 2026; still sold as add-ons for other plans.' }),
  // Purview
  f('sensitivity-labels', 'Sensitivity labels (applied by users)', 'purview', 'Users label and protect documents and email; labels can encrypt and mark content.', ['purview'], all(YES), { tools: ['purview-label-planner'] }),
  f('auto-labelling', 'Automatic sensitivity labelling', 'purview', 'Labels applied or recommended automatically, in Office apps and across SharePoint, OneDrive and Exchange.', ['purview'], only(['m5', 'o5']), { tools: ['purview-label-planner'] }),
  f('dlp', 'Data loss prevention for Exchange, SharePoint and OneDrive', 'purview', 'Policies that detect and block sharing of sensitive information in email and files.', ['purview'],
    { bp: YES, m3: YES, m5: YES, f3: NO, o3: YES, o5: YES }),
  f('endpoint-dlp', 'Endpoint data loss prevention', 'purview', 'DLP on Windows and macOS devices: copying to USB, printing, uploading to websites.', ['purview'], only(['m5'])),
  f('dlp-teams', 'Data loss prevention for Teams chat', 'purview', 'DLP policies applied to Teams chats and channel messages.', ['purview'],
    { bp: NO, m3: NO, m5: YES, f3: NO, o3: NO }, { note: 'Microsoft’s plan comparison PDF says Office 365 E5 includes it, but the Purview service description leaves Office 365 E5 blank, so we leave it blank too.' }),
  f('retention-policies', 'Retention policies (organisation-wide)', 'purview', 'Keep or delete content across Exchange, SharePoint, OneDrive and Teams for a set time.', ['purview'],
    { bp: YES, m3: YES, m5: YES, f3: NO, o3: YES, o5: YES }),
  f('retention-labels', 'Retention labels (applied by users)', 'purview', 'Users apply labels that keep or delete individual items.', ['purview'], all(YES)),
  f('auto-retention', 'Auto-applied retention labels and records management', 'purview', 'Retention labels applied automatically by content or keywords, items declared as records, and disposition review.', ['purview'], only(['m5', 'o5'])),
  f('ediscovery-standard', 'eDiscovery (Standard)', 'purview', 'Cases, holds, searches and exports for legal and HR requests.', ['purview'],
    { m3: YES, m5: YES, o3: YES, o5: YES }, { note: 'Business Premium and Microsoft 365 F3 aren’t in the service description’s eDiscovery table.' }),
  f('ediscovery-premium', 'eDiscovery (Premium)', 'purview', 'Custodian management, review sets, analytics and predictive coding on top of Standard.', ['purview'],
    { m3: NO, m5: YES, o3: NO, o5: YES }),
  f('audit-standard', 'Audit (Standard)', 'purview', 'The unified audit log of user and admin activity.', ['purview'],
    { bp: YES, m3: YES, f3: YES, o3: YES }, { note: 'The E5 plans are listed under Audit (Premium) instead.' }),
  f('audit-premium', 'Audit (Premium)', 'purview', 'Longer audit log retention, high-value events such as MailItemsAccessed, and more API bandwidth.', ['purview'],
    { bp: 'Add-on (Purview Suite for Business Premium)', m3: NO, m5: YES, f3: NO, o3: NO, o5: YES }, { tools: ['log-query-translator'] }),
  f('insider-risk', 'Insider Risk Management', 'purview', 'Spots risky user activity such as data theft by people leaving.', ['purview'], only(['m5'])),
  f('communication-compliance', 'Communication Compliance', 'purview', 'Detects inappropriate or regulated content in email and Teams messages for review.', ['purview'], only(['m5', 'o5'])),
  f('customer-key', 'Customer Key', 'purview', 'Encrypt Microsoft 365 data at rest with keys you control in Azure Key Vault.', ['purview'], only(['m5', 'o5']), { guides: ['azure-key-vault-managed-identity'] }),
]

export const m365LicenceFeatures: CatalogueRef = {
  kind: 'catalogue',
  id: 'microsoft-365-licence-features',
  group: 'microsoft',
  title: 'Microsoft 365 licence features: E3 vs E5 vs Business Premium for security and compliance',
  shortName: 'Microsoft 365 licence features',
  tagline: `${ITEMS.length} security, identity, device and compliance features across Business Premium, Microsoft 365 E3, E5 and F3, and Office 365 E3 and E5, each cell from Microsoft’s own licensing pages.`,
  description: `Which Microsoft 365 plan includes what: ${ITEMS.length} Entra, Defender, Intune and Purview features across Business Premium, E3, E5, F3 and Office 365, with sources.`,
  inShort:
    'Microsoft spreads its security and compliance features across many plans, and the July 2026 packaging update moved several. This page shows the ones IT teams ask about most, for six common plans, with every cell taken from Microsoft’s service descriptions and licensing pages. A blank cell means the pages we checked don’t say. Always confirm with Microsoft’s Product Terms or your licensing partner before you buy.',
  version: 'Six plans, after the July 2026 packaging update',
  updated: CHECKED,
  faqs: [
    {
      question: 'What’s the main security difference between Microsoft 365 E3 and E5?',
      answer:
        'E5 adds Entra ID P2 (ID Protection and PIM), Defender for Endpoint Plan 2, Defender for Office 365 Plan 2, Defender for Identity and Defender for Cloud Apps, plus automatic labelling, Endpoint DLP, Insider Risk, eDiscovery and Audit Premium. Since July 2026, E3 has Defender for Office 365 Plan 1 and Intune Plan 2 features too.',
    },
    {
      question: 'Is Business Premium a cheaper E3?',
      answer:
        'For security it’s close: it has Entra ID P1 with Conditional Access, Intune, Defender for Business, Defender for Office 365 Plan 1, sensitivity labels and DLP. It’s capped at 300 users and lacks some E3 compliance features such as eDiscovery in the service description’s table.',
    },
    {
      question: 'What changed in July 2026?',
      answer:
        'Defender for Office 365 Plan 1 joined Office 365 E3 and Microsoft 365 E3; Intune Plan 2, Remote Help and Advanced Analytics joined Microsoft 365 E3 and E5; Endpoint Privilege Management, Enterprise App Management and Cloud PKI joined Microsoft 365 E5. Prices rose at the same time.',
    },
    {
      question: 'Why are some cells blank?',
      answer:
        'Microsoft’s licensing pages don’t all list every plan, and a few disagree. Where the pages we checked don’t say, we leave the cell blank rather than guess. The Product Terms are the final word.',
    },
    {
      question: 'How do I find the cheapest plan for what I need?',
      answer: 'Our Microsoft 365 licence comparison tool works out the cheapest plan and add-on mix for a set of requirements.',
    },
  ],
  sources: SOURCES,
  mainSources: ['purview', 'defender', 'entra', 'packaging'],
  notice:
    'Plan contents come from Microsoft’s service descriptions and licensing pages; this is a reference, not licensing advice. Microsoft, Microsoft 365, Entra, Defender, Intune and Purview are trademarks of the Microsoft group of companies, which doesn’t endorse this site.',
  termSetName: 'Microsoft 365 licence features',
  published: true,
  related: {
    tools: ['m365-license-matrix', 'conditional-access-planner', 'purview-label-planner'],
    guides: ['defender-office-365-preset-policies', 'defender-endpoint-onboarding-intune'],

    references: ['entra-id'],
  },
  providers: [
    { id: 'bp', name: 'Microsoft 365 Business Premium' },
    { id: 'm3', name: 'Microsoft 365 E3' },
    { id: 'm5', name: 'Microsoft 365 E5' },
    { id: 'f3', name: 'Microsoft 365 F3' },
    { id: 'o3', name: 'Office 365 E3' },
    { id: 'o5', name: 'Office 365 E5' },
  ],
  categories: [
    { id: 'identity', name: 'Identity (Entra ID)' },
    { id: 'defender', name: 'Threat protection (Defender)' },
    { id: 'intune', name: 'Device management (Intune)' },
    { id: 'purview', name: 'Compliance (Purview)' },
  ],
  itemNoun: { one: 'feature', many: 'features' },
  items: ITEMS,
}
