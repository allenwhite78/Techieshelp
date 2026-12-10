/**
 * G2: SharePoint and OneDrive external sharing lockdown (baseline). Sources checked 10 Dec 2026 against Microsoft
 * Learn: Manage sharing settings for SharePoint and OneDrive (turn-external-sharing-on-or-off, ms.date 2026-06-30),
 * Change the default sharing link (2026-06-30), Change the external sharing setting for a site (2026-05-07).
 * Portal only: the Set-SPOTenant reference couldn't be checked, and the freshness CI has no SharePoint module.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us/sharepoint'
const S = {
  sharing: { title: 'Manage sharing settings for SharePoint and OneDrive in Microsoft 365', url: `${LEARN}/turn-external-sharing-on-or-off` },
  defaultLink: { title: 'Change the default sharing link for a site', url: `${LEARN}/change-default-sharing-link` },
  site: { title: 'Change the sharing settings for a site', url: `${LEARN}/change-external-sharing-site` },
}

export const sharepointOnedriveExternalSharing: GuideSeed = {
  slug: 'sharepoint-onedrive-external-sharing',
  title: 'SharePoint and OneDrive external sharing lockdown',
  summary: 'Stop files leaking through anonymous “Anyone” links while still letting people share with real, signed-in partners: tighten the organisation sharing level, make links default to specific people, limit who and where people can share with, expire guest access and lock down sensitive sites.',
  outcome: 'By the end, external sharing needs a signed-in guest (no anonymous links), new links default to specific people, only a named group can share outside the organisation, guest access expires, and your most sensitive sites can’t be shared externally at all.',
  inShort: 'To lock down SharePoint and OneDrive external sharing, open SharePoint admin center → Policies → Sharing, set SharePoint to New and existing guests and OneDrive to the same or stricter, optionally limit sharing to approved partner domains and to members of a security group, make guest access expire after a set number of days, set the default link type to Specific people, then set your most sensitive sites to Only people in your organization from Active sites.',
  keyPoints: [
    { point: '“Anyone” links can be forwarded freely and need no sign-in; switching the organisation to New and existing guests stops them.' },
    { point: 'OneDrive can be stricter than SharePoint, never more permissive; each site can only narrow its organisation setting.' },
    { point: 'Make new links default to Specific people, so the easy click isn’t the risky one.' },
    { point: 'Limit external sharing to approved domains and a security group if your business allows it.' },
    { point: 'Tightening the organisation setting can stop existing shared links working: check the impact first.' },
  ],
  guideType: 'baseline',
  category: 'microsoft-365',
  vendors: ['microsoft'],
  product: 'SharePoint Online',
  difficulty: 'beginner',
  timeMinutes: 40,
  costNote: 'Included in SharePoint Online and OneDrive; no extra licence',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'SharePoint admin center (December 2026)',
  licences: 'Any Microsoft 365 plan that includes SharePoint Online.',
  roles: [{ role: 'SharePoint Administrator' }],
  prerequisites: [
    { item: 'A list of partner domains your organisation shares with, if you’ll restrict sharing by domain.' },
    { item: 'A security group of people allowed to share externally, for example {{sharingGroup}}, if you’ll restrict who can share.' },
    { item: 'The URLs of your most sensitive sites, such as HR and finance.' },
  ],
  blastRadius: 'Changes how everyone in the organisation can share files and folders from SharePoint, OneDrive and Teams. Narrowing a setting can stop existing links of the removed type working.',
  productionWarning: 'Tell people before you remove “Anyone” links: any existing anonymous links stop working when you narrow the organisation setting. Check a report of shared links first if you can.',
  sceneSlug: 'guide-sharepoint-external-sharing',
  variables: [
    { key: 'tenant', label: 'Tenant name (before .sharepoint.com)', default: 'contoso', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'partnerDomains', label: 'Approved partner domains (comma-separated)', default: 'fabrikam.example, northwind.example', pattern: '^[a-z0-9.,\\s-]{3,500}$' },
    { key: 'sharingGroup', label: 'Group allowed to share externally', default: 'External sharing - allowed', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'guestDays', label: 'Guest access expires after (days)', default: '90', pattern: '^([1-9][0-9]{0,2}|[1-6][0-9]{3}|7[0-2][0-9]{2}|730)$' },
    { key: 'sensitiveSite', label: 'A sensitive site URL', default: 'https://contoso.sharepoint.com/sites/hr', pattern: '^https://[a-z0-9-]+\\.sharepoint\\.com/sites/[A-Za-z0-9._-]+$' },
  ],
  steps: [
    {
      key: 'review',
      title: 'Record your current sharing settings',
      diagramFocus: ['org'],
      why: 'Narrowing a setting can break links people rely on. Writing down where you started tells you what will change and lets you undo it.',
      portal: {
        breadcrumb: [{ item: 'https://{{tenant}}-admin.sharepoint.com' }, { item: 'Policies' }, { item: 'Sharing' }],
        settings: [
          { setting: 'SharePoint and OneDrive levels', value: 'Note the current slider positions' },
          { setting: 'More external sharing settings', value: 'Note each tick box and value' },
          { setting: 'File and folder links', value: 'Note the default link type' },
        ],
      },
      verify: { expected: 'You have a screenshot or note of every current sharing setting.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.sharing],
    },
    {
      key: 'org-level',
      title: 'Set SharePoint to New and existing guests',
      diagramFocus: ['org', 'guest'],
      why: '“Anyone” links need no sign-in and can be forwarded to anyone. New and existing guests still lets people share with partners, but each person signs in and is added to your directory, so you know who has access.',
      portal: {
        breadcrumb: [{ item: 'SharePoint admin center' }, { item: 'Policies' }, { item: 'Sharing' }, { item: 'External sharing' }],
        settings: [
          { setting: 'SharePoint', value: 'New and existing guests', note: 'Or Existing guests, or Only people in your organization, for stricter organisations' },
        ],
      },
      watchOut: 'Existing “Anyone” links stop working when you move off Anyone. Sites set to a wider level than the new organisation level are narrowed with it.',
      verify: { expected: 'The SharePoint slider shows New and existing guests, saved.' },
      rollback: 'Move the slider back to the level you recorded.',
      sources: [S.sharing, S.site],
    },
    {
      key: 'onedrive',
      title: 'Set OneDrive to the same level or stricter',
      diagramFocus: ['onedrive'],
      why: 'OneDrive holds people’s own working files, which often matter more than team sites. It can be stricter than SharePoint but never more permissive.',
      portal: {
        breadcrumb: [{ item: 'Policies' }, { item: 'Sharing' }, { item: 'External sharing' }],
        settings: [{ setting: 'OneDrive', value: 'New and existing guests, or Existing guests', note: 'Can’t be more permissive than SharePoint' }],
      },
      verify: { expected: 'The OneDrive slider is at or below the SharePoint slider.' },
      rollback: 'Move the OneDrive slider back to the level you recorded.',
      sources: [S.sharing],
    },
    {
      key: 'domains',
      title: 'Limit external sharing to approved domains (optional)',
      diagramFocus: ['guest'],
      why: 'If you only work with known partners, an allow list stops files being shared with personal email accounts or the wrong company by mistake.',
      portal: {
        breadcrumb: [{ item: 'Sharing' }, { item: 'More external sharing settings' }],
        settings: [{ setting: 'Limit external sharing by domain', value: 'Allow only: {{partnerDomains}}', note: 'Up to 5,000 domains, entered as domain.com' }],
      },
      watchOut: 'An allow list blocks every domain not on it, including new partners and suppliers. Agree an owner for keeping it up to date.',
      verify: { expected: 'Sharing a file with an address outside the list is refused.' },
      rollback: 'Clear Limit external sharing by domain.',
      sources: [S.sharing],
    },
    {
      key: 'who-shares',
      title: 'Allow only a named group to share externally (optional)',
      diagramFocus: ['org', 'users'],
      why: 'Most people never need to share outside the organisation. Limiting it to a group that has a reason to makes accidental sharing much less likely.',
      portal: {
        breadcrumb: [{ item: 'Sharing' }, { item: 'More external sharing settings' }],
        settings: [{ setting: 'Allow only users in specific security groups to share externally', value: '{{sharingGroup}}' }],
      },
      verify: { expected: 'A user outside {{sharingGroup}} can’t share with an external address.' },
      rollback: 'Clear the tick box.',
      sources: [S.sharing],
    },
    {
      key: 'guest-expiry',
      title: 'Make guest access expire',
      diagramFocus: ['guest'],
      why: 'Projects end but guest access tends to stay forever. Expiring it means old partners lose access unless someone renews it.',
      portal: {
        breadcrumb: [{ item: 'Sharing' }, { item: 'More external sharing settings' }],
        settings: [
          { setting: 'Guest access to a site or OneDrive will expire automatically after this many days', value: '{{guestDays}}' },
          { setting: 'Allow guests to share items they don’t own', value: 'Off', note: 'By default guests need full control to share' },
        ],
      },
      verify: { expected: 'Both settings are saved.' },
      rollback: 'Clear the expiry tick box.',
      sources: [S.sharing],
    },
    {
      key: 'default-link',
      title: 'Make new links default to specific people',
      diagramFocus: ['users'],
      why: 'Most people accept the default link type. If the default is “Specific people”, the easy option is the safe one.',
      portal: {
        breadcrumb: [{ item: 'Sharing' }, { item: 'File and folder links' }],
        settings: [{ setting: 'Default link type', value: 'Specific people', note: 'Or Only people in your organization' }],
      },
      watchOut: 'If you keep “Anyone” allowed anywhere, require those links to expire and to be view-only (Advanced settings for “Anyone” links).',
      verify: { expected: 'In a OneDrive, Copy link creates a Specific people link by default.' },
      rollback: 'Set the default link type back to what you recorded.',
      sources: [S.sharing, S.defaultLink],
    },
    {
      key: 'sensitive-sites',
      title: 'Turn off external sharing on your most sensitive sites',
      diagramFocus: ['sensitive'],
      why: 'HR, finance and board sites rarely need outside sharing. Setting them to Only people in your organization means a single mistake can’t expose them.',
      portal: {
        breadcrumb: [{ item: 'SharePoint admin center' }, { item: 'Active sites' }, { item: '{{sensitiveSite}}' }, { item: 'Settings' }, { item: 'More sharing settings' }],
        settings: [{ setting: 'External sharing', value: 'Only people in your organization' }],
      },
      verify: { expected: 'Trying to share a file from {{sensitiveSite}} with an external address is refused.' },
      rollback: 'Set the site back to the organisation level.',
      sources: [S.site],
    },
  ],
  goodLooksLike: [
    { item: 'No “Anyone” links anywhere, or only view-only links that expire.' },
    { item: 'Guests sign in and appear in your directory, and their access expires.' },
    { item: 'New links default to Specific people.' },
    { item: 'Sensitive sites can’t be shared outside the organisation.' },
    { item: 'Only people with a reason to share externally can, and only to approved domains if you chose that.' },
  ],
  related: {
    tools: ['sharepoint-permission-planner', 'purview-label-planner', 'm365-governance-generator', 'powershell-admin-builder'],
    walkthroughs: ['conditional-access-evaluation', 'aitm-phishing-token-theft'],
    articles: ['least-privilege-entra-admin-roles', 'identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['entra-id-tenant-security-baseline'],
  },
  nextSteps: [
    { label: 'Microsoft Entra ID tenant security baseline', href: '/guides/entra-id-tenant-security-baseline' },
    { label: 'Conditional Access evaluation (walkthrough)', href: '/walkthroughs/conditional-access-evaluation' },
  ],
  faqs: [
    { question: 'What’s the difference between Anyone and New and existing guests?', answer: 'Anyone links work for whoever has the link, with no sign-in, and can be forwarded freely. With New and existing guests, people outside your organisation must sign in and are added to your directory as guests, so access is tied to a person.' },
    { question: 'Can a site be more open than the organisation setting?', answer: 'No. The organisation level is the ceiling: OneDrive and each site can be the same or stricter. If you narrow the organisation setting later, external sharing above that level stops working on sites too.' },
    { question: 'Will tightening the settings break existing links?', answer: 'Links of a type you’ve removed stop working. For example, moving off Anyone disables existing Anyone links. Tell people beforehand and check which links are in use.' },
    { question: 'Should I limit sharing to specific domains?', answer: 'If you share with a stable set of partners, yes: an allow list prevents sharing with personal accounts or the wrong company. If your partners change often, the maintenance may outweigh the benefit.' },
    { question: 'Do these settings affect Teams?', answer: 'Yes. Files in Teams are stored in SharePoint (channel files) and OneDrive (chat files), so the same sharing settings apply.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Manage sharing settings (2026-06-30: SharePoint Administrator, Policies → Sharing, four levels, OneDrive same or stricter, domain list up to 5,000, security-group limit, guests sharing items they don’t own, guest expiry, default link type, Anyone link expiry and view-only), Change the default sharing link (2026-06-30: link type names, per-site steps), Change site sharing (2026-05-07: Active sites → Settings → More sharing settings, options, narrowing the org setting stops site links). Set-SPOTenant reference page couldn’t be fetched and the CI has no SharePoint Online module, so this guide is portal-only. The Teams FAQ reflects where Teams files are stored; not on these pages.',
}
